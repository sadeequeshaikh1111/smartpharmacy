import { useState, useRef, useMemo, useEffect } from "react";
import {
  createPurchase,
  updatePurchase,
  getPurchaseById,
  confirmPurchase,
} from "../services/purchaseService";
import { searchSuppliers, getSupplierById } from "../services/supplierService";
import { suggestMedicines, getMedicineById } from "../services/MedicineMaster";
import { scanDocument } from "../services/aiScannerService";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconDeviceFloppy,
  IconX,
  IconTruckDelivery,
  IconPill,
  IconReceipt2,
  IconFileCheck,
  IconCircleCheck,
  IconCamera,
  IconScan,
  IconAlertTriangle,
} from "@tabler/icons-react";

const DEBOUNCE_MS = 300;

const PAYMENT_TYPES = ["Cash", "Credit", "Cheque", "UPI", "Bank Transfer", "Other"];

const INVENTORY_LOCATIONS = ["MAIN STORE", "RACK A", "RACK B", "STORE ROOM", "COLD STORAGE"];

const emptySupplier = {
  supplier_id: null,
  supplier_name: "",
  supplier_mobile: "",
  supplier_gst_no: "",
  supplier_dl_no: "",
  supplier_address: "",
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const makeEmptyInvoice = () => ({
  invoice_no: "",
  invoice_date: todayISO(),
  payment_type: "Cash",
  remarks: "",
});

const emptyItemForm = {
  medicine_id: null,
  medicine_name: "",
  manufacturer: "",
  unit_size: "",
  schedule: "",
  hsn_code: "",
  inventory_location: "MAIN STORE", // per-medicine rack, not per-invoice
  batch_no: "",
  expiry_date: "", // always kept as "MM/YY" text in UI state
  purchased_qty: "",
  free_qty: "0",
  purchase_rate: "",
  sale_rate: "",
  mrp: "",
  discount_percent: "0",
  cgst_percent: "0",
  sgst_percent: "0",
  igst_percent: "0",
};

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const money = (n) => num(n).toFixed(2);

// ---- Expiry MM/YY <-> API date helpers ----
// UI only ever shows/collects MM/YY. The backend column is a full DATE,
// so we store day = 01 of that month/year, per pharmacy convention here.
const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/\d{2}$/;

const expiryToApiDate = (mmYY) => {
  if (!mmYY || !EXPIRY_REGEX.test(mmYY)) return null;
  const [mm, yy] = mmYY.split("/");
  return `20${yy}-${mm}-01`;
};

const apiDateToExpiry = (dateStr) => {
  if (!dateStr) return "";
  const [y, m] = dateStr.split("-");
  return `${m}/${y.slice(2)}`;
};

// Auto-insert the "/" as the user types digits, e.g. "0527" -> "05/27"
const formatExpiryInput = (raw) => {
  const digits = raw.replace(/[^\d]/g, "").slice(0, 4);
  if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
};

// Mirrors the backend's per-line calculation exactly, so the on-screen
// totals match what /purchases/ will actually compute and store.
function computeLine(item) {
  const qty = num(item.purchased_qty);
  const rate = num(item.purchase_rate);

  const gross = qty * rate;
  const discountAmt = gross * (num(item.discount_percent) / 100);
  const taxable = gross - discountAmt;

  const gstPercent =
    num(item.cgst_percent) + num(item.sgst_percent) + num(item.igst_percent);
  const gstAmt = taxable * (gstPercent / 100);

  const lineTotal = taxable + gstAmt;

  return { gross, discountAmt, taxable, gstAmt, lineTotal };
}

export default function PurchaseEntry({ purchaseId = null, onSaved }) {
  const [supplier, setSupplier] = useState(emptySupplier);
  const [supplierSuggestions, setSupplierSuggestions] = useState([]);
  const [showSupplierSuggest, setShowSupplierSuggest] = useState(false);
  const supplierDebounce = useRef(null);

  const [invoice, setInvoice] = useState(makeEmptyInvoice());
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoiceFilePreview, setInvoiceFilePreview] = useState(null);
  const fileInputRef = useRef(null);

  const [scanning, setScanning] = useState(false);
  const [scanSuccessMessage, setScanSuccessMessage] = useState("");
  const scanFileInputRef = useRef(null);

  const [totalItems, setTotalItems] = useState(0);
  const [totalQuantity, setTotalQuantity] = useState(0);

  const [itemForm, setItemForm] = useState(emptyItemForm);
  const [medicineSuggestions, setMedicineSuggestions] = useState([]);
  const [showMedicineSuggest, setShowMedicineSuggest] = useState(false);
  const medicineDebounce = useRef(null);
  const medicineInputRef = useRef(null);

  const [items, setItems] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);

  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [purchaseStatus, setPurchaseStatus] = useState(null);
  const [error, setError] = useState("");

  // ---------------- Load existing draft for editing ----------------

  useEffect(() => {
    if (!purchaseId) {
      setPurchaseStatus(null);
      resetAll();
      return;
    }

    const loadDraft = async () => {
      setLoadingDraft(true);
      setError("");
      try {
        const res = await getPurchaseById(purchaseId);
        const p = res.data;

        let supplierDetails = {
          supplier_mobile: "",
          supplier_gst_no: "",
          supplier_dl_no: "",
          supplier_address: "",
        };

        if (p.supplier_id) {
          try {
            const supRes = await getSupplierById(p.supplier_id);
            supplierDetails = {
              supplier_mobile: supRes.data.mobile || "",
              supplier_gst_no: supRes.data.gst_no || "",
              supplier_dl_no: supRes.data.dl_no || "",
              supplier_address: supRes.data.address || "",
            };
          } catch (err) {
            console.error("load supplier:", err);
          }
        }

        setSupplier({
          supplier_id: p.supplier_id,
          supplier_name: p.supplier_name,
          ...supplierDetails,
        });

        setPurchaseStatus(p.status);

        setInvoice({
          invoice_no: p.invoice_no,
          invoice_date: p.invoice_date,
          payment_type: p.payment_type || "Cash",
          remarks: p.remarks || "",
        });

        setTotalItems(p.total_items ?? p.items.length);
        setTotalQuantity(
          p.total_quantity ?? p.items.reduce((s, i) => s + num(i.purchased_qty), 0)
        );

        setItems(
          p.items.map((item) => ({
            medicine_id: item.medicine_id,
            medicine_name: item.medicine_name,
            manufacturer: item.manufacturer || "",
            unit_size: item.unit_size || "",
            schedule: item.schedule || "",
            hsn_code: item.hsn_code || "",
            inventory_location: item.inventory_location || "MAIN STORE",
            batch_no: item.batch_no,
            expiry_date: apiDateToExpiry(item.expiry_date),
            purchased_qty: item.purchased_qty,
            free_qty: item.free_qty,
            purchase_rate: item.purchase_rate,
            sale_rate: item.sale_rate ?? "",
            mrp: item.mrp ?? "",
            discount_percent: item.discount_percent,
            cgst_percent: item.cgst_percent,
            sgst_percent: item.sgst_percent,
            igst_percent: item.igst_percent,
          }))
        );

        setItemForm(emptyItemForm);
        setEditingIndex(null);
        setInvoiceFile(null);
        setInvoiceFilePreview(null);
      } catch (err) {
        console.error("load purchase:", err);
        setError("Failed to load purchase for editing.");
      } finally {
        setLoadingDraft(false);
      }
    };

    loadDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchaseId]);

  // ---------------- Supplier autosuggest ----------------

  const handleSupplierNameChange = (val) => {
    setSupplier((s) => ({ ...s, supplier_name: val, supplier_id: null }));
    setShowSupplierSuggest(true);

    if (supplierDebounce.current) clearTimeout(supplierDebounce.current);

    if (val.trim().length < 2) {
      setSupplierSuggestions([]);
      return;
    }

    supplierDebounce.current = setTimeout(async () => {
      try {
        const res = await searchSuppliers(val.trim());
        setSupplierSuggestions(res.data);
      } catch (err) {
        console.error("supplier search:", err);
      }
    }, DEBOUNCE_MS);
  };

  const pickSupplier = (s) => {
    setSupplier({
      supplier_id: s.id,
      supplier_name: s.supplier_name || "",
      supplier_mobile: s.mobile || "",
      supplier_gst_no: s.gst_no || "",
      supplier_dl_no: s.dl_no || "",
      supplier_address: s.address || "",
    });
    setShowSupplierSuggest(false);
  };

  // ---------------- Medicine autosuggest ----------------

  const handleMedicineNameChange = (val) => {
    setItemForm((f) => ({ ...f, medicine_name: val, medicine_id: null }));
    setShowMedicineSuggest(true);

    if (medicineDebounce.current) clearTimeout(medicineDebounce.current);

    if (val.trim().length < 2) {
      setMedicineSuggestions([]);
      return;
    }

    medicineDebounce.current = setTimeout(async () => {
      try {
        const res = await suggestMedicines(val.trim());
        setMedicineSuggestions(res.data);
      } catch (err) {
        console.error("medicine suggest:", err);
      }
    }, DEBOUNCE_MS);
  };

  const pickMedicine = async (m) => {
    setItemForm((f) => ({
      ...f,
      medicine_id: m.id,
      medicine_name: m.medicine_name,
    }));
    setShowMedicineSuggest(false);

    // manufacturer is the only field medicine_master actually has among the
    // "auto populate" list (unit_size/schedule/hsn/mrp/sale_rate/gst don't
    // exist there) — fetch the full record just for that.
    try {
      const res = await getMedicineById(m.id);
      setItemForm((f) => ({
        ...f,
        manufacturer: res.data.manufacturer || "",
      }));
    } catch (err) {
      console.error("load medicine detail:", err);
    }
  };

  // ---------------- AI Invoice Scanner ----------------
  // Populates this same form — never calls the Purchase Save API itself.
  // Gemini only knows names/text, not our internal IDs, so we resolve
  // supplier_id / medicine_id here using the same search endpoints the
  // manual autosuggest fields already use.

  const matchSupplier = async (scanned) => {
    const name = (scanned.supplier_name || "").trim();
    if (!name) return null;

    try {
      const res = await searchSuppliers(name);
      const exact = res.data.find(
        (s) => s.supplier_name?.trim().toLowerCase() === name.toLowerCase()
      );
      return exact || null;
    } catch (err) {
      console.error("supplier match:", err);
      return null;
    }
  };

  const matchMedicine = async (medicineName) => {
    const name = (medicineName || "").trim();
    if (!name) return null;

    try {
      const res = await suggestMedicines(name);
      const exact = res.data.find(
        (m) => m.medicine_name?.trim().toLowerCase() === name.toLowerCase()
      );
      return exact || res.data[0] || null;
    } catch (err) {
      console.error("medicine match:", err);
      return null;
    }
  };

  const handleScanFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setError("");
    setScanSuccessMessage("");

    try {
      const res = await scanDocument(file, "pharmacy_purchase");
      const result = res.data;

      if (!result.success) {
        setError(result.message || "Unable to scan invoice. Please upload a clear pharmacy purchase invoice.");
        return;
      }

      const data = result.data || {};

      // ---- Supplier: try to reuse an existing record, else keep the
      // scanned text as-is (find_or_create_supplier handles it at save) ----
      const matchedSupplier = await matchSupplier(data);
      setSupplier({
        supplier_id: matchedSupplier?.id || null,
        supplier_name: data.supplier_name || "",
        supplier_mobile: matchedSupplier?.mobile || data.supplier_mobile || "",
        supplier_gst_no: matchedSupplier?.gst_no || data.supplier_gst_no || "",
        supplier_dl_no: matchedSupplier?.dl_no || data.supplier_dl_no || "",
        supplier_address: matchedSupplier?.address || data.supplier_address || "",
      });

      setInvoice({
        invoice_no: data.invoice_no || "",
        invoice_date: data.invoice_date || todayISO(),
        payment_type: PAYMENT_TYPES.includes(data.payment_type) ? data.payment_type : "Cash",
        remarks: data.remarks || "",
      });

      const scannedItems = Array.isArray(data.items) ? data.items : [];

      const resolvedItems = await Promise.all(
        scannedItems.map(async (item) => {
          const matched = await matchMedicine(item.medicine_name);
          return {
            medicine_id: matched?.id || null,
            medicine_name: matched?.medicine_name || item.medicine_name || "",
            manufacturer: item.manufacturer || "",
            unit_size: item.unit_size || "",
            schedule: item.schedule || "",
            hsn_code: item.hsn_code || "",
            inventory_location: item.inventory_location || "MAIN STORE",
            batch_no: item.batch_no || "",
            expiry_date: item.expiry_date || "",
            purchased_qty: item.purchased_qty ?? "",
            free_qty: item.free_qty ?? "0",
            purchase_rate: item.purchase_rate ?? "",
            sale_rate: item.sale_rate ?? "",
            mrp: item.mrp ?? "",
            discount_percent: item.discount_percent ?? "0",
            cgst_percent: item.cgst_percent ?? "0",
            sgst_percent: item.sgst_percent ?? "0",
            igst_percent: item.igst_percent ?? "0",
            _needsReview: !matched?.id,
          };
        })
      );

      setItems(resolvedItems);
      setTotalItems(data.total_items ?? resolvedItems.length);
      setTotalQuantity(
        data.total_quantity ?? resolvedItems.reduce((s, i) => s + num(i.purchased_qty), 0)
      );

      const unmatchedCount = resolvedItems.filter((i) => i._needsReview).length;
      setScanSuccessMessage(
        unmatchedCount > 0
          ? `Invoice scanned successfully. ${unmatchedCount} item(s) need a medicine match — edit those rows before saving.`
          : "Invoice scanned successfully. Please review the details before saving."
      );
    } catch (err) {
      console.error("scan invoice:", err);
      setError(err.response?.data?.detail || "Unable to scan invoice. Please try again.");
    } finally {
      setScanning(false);
      if (scanFileInputRef.current) scanFileInputRef.current.value = "";
    }
  };

  // ---------------- Item grid ----------------

  const resetItemForm = () => {
    setItemForm(emptyItemForm);
    setEditingIndex(null);
    medicineInputRef.current?.focus();
  };

  const recalcTotals = (rows) => {
    setTotalItems(rows.length);
    setTotalQuantity(rows.reduce((sum, i) => sum + num(i.purchased_qty), 0));
  };

  const handleAddItem = () => {
    setError("");

    if (!itemForm.medicine_id) {
      setError("Select a medicine from the suggestion list before adding.");
      return;
    }
    if (!itemForm.batch_no.trim()) {
      setError("Batch number is required.");
      return;
    }
    if (num(itemForm.purchased_qty) <= 0) {
      setError("Purchase quantity must be greater than 0.");
      return;
    }
    if (num(itemForm.purchase_rate) < 0) {
      setError("Purchase rate cannot be negative.");
      return;
    }
    if (itemForm.expiry_date && !EXPIRY_REGEX.test(itemForm.expiry_date)) {
      setError("Expiry date must be in MM/YY format.");
      return;
    }

    // medicine_id is guaranteed valid at this point, so any review flag
    // carried over from a scanned item (via handleEditItem) is cleared.
    const newItem = { ...itemForm, _needsReview: false };

    const updated =
      editingIndex !== null
        ? items.map((it, i) => (i === editingIndex ? newItem : it))
        : [...items, newItem];

    setItems(updated);
    recalcTotals(updated);
    resetItemForm();
  };

  const handleEditItem = (idx) => {
    setItemForm(items[idx]);
    setEditingIndex(idx);
    medicineInputRef.current?.focus();
  };

  const handleDeleteItem = (idx) => {
    const updated = items.filter((_, i) => i !== idx);
    setItems(updated);
    recalcTotals(updated);
    if (editingIndex === idx) resetItemForm();
  };

  const handleItemKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddItem();
    }
  };

  // ---------------- Totals ----------------

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const line = computeLine(item);
        acc.gross += line.gross;
        acc.discount += line.discountAmt;
        acc.gst += line.gstAmt;
        acc.net += line.lineTotal;
        return acc;
      },
      { gross: 0, discount: 0, gst: 0, net: 0 }
    );
  }, [items]);

  // ---------------- Save ----------------

  const resetAll = () => {
    setSupplier(emptySupplier);
    setInvoice(makeEmptyInvoice());
    setTotalItems(0);
    setTotalQuantity(0);
    resetItemForm();
    setItems([]);
    setInvoiceFile(null);
    setInvoiceFilePreview(null);
    setScanSuccessMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const buildPayload = () => ({
    supplier_id: supplier.supplier_id || 0,
    supplier_name: supplier.supplier_name,
    supplier_mobile: supplier.supplier_mobile,
    supplier_gst_no: supplier.supplier_gst_no,
    supplier_dl_no: supplier.supplier_dl_no,
    supplier_address: supplier.supplier_address,
    invoice_no: invoice.invoice_no,
    invoice_date: invoice.invoice_date,
    payment_type: invoice.payment_type,
    remarks: invoice.remarks,
    total_items: num(totalItems),
    total_quantity: num(totalQuantity),
    items: items.map((item) => ({
      medicine_id: item.medicine_id,
      manufacturer: item.manufacturer || null,
      unit_size: item.unit_size || null,
      schedule: item.schedule || null,
      hsn_code: item.hsn_code || null,
      inventory_location: item.inventory_location || "MAIN STORE",
      batch_no: item.batch_no,
      expiry_date: expiryToApiDate(item.expiry_date),
      purchased_qty: num(item.purchased_qty),
      free_qty: num(item.free_qty),
      purchase_rate: num(item.purchase_rate),
      sale_rate: item.sale_rate === "" ? null : num(item.sale_rate),
      mrp: item.mrp === "" ? null : num(item.mrp),
      discount_percent: num(item.discount_percent),
      cgst_percent: num(item.cgst_percent),
      sgst_percent: num(item.sgst_percent),
      igst_percent: num(item.igst_percent),
    })),
  });

  const validateForSave = () => {
    if (!supplier.supplier_name.trim()) {
      setError("Supplier name is required.");
      return false;
    }
    if (!invoice.invoice_no.trim()) {
      setError("Invoice number is required.");
      return false;
    }
    if (!invoice.invoice_date) {
      setError("Invoice date is required.");
      return false;
    }
    if (items.length === 0) {
      setError("Add at least one medicine line item before saving.");
      return false;
    }
    if (items.some((it) => !it.medicine_id)) {
      setError(
        "Some scanned items couldn't be matched to a medicine. Click Edit on the highlighted rows and pick the correct medicine before saving."
      );
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    setError("");
    if (!validateForSave()) return;

    const payload = buildPayload();
    if (!payload.supplier_id) delete payload.supplier_id;

    setSaving(true);
    try {
      if (purchaseId) {
        await updatePurchase(purchaseId, payload);
        alert("Draft updated.");
      } else {
        await createPurchase(payload);
        alert("Purchase saved as DRAFT.");
        resetAll();
      }
      onSaved && onSaved();
    } catch (err) {
      console.error("save purchase:", err);
      setError(err.response?.data?.detail || "Failed to save purchase.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPurchase = async () => {
    if (!purchaseId) return;
    if (!window.confirm("Confirm this purchase? Confirmed purchases can no longer be edited.")) {
      return;
    }

    setConfirming(true);
    setError("");
    try {
      await confirmPurchase(purchaseId);
      alert("Purchase confirmed.");
      onSaved && onSaved();
    } catch (err) {
      console.error("confirm purchase:", err);
      setError(err.response?.data?.detail || "Failed to confirm purchase.");
    } finally {
      setConfirming(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    setInvoiceFile(file || null);

    if (file && file.type.startsWith("image/")) {
      setInvoiceFilePreview(URL.createObjectURL(file));
    } else {
      setInvoiceFilePreview(null);
    }
  };

  const clearInvoiceFile = () => {
    setInvoiceFile(null);
    setInvoiceFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const isReadOnly = Boolean(purchaseId) && purchaseStatus && purchaseStatus !== "DRAFT";

  return (
    <div className="container-xl">
      <div className="d-flex align-items-center mb-3">
        <h2 className="m-0 d-flex align-items-center">
          <IconReceipt2 size={20} className="me-2" />
          {purchaseId ? `Purchase #${purchaseId}${isReadOnly ? " (Read Only)" : " — Edit Draft"}` : "New Purchase Entry"}
        </h2>
      </div>

      {loadingDraft && (
        <div className="text-center text-muted py-4">Loading draft...</div>
      )}

      {!loadingDraft && (
      <>

      {isReadOnly && (
        <div className="alert alert-info">
          This purchase is <strong>{purchaseStatus}</strong> and can no longer be edited.
        </div>
      )}

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button className="btn-close" onClick={() => setError("")} />
        </div>
      )}

      {scanSuccessMessage && (
        <div className="alert alert-success d-flex justify-content-between align-items-center">
          <span>{scanSuccessMessage}</span>
          <button className="btn-close" onClick={() => setScanSuccessMessage("")} />
        </div>
      )}

      {scanning && (
        <div className="alert alert-info d-flex align-items-center">
          <div className="spinner-border spinner-border-sm me-2" role="status" />
          Scanning invoice...
        </div>
      )}

      <fieldset disabled={isReadOnly || scanning} style={{ border: "none", padding: 0, margin: 0 }}>

      {/* SUPPLIER INFORMATION */}
      <div className="card mb-3">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h3 className="card-title d-flex align-items-center m-0">
            <IconTruckDelivery size={18} className="me-2" />
            Supplier Information
          </h3>

          <div className="d-flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              capture="environment"
              className="d-none"
              onChange={handleFileSelect}
            />
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <IconCamera size={16} className="me-1" />
              Upload Bill
            </button>

            <input
              ref={scanFileInputRef}
              type="file"
              accept="image/*,.pdf"
              capture="environment"
              className="d-none"
              onChange={handleScanFileSelect}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => scanFileInputRef.current?.click()}
              disabled={scanning}
            >
              <IconScan size={16} className="me-1" />
              {scanning ? "Scanning..." : "Scan Invoice"}
            </button>
          </div>
        </div>
        <div className="card-body">
          {invoiceFile && (
            <div className="alert alert-success d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center">
                {invoiceFilePreview ? (
                  <img
                    src={invoiceFilePreview}
                    alt="Invoice preview"
                    style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 4 }}
                    className="me-2"
                  />
                ) : (
                  <IconFileCheck size={20} className="me-2" />
                )}
                <span>{invoiceFile.name}</span>
              </div>
              <button className="btn btn-sm btn-outline-danger" onClick={clearInvoiceFile}>
                <IconX size={14} />
              </button>
            </div>
          )}

          <div className="row g-2">
            <div className="col-md-3 position-relative">
              <label className="form-label">Supplier</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search or type supplier name"
                value={supplier.supplier_name}
                onChange={(e) => handleSupplierNameChange(e.target.value)}
                onFocus={() =>
                  supplier.supplier_name.trim().length >= 2 &&
                  setShowSupplierSuggest(true)
                }
                onBlur={() => setTimeout(() => setShowSupplierSuggest(false), 150)}
                autoComplete="off"
              />
              {showSupplierSuggest && supplierSuggestions.length > 0 && (
                <div className="dropdown-menu show w-100 shadow-sm" style={{ maxHeight: 260, overflowY: "auto" }}>
                  {supplierSuggestions.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      className="dropdown-item"
                      onMouseDown={() => pickSupplier(s)}
                    >
                      <div className="fw-bold">{s.supplier_name}</div>
                      <div className="small text-secondary">
                        {s.mobile || "-"} {s.gst_no ? `· ${s.gst_no}` : ""}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-md-2">
              <label className="form-label">Mobile</label>
              <input
                type="text"
                className="form-control"
                value={supplier.supplier_mobile}
                onChange={(e) =>
                  setSupplier((s) => ({ ...s, supplier_mobile: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">GST Number</label>
              <input
                type="text"
                className="form-control"
                value={supplier.supplier_gst_no}
                onChange={(e) =>
                  setSupplier((s) => ({ ...s, supplier_gst_no: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">Drug License No</label>
              <input
                type="text"
                className="form-control"
                value={supplier.supplier_dl_no}
                onChange={(e) =>
                  setSupplier((s) => ({ ...s, supplier_dl_no: e.target.value }))
                }
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                value={supplier.supplier_address}
                onChange={(e) =>
                  setSupplier((s) => ({ ...s, supplier_address: e.target.value }))
                }
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Invoice Number</label>
              <input
                type="text"
                className="form-control"
                value={invoice.invoice_no}
                onChange={(e) =>
                  setInvoice((i) => ({ ...i, invoice_no: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">Invoice Date</label>
              <input
                type="date"
                className="form-control"
                value={invoice.invoice_date}
                onChange={(e) =>
                  setInvoice((i) => ({ ...i, invoice_date: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">Payment Type</label>
              <select
                className="form-select"
                value={invoice.payment_type}
                onChange={(e) =>
                  setInvoice((i) => ({ ...i, payment_type: e.target.value }))
                }
              >
                {PAYMENT_TYPES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-5">
              <label className="form-label">Remarks</label>
              <input
                type="text"
                className="form-control"
                value={invoice.remarks}
                onChange={(e) =>
                  setInvoice((i) => ({ ...i, remarks: e.target.value }))
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* MEDICINE ENTRY */}
      <div className="card mb-3">
        <div className="card-header">
          <h3 className="card-title d-flex align-items-center">
            <IconPill size={18} className="me-2" />
            Medicine Entry
          </h3>
        </div>
        <div className="card-body" onKeyDown={handleItemKeyDown}>
          <div className="row g-2 align-items-end">
            <div className="col-md-3 position-relative">
              <label className="form-label">Medicine</label>
              <input
                ref={medicineInputRef}
                type="text"
                className="form-control"
                placeholder="Search medicine"
                value={itemForm.medicine_name}
                onChange={(e) => handleMedicineNameChange(e.target.value)}
                onFocus={() =>
                  itemForm.medicine_name.trim().length >= 2 &&
                  setShowMedicineSuggest(true)
                }
                onBlur={() => setTimeout(() => setShowMedicineSuggest(false), 150)}
                autoComplete="off"
              />
              {showMedicineSuggest && medicineSuggestions.length > 0 && (
                <div className="dropdown-menu show w-100 shadow-sm" style={{ maxHeight: 260, overflowY: "auto" }}>
                  {medicineSuggestions.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      className="dropdown-item"
                      onMouseDown={() => pickMedicine(m)}
                    >
                      <div className="fw-bold">{m.medicine_name}</div>
                      <div className="small text-secondary">{m.composition}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-md-2">
              <label className="form-label">Manufacturer</label>
              <input
                type="text"
                className="form-control"
                value={itemForm.manufacturer}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, manufacturer: e.target.value }))
                }
              />
            </div>

            <div className="col-md-1">
              <label className="form-label">Unit</label>
              <input
                type="text"
                className="form-control"
                placeholder="10 TAB"
                value={itemForm.unit_size}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, unit_size: e.target.value }))
                }
              />
            </div>

            <div className="col-md-1">
              <label className="form-label">Sch.</label>
              <input
                type="text"
                className="form-control"
                placeholder="H"
                value={itemForm.schedule}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, schedule: e.target.value }))
                }
              />
            </div>

            <div className="col-md-1">
              <label className="form-label">HSN</label>
              <input
                type="text"
                className="form-control"
                value={itemForm.hsn_code}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, hsn_code: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2 position-relative">
              <label className="form-label">Rack / Location</label>
              <input
                type="text"
                className="form-control"
                list="inventory-location-options"
                value={itemForm.inventory_location}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, inventory_location: e.target.value }))
                }
              />
              <datalist id="inventory-location-options">
                {INVENTORY_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div className="col-md-2">
              <label className="form-label">Batch No</label>
              <input
                type="text"
                className="form-control"
                value={itemForm.batch_no}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, batch_no: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="row g-2 align-items-end mt-1">
            <div className="col-md-2">
              <label className="form-label">Expiry (MM/YY)</label>
              <input
                type="text"
                className="form-control"
                placeholder="MM/YY"
                maxLength={5}
                value={itemForm.expiry_date}
                onChange={(e) =>
                  setItemForm((f) => ({
                    ...f,
                    expiry_date: formatExpiryInput(e.target.value),
                  }))
                }
              />
            </div>

            <div className="col-md-1">
              <label className="form-label">Qty</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.purchased_qty}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, purchased_qty: e.target.value }))
                }
              />
            </div>

            <div className="col-md-1">
              <label className="form-label">Free</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.free_qty}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, free_qty: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">P.Rate</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.purchase_rate}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, purchase_rate: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">S.Rate</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.sale_rate}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, sale_rate: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">MRP</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.mrp}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, mrp: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">Disc %</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.discount_percent}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, discount_percent: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="row g-2 align-items-end mt-1">
            <div className="col-md-2">
              <label className="form-label">CGST %</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.cgst_percent}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, cgst_percent: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">SGST %</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.sgst_percent}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, sgst_percent: e.target.value }))
                }
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">IGST %</label>
              <input
                type="number"
                className="form-control"
                value={itemForm.igst_percent}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, igst_percent: e.target.value }))
                }
              />
            </div>

            <div className="col-md-6 d-flex justify-content-end gap-2">
              {editingIndex !== null && (
                <button className="btn btn-outline-secondary" onClick={resetItemForm}>
                  <IconX size={16} className="me-1" />
                  Cancel Edit
                </button>
              )}
              <button className="btn btn-primary" onClick={handleAddItem}>
                <IconPlus size={16} className="me-1" />
                {editingIndex !== null ? "Update Item" : "Add Item"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ITEM GRID */}
      <div className="card mb-3">
        <div className="table-responsive">
          <table className="table table-vcenter table-hover">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Manufacturer</th>
                <th>Unit</th>
                <th>Sch.</th>
                <th>HSN</th>
                <th>Location</th>
                <th>Batch</th>
                <th>Expiry</th>
                <th className="text-end">Qty</th>
                <th className="text-end">Free</th>
                <th className="text-end">P.Rate</th>
                <th className="text-end">S.Rate</th>
                <th className="text-end">MRP</th>
                <th className="text-end">Disc %</th>
                <th className="text-end">GST %</th>
                <th className="text-end">Line Total</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const line = computeLine(item);
                const gstPercent =
                  num(item.cgst_percent) +
                  num(item.sgst_percent) +
                  num(item.igst_percent);

                return (
                  <tr key={idx} className={item._needsReview ? "table-warning" : ""}>
                    <td>
                      {item.medicine_name}
                      {item._needsReview && (
                        <span className="badge bg-yellow-lt text-yellow ms-1" title="Couldn't match a medicine — edit this row">
                          <IconAlertTriangle size={12} className="me-1" />
                          Match needed
                        </span>
                      )}
                    </td>
                    <td>{item.manufacturer || "-"}</td>
                    <td>{item.unit_size || "-"}</td>
                    <td>{item.schedule || "-"}</td>
                    <td>{item.hsn_code || "-"}</td>
                    <td>{item.inventory_location || "-"}</td>
                    <td>{item.batch_no}</td>
                    <td>{item.expiry_date || "-"}</td>
                    <td className="text-end">{item.purchased_qty}</td>
                    <td className="text-end">{item.free_qty || 0}</td>
                    <td className="text-end">{money(item.purchase_rate)}</td>
                    <td className="text-end">{item.sale_rate ? money(item.sale_rate) : "-"}</td>
                    <td className="text-end">{item.mrp ? money(item.mrp) : "-"}</td>
                    <td className="text-end">{num(item.discount_percent)}%</td>
                    <td className="text-end">{gstPercent}%</td>
                    <td className="text-end fw-bold">{money(line.lineTotal)}</td>
                    <td>
                      <div className="btn-group" role="group">
                        <button
                          className="btn btn-sm btn-outline-warning"
                          title="Edit"
                          onClick={() => handleEditItem(idx)}
                        >
                          <IconEdit size={14} />
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          onClick={() => handleDeleteItem(idx)}
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={17} className="text-center text-muted py-4">
                    No items added yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SUMMARY + SAVE */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-center mb-2">
            <div className="col-md-2">
              <label className="form-label small text-secondary mb-0">Total Items</label>
              <input
                type="number"
                className="form-control"
                value={totalItems}
                onChange={(e) => setTotalItems(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label small text-secondary mb-0">Total Quantity</label>
              <input
                type="number"
                className="form-control"
                value={totalQuantity}
                onChange={(e) => setTotalQuantity(e.target.value)}
              />
            </div>
          </div>

          <div className="row g-2 align-items-center">
            <div className="col-md-2">
              <div className="text-secondary small">Gross Amount</div>
              <div className="fs-4">{money(totals.gross)}</div>
            </div>
            <div className="col-md-2">
              <div className="text-secondary small">Discount Amount</div>
              <div className="fs-4">{money(totals.discount)}</div>
            </div>
            <div className="col-md-2">
              <div className="text-secondary small">GST Amount</div>
              <div className="fs-4">{money(totals.gst)}</div>
            </div>
            <div className="col-md-2">
              <div className="text-secondary small">Net Amount</div>
              <div className="fs-4 fw-bold text-primary">{money(totals.net)}</div>
            </div>
            <div className="col-md-4 d-flex justify-content-end gap-2">
              <button className="btn btn-outline-secondary" onClick={resetAll} disabled={saving}>
                <IconX size={16} className="me-1" />
                Clear
              </button>
              {purchaseId && (
                <button
                  className="btn btn-outline-success"
                  onClick={handleConfirmPurchase}
                  disabled={confirming || saving}
                >
                  <IconCircleCheck size={16} className="me-1" />
                  {confirming ? "Confirming..." : "Confirm Purchase"}
                </button>
              )}
              <button className="btn btn-success" onClick={handleSave} disabled={saving}>
                <IconDeviceFloppy size={16} className="me-1" />
                {saving ? "Saving..." : purchaseId ? "Update Draft" : "Save Purchase"}
              </button>
            </div>
          </div>
        </div>
      </div>

      </fieldset>

      </>
      )}
    </div>
  );
}