import { useState, useEffect, useCallback } from "react";
import PurchaseEntry from "./Purchaseentry";
import { getPurchases, deletePurchase, confirmPurchase } from "../services/purchaseService";
import {
  IconReceipt2,
  IconFileDescription,
  IconHistory,
  IconEdit,
  IconTrash,
  IconCircleCheck,
  IconSearch,
  IconX,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";

const PAGE_SIZE = 10;

const TABS = [
  { key: "new", label: "New Purchase", icon: IconReceipt2 },
  { key: "drafts", label: "Draft Purchases", icon: IconFileDescription },
  { key: "history", label: "Purchase History", icon: IconHistory },
];

function SearchBar({ filters, onChange, onSearch, onClear }) {
  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small text-secondary mb-0">Invoice No</label>
            <input
              type="text"
              className="form-control"
              value={filters.invoiceNo}
              onChange={(e) => onChange({ ...filters, invoiceNo: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label small text-secondary mb-0">Supplier Name</label>
            <input
              type="text"
              className="form-control"
              value={filters.supplierName}
              onChange={(e) => onChange({ ...filters, supplierName: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small text-secondary mb-0">Invoice Date</label>
            <input
              type="date"
              className="form-control"
              value={filters.date}
              onChange={(e) => onChange({ ...filters, date: e.target.value })}
            />
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button className="btn btn-primary" onClick={onSearch}>
              <IconSearch size={16} className="me-1" />
              Search
            </button>
            <button className="btn btn-outline-secondary" onClick={onClear}>
              <IconX size={16} className="me-1" />
              Clear
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="card-footer d-flex align-items-center justify-content-between">
      <div className="text-secondary">
        Page {page} of {totalPages}
      </div>
      <div className="btn-group">
        <button
          className="btn btn-outline-secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <IconChevronLeft size={16} />
        </button>
        <button
          className="btn btn-outline-secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <IconChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function PurchaseTable({ rows, mode, onEdit, onDelete, onConfirm, busyId, page, totalPages, onPageChange }) {
  return (
    <div className="card">
      <div className="table-responsive">
        <table className="table table-vcenter table-hover">
          <thead>
            <tr>
              <th>Invoice No</th>
              <th>Invoice Date</th>
              <th>Supplier</th>
              <th className="text-end">Grand Total</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.purchase_id}>
                <td>{p.invoice_no}</td>
                <td>{p.invoice_date}</td>
                <td>{p.supplier_name}</td>
                <td className="text-end">{Number(p.grand_total).toFixed(2)}</td>
                <td>
                  <span
                    className={`badge ${
                      p.status === "DRAFT"
                        ? "bg-yellow-lt"
                        : p.status === "CONFIRMED"
                        ? "bg-green-lt"
                        : "bg-red-lt"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td>{new Date(p.created_at).toLocaleDateString()}</td>
                <td>
                  {mode === "drafts" ? (
                    <div className="btn-group" role="group">
                      <button
                        className="btn btn-sm btn-outline-warning"
                        title="Edit"
                        onClick={() => onEdit(p.purchase_id)}
                      >
                        <IconEdit size={14} />
                      </button>
                      <button
                        className="btn btn-sm btn-outline-success"
                        title="Confirm"
                        disabled={busyId === p.purchase_id}
                        onClick={() => onConfirm(p.purchase_id)}
                      >
                        <IconCircleCheck size={14} />
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        title="Delete"
                        disabled={busyId === p.purchase_id}
                        onClick={() => onDelete(p.purchase_id)}
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => onEdit(p.purchase_id)}
                    >
                      View
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-muted py-5">
                  {mode === "drafts" ? "No draft purchases" : "No purchase history yet"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
    </div>
  );
}

const emptyFilters = { invoiceNo: "", supplierName: "", date: "" };

export default function Purchases() {
  const [activeTab, setActiveTab] = useState("new");
  const [editingId, setEditingId] = useState(null);

  const [draftRows, setDraftRows] = useState([]);
  const [draftPage, setDraftPage] = useState(1);
  const [draftTotal, setDraftTotal] = useState(0);
  const [draftFilters, setDraftFilters] = useState(emptyFilters);

  const [historyRows, setHistoryRows] = useState([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyFilters, setHistoryFilters] = useState(emptyFilters);

  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const buildParams = (status, page, filters) => ({
    status,
    page,
    page_size: PAGE_SIZE,
    invoice_no: filters.invoiceNo || undefined,
    supplier_name: filters.supplierName || undefined,
    date_from: filters.date || undefined,
    date_to: filters.date || undefined,
  });

  const loadDrafts = useCallback(async (page = draftPage, filters = draftFilters) => {
    setLoading(true);
    try {
      const res = await getPurchases(buildParams("DRAFT", page, filters));
      setDraftRows(res.data.items);
      setDraftTotal(res.data.total);
      setDraftPage(res.data.page);
    } catch (err) {
      console.error("load drafts:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftPage, draftFilters]);

  const loadHistory = useCallback(async (page = historyPage, filters = historyFilters) => {
    setLoading(true);
    try {
      const res = await getPurchases(buildParams("CONFIRMED,CANCELLED", page, filters));
      setHistoryRows(res.data.items);
      setHistoryTotal(res.data.total);
      setHistoryPage(res.data.page);
    } catch (err) {
      console.error("load history:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyPage, historyFilters]);

  useEffect(() => {
    if (activeTab === "drafts") loadDrafts(1, draftFilters);
    if (activeTab === "history") loadHistory(1, historyFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const goToTab = (tab) => {
    if (tab !== "new") setEditingId(null);
    setActiveTab(tab);
  };

  const handleNewPurchase = () => {
    setEditingId(null);
    setActiveTab("new");
  };

  const handleEdit = (id) => {
    setEditingId(id);
    setActiveTab("new");
  };

  const handleSaved = () => {
    // Called by PurchaseEntry after create/update/confirm.
    setEditingId(null);
    setActiveTab("drafts");
    loadDrafts(1, draftFilters);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this draft purchase? This cannot be undone.")) return;
    setBusyId(id);
    try {
      await deletePurchase(id);
      await loadDrafts(draftPage, draftFilters);
    } catch (err) {
      console.error("delete purchase:", err);
      alert(err.response?.data?.detail || "Failed to delete draft");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirm = async (id) => {
    if (!window.confirm("Confirm this purchase? It can no longer be edited afterwards.")) return;
    setBusyId(id);
    try {
      await confirmPurchase(id);
      await loadDrafts(1, draftFilters);
      setActiveTab("history");
      await loadHistory(1, historyFilters);
    } catch (err) {
      console.error("confirm purchase:", err);
      alert(err.response?.data?.detail || "Failed to confirm purchase");
    } finally {
      setBusyId(null);
    }
  };

  const draftTotalPages = Math.max(1, Math.ceil(draftTotal / PAGE_SIZE));
  const historyTotalPages = Math.max(1, Math.ceil(historyTotal / PAGE_SIZE));

  return (
    <div className="container-xl">
      <ul className="nav nav-tabs mb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <li className="nav-item" key={tab.key}>
              <a
                href="#"
                className={`nav-link d-flex align-items-center ${
                  activeTab === tab.key ? "active" : ""
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  if (tab.key === "new" && activeTab !== "new") {
                    handleNewPurchase();
                  } else {
                    goToTab(tab.key);
                  }
                }}
              >
                <Icon size={16} className="me-1" />
                {tab.label}
              </a>
            </li>
          );
        })}
      </ul>

      {activeTab === "new" && (
        <PurchaseEntry purchaseId={editingId} onSaved={handleSaved} />
      )}

      {activeTab === "drafts" && (
        <>
          <SearchBar
            filters={draftFilters}
            onChange={setDraftFilters}
            onSearch={() => loadDrafts(1, draftFilters)}
            onClear={() => {
              setDraftFilters(emptyFilters);
              loadDrafts(1, emptyFilters);
            }}
          />
          {loading ? (
            <div className="text-center text-muted py-5">Loading...</div>
          ) : (
            <PurchaseTable
              rows={draftRows}
              mode="drafts"
              onEdit={handleEdit}
              onDelete={handleDelete}
              onConfirm={handleConfirm}
              busyId={busyId}
              page={draftPage}
              totalPages={draftTotalPages}
              onPageChange={(p) => loadDrafts(p, draftFilters)}
            />
          )}
        </>
      )}

      {activeTab === "history" && (
        <>
          <SearchBar
            filters={historyFilters}
            onChange={setHistoryFilters}
            onSearch={() => loadHistory(1, historyFilters)}
            onClear={() => {
              setHistoryFilters(emptyFilters);
              loadHistory(1, emptyFilters);
            }}
          />
          {loading ? (
            <div className="text-center text-muted py-5">Loading...</div>
          ) : (
            <PurchaseTable
              rows={historyRows}
              mode="history"
              onEdit={handleEdit}
              page={historyPage}
              totalPages={historyTotalPages}
              onPageChange={(p) => loadHistory(p, historyFilters)}
            />
          )}
        </>
      )}
    </div>
  );
}