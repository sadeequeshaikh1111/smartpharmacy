import { useState, useRef, useCallback } from "react";
import {
  getAllMedicines,
  searchMedicines,
  suggestMedicines,
  getAlternatives
} from "../services/MedicineMaster";
import {
  IconSearch,
  IconPill,
  IconReplace,
  IconX,
  IconChevronLeft,
  IconChevronRight
} from "@tabler/icons-react";

const PAGE_SIZE = 50;
const DEBOUNCE_MS = 300;

export default function MedicineMaster() {
  const [nameQuery, setNameQuery] = useState("");
  const [compositionQuery, setCompositionQuery] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // autosuggest state — separate for each field
  const [nameSuggestions, setNameSuggestions] = useState([]);
  const [compSuggestions, setCompSuggestions] = useState([]);
  const [showNameSuggest, setShowNameSuggest] = useState(false);
  const [showCompSuggest, setShowCompSuggest] = useState(false);

  const nameDebounce = useRef(null);
  const compDebounce = useRef(null);

  const [showAltModal, setShowAltModal] = useState(false);
  const [altLoading, setAltLoading] = useState(false);
  const [altList, setAltList] = useState([]);
  const [selectedMedicine, setSelectedMedicine] = useState(null);

  const [hasSearched, setHasSearched] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const runSearch = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setHasSearched(true);
    try {
      const hasQuery = nameQuery.trim() || compositionQuery.trim();

      const res = hasQuery
        ? await searchMedicines({
            medicine_name: nameQuery.trim(),
            composition: compositionQuery.trim(),
            page: targetPage,
            pageSize: PAGE_SIZE
          })
        : await getAllMedicines(targetPage, PAGE_SIZE);

      setMedicines(res.data.items);
      setTotal(res.data.total);
      setPage(res.data.page);
    } catch (err) {
      console.error("search:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameQuery, compositionQuery]);

  // Intentionally no useEffect calling runSearch on mount —
  // table stays empty until the user actually searches.

  const handleSearch = (e) => {
    e.preventDefault();
    setShowNameSuggest(false);
    setShowCompSuggest(false);
    runSearch(1);
  };

  const handleClear = () => {
    setNameQuery("");
    setCompositionQuery("");
    setShowNameSuggest(false);
    setShowCompSuggest(false);
    setMedicines([]);
    setTotal(0);
    setPage(1);
    setHasSearched(false);
  };

  const goToPage = (p) => {
    if (p < 1 || p > totalPages) return;
    runSearch(p);
  };

  // ---- Autosuggest handlers ----

  const handleNameChange = (val) => {
    setNameQuery(val);
    setShowNameSuggest(true);

    if (nameDebounce.current) clearTimeout(nameDebounce.current);

    if (val.trim().length < 2) {
      setNameSuggestions([]);
      return;
    }

    nameDebounce.current = setTimeout(async () => {
      try {
        const res = await suggestMedicines(val.trim());
        setNameSuggestions(res.data);
      } catch (err) {
        console.error("suggest:", err);
      }
    }, DEBOUNCE_MS);
  };

  const handleCompositionChange = (val) => {
    setCompositionQuery(val);
    setShowCompSuggest(true);

    if (compDebounce.current) clearTimeout(compDebounce.current);

    if (val.trim().length < 2) {
      setCompSuggestions([]);
      return;
    }

    compDebounce.current = setTimeout(async () => {
      try {
        const res = await suggestMedicines(val.trim());
        setCompSuggestions(res.data);
      } catch (err) {
        console.error("suggest:", err);
      }
    }, DEBOUNCE_MS);
  };

  const pickNameSuggestion = (item) => {
    setNameQuery(item.medicine_name);
    setShowNameSuggest(false);
  };

  const pickCompositionSuggestion = (item) => {
    setCompositionQuery(item.composition);
    setShowCompSuggest(false);
  };

  const openAlternatives = async (medicine) => {
    setSelectedMedicine(medicine);
    setShowAltModal(true);
    setAltLoading(true);
    try {
      const res = await getAlternatives(medicine.id);
      setAltList(res.data);
    } catch (err) {
      console.error("alternatives:", err);
      setAltList([]);
    } finally {
      setAltLoading(false);
    }
  };

  return (
    <div className="container-xl">
      <div className="d-flex align-items-center mb-3">
        <h2 className="m-0 d-flex align-items-center">
          <IconPill size={20} className="me-2" />
          Medicine Master
        </h2>
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <form className="row g-2 align-items-end" onSubmit={handleSearch}>

            {/* NAME FIELD with autosuggest */}
            <div className="col-md-4 position-relative">
              <label className="form-label">Medicine / Brand Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Crocin"
                value={nameQuery}
                onChange={(e) => handleNameChange(e.target.value)}
                onFocus={() => nameQuery.trim().length >= 2 && setShowNameSuggest(true)}
                onBlur={() => setTimeout(() => setShowNameSuggest(false), 150)}
                autoComplete="off"
              />
              {showNameSuggest && nameSuggestions.length > 0 && (
                <div
                  className="position-absolute"
                  style={{
                    top: "100%",
                    left: 0,
                    zIndex: 1050,
                    minWidth: "100%",
                    width: "max-content",
                    maxWidth: "480px",
                    maxHeight: "260px",
                    overflowY: "auto",
                    overflowX: "hidden",
                    backgroundColor: "#ffffff",
                    border: "1px solid #dcdfe6",
                    borderRadius: "6px",
                    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.15)",
                    marginTop: "2px"
                  }}
                >
                  {nameSuggestions.map((item) => (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onMouseDown={() => pickNameSuggestion(item)}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f5f7fa")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "8px 12px",
                        borderBottom: "1px solid #f1f1f1",
                        backgroundColor: "#ffffff",
                        cursor: "pointer",
                        whiteSpace: "normal",
                        wordBreak: "break-word",
                        textAlign: "left"
                      }}
                    >
                      <div style={{ fontWeight: 500, color: "#1a1a1a" }}>
                        {item.medicine_name}
                      </div>
                      <div style={{ fontSize: "12px", color: "#8a8a8a" }}>
                        {item.composition}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* COMPOSITION FIELD with autosuggest */}
            <div className="col-md-4 position-relative">
              <label className="form-label">Composition</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Paracetamol"
                value={compositionQuery}
                onChange={(e) => handleCompositionChange(e.target.value)}
                onFocus={() => compositionQuery.trim().length >= 2 && setShowCompSuggest(true)}
                onBlur={() => setTimeout(() => setShowCompSuggest(false), 150)}
                autoComplete="off"
              />
              {showCompSuggest && compSuggestions.length > 0 && (
                <div
                  className="position-absolute"
                  style={{
                    top: "100%",
                    left: 0,
                    zIndex: 1050,
                    minWidth: "100%",
                    width: "max-content",
                    maxWidth: "480px",
                    maxHeight: "260px",
                    overflowY: "auto",
                    overflowX: "hidden",
                    backgroundColor: "#ffffff",
                    border: "1px solid #dcdfe6",
                    borderRadius: "6px",
                    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.15)",
                    marginTop: "2px"
                  }}
                >
                  {compSuggestions.map((item) => (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onMouseDown={() => pickCompositionSuggestion(item)}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f5f7fa")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "8px 12px",
                        borderBottom: "1px solid #f1f1f1",
                        backgroundColor: "#ffffff",
                        cursor: "pointer",
                        whiteSpace: "normal",
                        wordBreak: "break-word",
                        textAlign: "left"
                      }}
                    >
                      <div style={{ fontWeight: 500, color: "#1a1a1a" }}>
                        {item.composition}
                      </div>
                      <div style={{ fontSize: "12px", color: "#8a8a8a" }}>
                        {item.medicine_name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-md-4 d-flex">
              <button type="submit" className="btn btn-primary me-2">
                <IconSearch size={16} className="me-1" />
                Search
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={handleClear}
              >
                Clear
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table table-vcenter table-hover">
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th>Composition</th>
                <th>Manufacturer</th>
                <th>Dosage Form</th>
                <th>Alternatives</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              )}

              {!loading && medicines.length === 0 && !hasSearched && (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-4">
                    Search by medicine name or composition to view results
                  </td>
                </tr>
              )}

              {!loading && medicines.length === 0 && hasSearched && (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-4">
                    No medicines found
                  </td>
                </tr>
              )}

              {!loading &&
                medicines.map((med) => (
                  <tr key={med.id}>
                    <td>{med.medicine_name}</td>
                    <td>{med.composition}</td>
                    <td>{med.manufacturer}</td>
                    <td>{med.dosage_form}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openAlternatives(med)}
                      >
                        <IconReplace size={14} className="me-1" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {!loading && total > 0 && (
          <div className="card-footer d-flex align-items-center justify-content-between">
            <div className="text-secondary">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
            </div>
            <div className="btn-group">
              <button
                className="btn btn-outline-secondary"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                <IconChevronLeft size={16} />
              </button>
              <span className="btn btn-outline-secondary disabled">
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-outline-secondary"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                <IconChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ALTERNATIVES MODAL — view only */}
      {showAltModal && selectedMedicine && (
        <div className="modal modal-blur show d-block" tabIndex={-1}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <IconReplace size={18} className="me-2" />
                  Alternatives for {selectedMedicine.medicine_name}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAltModal(false)}
                />
              </div>

              <div className="modal-body">
                <p className="text-secondary mb-2">
                  Same composition:{" "}
                  <strong>{selectedMedicine.composition}</strong>
                </p>

                {altLoading && (
                  <div className="text-center text-muted py-3">Loading...</div>
                )}

                {!altLoading && altList.length === 0 && (
                  <div className="text-center text-muted py-3">
                    No alternatives found
                  </div>
                )}

                {!altLoading && altList.length > 0 && (
                  <table className="table table-sm table-vcenter">
                    <thead>
                      <tr>
                        <th>Medicine Name</th>
                        <th>Manufacturer</th>
                        <th>Dosage Form</th>
                      </tr>
                    </thead>
                    <tbody>
                      {altList.map((alt) => (
                        <tr key={alt.id}>
                          <td>{alt.medicine_name}</td>
                          <td>{alt.manufacturer}</td>
                          <td>{alt.dosage_form}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => setShowAltModal(false)}
                >
                  <IconX size={16} className="me-1" />
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}