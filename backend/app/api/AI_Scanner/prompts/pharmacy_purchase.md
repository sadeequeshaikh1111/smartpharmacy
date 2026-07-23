# Pharmacy Purchase Invoice Extraction

Analyze the uploaded pharmacy purchase invoice.

Extract supplier details.

Extract invoice details.

Extract medicine rows.

Return

{
  "success": true,
  "message": "",
  "data": {
    "supplier_id": null,
    "supplier_name": "",
    "supplier_mobile": "",
    "supplier_gst_no": "",
    "supplier_dl_no": "",
    "supplier_address": "",
    "invoice_no": "",
    "invoice_date": "",
    "payment_type": "",
    "remarks": "",
    "total_items": 0,
    "total_quantity": 0,
    "items": [
      {
        "medicine_id": null,
        "medicine_name": "",
        "manufacturer": "",
        "unit_size": "",
        "schedule": "",
        "hsn_code": "",
        "inventory_location": "MAIN STORE",
        "batch_no": "",
        "expiry_date": "",
        "purchased_qty": 0,
        "free_qty": 0,
        "purchase_rate": 0,
        "sale_rate": 0,
        "mrp": 0,
        "discount_percent": 0,
        "cgst_percent": 0,
        "sgst_percent": 0,
        "igst_percent": 0
      }
    ]
  }
}

Rules

supplier_id must always be null.

medicine_id must always be null.

invoice_date should be YYYY-MM-DD.

expiry_date should be YYYY-MM-DD.

If expiry is MM/YY convert to YYYY-MM-01.

Example

11/29

↓

2029-11-01

inventory_location must always be MAIN STORE.

total_items equals number of medicine rows.

total_quantity equals sum of purchased_qty.

If GST is shown as a single percentage

Split equally into CGST and SGST.

Ignore totals.

Ignore freight.

Ignore bank information.

Ignore QR codes.

Ignore payment instructions.

Ignore advertisement text.

Return one medicine object for each medicine row.