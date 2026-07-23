"""
AI_Scanner — Purchase Invoice Assist

Uploads an invoice image/PDF, sends it to Gemini with a prompt built from
common_rules.md + {document_type}.md, and returns structured JSON for the
frontend to pre-fill the Purchase Entry screen.

This module does NOT touch the Purchase database tables in any way. It is
intentionally self-contained: no purchase is created or saved here — the
existing Purchase Save API (app.api.purchases) is untouched and is called
separately by the frontend once the user reviews/edits the scanned data.
"""

import base64
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional

import requests
from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.api.auth.dependency import require_role
from app.api.purchases.routes import PURCHASE_ROLES

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
PROMPTS_DIR = BASE_DIR / "prompts"
SCANNED_BILLS_DIR = BASE_DIR / "scanned_bills"
SCANNED_JSON_DIR = BASE_DIR / "scanned_json"
CONFIG_PATH = BASE_DIR / "config.json"

SCANNED_BILLS_DIR.mkdir(parents=True, exist_ok=True)
SCANNED_JSON_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "application/pdf"}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

router = APIRouter(prefix="/ai", tags=["AI Scanner"])


def _failure(message: str) -> dict:
    return {"success": False, "message": message, "data": None}


# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------

def load_config() -> dict:
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_gemini_url(base_url: str, model: str) -> str:
    """Safely join base_url + model regardless of leading/trailing slashes."""
    base = base_url.strip().rstrip("/")
    model_clean = model.strip().strip("/")
    return f"{base}/{model_clean}:generateContent"


# ---------------------------------------------------------------------------
# Prompt loading
# ---------------------------------------------------------------------------

def load_prompt(document_type: str) -> str:
    common_path = PROMPTS_DIR / "common_rules.md"
    type_path = PROMPTS_DIR / f"{document_type}.md"

    if not type_path.exists():
        raise FileNotFoundError(f"Unsupported document_type: {document_type}")

    common_text = common_path.read_text(encoding="utf-8")
    type_text = type_path.read_text(encoding="utf-8")

    return f"{common_text}\n\n---\n\n{type_text}"


# ---------------------------------------------------------------------------
# File persistence (scanned_bills/, scanned_json/)
# ---------------------------------------------------------------------------

def _guess_extension(original_filename: Optional[str], mime_type: Optional[str]) -> str:
    if original_filename and "." in original_filename:
        return "." + original_filename.rsplit(".", 1)[-1].lower()

    return {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "application/pdf": ".pdf",
    }.get(mime_type or "", ".jpg")


def save_uploaded_file(content: bytes, original_filename: Optional[str], mime_type: Optional[str]) -> Path:
    ext = _guess_extension(original_filename, mime_type)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    candidate = SCANNED_BILLS_DIR / f"{stamp}{ext}"
    counter = 1
    while candidate.exists():
        candidate = SCANNED_BILLS_DIR / f"{stamp}_{counter}{ext}"
        counter += 1

    candidate.write_bytes(content)
    return candidate


def save_scan_result(parsed: dict, bill_path: Path) -> None:
    """
    Saved for debugging/auditing only — never read back by the API.
    Uses the same base filename as the saved bill image, with .json.
    Saved whenever Gemini returned parseable JSON, whether success was
    true or false, so rejected scans can be reviewed too.
    """
    json_path = SCANNED_JSON_DIR / f"{bill_path.stem}.json"
    try:
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(parsed, f, indent=4, ensure_ascii=False)
    except Exception:
        # Auditing is best-effort — never let a write failure break the scan.
        logger.exception("Failed to write scan audit JSON to %s", json_path)


# ---------------------------------------------------------------------------
# Gemini call
# ---------------------------------------------------------------------------

def call_gemini(config: dict, prompt: str, file_bytes: bytes, mime_type: str) -> str:
    url = build_gemini_url(config["base_url"], config["model"])
    timeout = config.get("timeout", 30)

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inline_data": {
                            "mime_type": mime_type,
                            "data": base64.b64encode(file_bytes).decode("utf-8"),
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json"
        },
    }

    response = requests.post(
        url,
        params={"key": config["api_key"]},
        json=payload,
        timeout=timeout,
    )
    response.raise_for_status()

    body = response.json()
    return body["candidates"][0]["content"]["parts"][0]["text"]


def parse_gemini_json(raw_text: str) -> dict:
    text = raw_text.strip()

    # Defensive cleanup in case the model wraps output in a code fence
    # despite responseMimeType — never asked for, but cheap to guard.
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
        text = text.strip()

    return json.loads(text)


# ---------------------------------------------------------------------------
# Route
# ---------------------------------------------------------------------------

@router.post("/scan-document")
async def scan_document(
    file: UploadFile = File(...),
    document_type: str = Form("pharmacy_purchase"),
    current_user=Depends(require_role(*PURCHASE_ROLES)),
):
    """
    Scans an uploaded invoice and returns {success, message, data}.
    Always returns HTTP 200 with this envelope for scan-related outcomes
    (invalid image, Gemini failure, bad JSON, timeout) so the frontend can
    branch purely on `success` — auth/permission failures still raise
    normally via require_role and return their own HTTP status.
    """
    try:
        contents = await file.read()

        if len(contents) > MAX_FILE_SIZE_BYTES:
            return _failure("File is too large. Please upload a file under 10MB.")

        if file.content_type not in ALLOWED_MIME_TYPES:
            return _failure("Unsupported file type. Please upload a JPEG, PNG, or PDF.")

        try:
            config = load_config()
        except Exception:
            logger.exception("AI Scanner config load failed")
            return _failure("AI scanner is not configured correctly. Please contact your administrator.")

        try:
            prompt = load_prompt(document_type)
        except FileNotFoundError:
            return _failure(f"Unsupported document type: {document_type}")

        bill_path = save_uploaded_file(contents, file.filename, file.content_type)

        try:
            raw_text = call_gemini(config, prompt, contents, file.content_type)
        except requests.exceptions.Timeout:
            logger.exception("Gemini call timed out")
            return _failure("The AI scanner took too long to respond. Please try again.")
        except requests.exceptions.RequestException:
            logger.exception("Gemini call failed")
            return _failure("Could not reach the AI scanner service. Please try again.")

        try:
            parsed = parse_gemini_json(raw_text)
        except (ValueError, KeyError, IndexError):
            logger.exception("Gemini returned unparseable JSON")
            return _failure("Please upload a clear pharmacy purchase invoice.")

        # Audit trail — saved regardless of success/failure, since both are
        # useful for reviewing scanner accuracy later.
        save_scan_result(parsed, bill_path)

        if not isinstance(parsed, dict) or "success" not in parsed:
            return _failure("Please upload a clear pharmacy purchase invoice.")

        if not parsed.get("success"):
            return _failure(parsed.get("message") or "Please upload a clear pharmacy purchase invoice.")

        return {
            "success": True,
            "message": parsed.get("message") or "Invoice scanned successfully.",
            "data": parsed.get("data"),
        }

    except Exception:
        logger.exception("Unhandled error in scan_document")
        return _failure("Something went wrong while scanning the invoice.")