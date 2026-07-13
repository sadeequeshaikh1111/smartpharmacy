import { useState, useEffect } from "react";
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  disableSupplier
} from "../services/supplierService";
import {
  IconPlus,
  IconEdit,
  IconTruckDelivery,
  IconSearch,
  IconTrash,
  IconCheck,
  IconX
} from "@tabler/icons-react";

export default function SupplierManagement() {
  const [search, setSearch] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  const emptyForm = {
    supplier_name: "",
    gst_no: "",
    dl_no: "",
    mobile: "",
    email: "",
    address: ""
  };

  const [addForm, setAddForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(null);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      const res = await getSuppliers();
      setSuppliers(res.data);
    } catch (err) {
      console.error("loadSuppliers:", err);
    }
  };

  const handleAddSupplier = async () => {
    if (!addForm.supplier_name.trim()) {
      alert("Supplier name is required");
      return;
    }
    try {
      await createSupplier(addForm);
      await loadSuppliers();
      setShowAddModal(false);
      setAddForm(emptyForm);
    } catch (err) {
      console.error(err);
      alert("Failed to create supplier");
    }
  };

  const openEdit = (supplier) => {
    setSelectedSupplier(supplier);
    setEditForm({
      supplier_name: supplier.supplier_name || "",
      gst_no: supplier.gst_no || "",
      dl_no: supplier.dl_no || "",
      mobile: supplier.mobile || "",
      email: supplier.email || "",
      address: supplier.address || ""
    });
    setShowEditModal(true);
  };

  const handleUpdateSupplier = async () => {
    if (!selectedSupplier || !editForm) return;
    try {
      await updateSupplier(selectedSupplier.id, editForm);
      await loadSuppliers();
      setShowEditModal(false);
      setSelectedSupplier(null);
      setEditForm(null);
    } catch (err) {
      console.error("update:", err);
      alert("Failed to update supplier");
    }
  };

  const handleDisableSupplier = async (supplier) => {
    const confirmed = window.confirm(
      `Deactivate supplier "${supplier.supplier_name}"?`
    );
    if (!confirmed) return;
    try {
      await disableSupplier(supplier.id);
      await loadSuppliers();
    } catch (err) {
      console.error("disable:", err);
      alert("Failed to deactivate supplier");
    }
  };

  const filteredSuppliers = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.supplier_name || "").toLowerCase().includes(q) ||
      (s.gst_no || "").toLowerCase().includes(q) ||
      (s.mobile || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="container-xl">
      <div className="d-flex justify-content-between mb-3 align-items-center">
        <h2 className="m-0 d-flex align-items-center">
          <IconTruckDelivery size={20} className="me-2" />
          Supplier Management
        </h2>

        <div className="d-flex align-items-center">
          <div className="input-group me-3">
            <span className="input-group-text bg-white border-end-0">
              <IconSearch size={16} />
            </span>
            <input
              type="search"
              className="form-control border-start-0"
              placeholder="Search suppliers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="btn btn-primary d-flex align-items-center"
            onClick={() => setShowAddModal(true)}
          >
            <IconPlus size={18} />
            <span className="ms-2">Add Supplier</span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table table-vcenter table-hover">
            <thead>
              <tr>
                <th>Id</th>
                <th>Supplier Name</th>
                <th>GST No</th>
                <th>DL No</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredSuppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.supplier_name}</td>
                  <td>{s.gst_no || "-"}</td>
                  <td>{s.dl_no || "-"}</td>
                  <td>{s.mobile || "-"}</td>
                  <td>{s.email || "-"}</td>
                  <td>
                    <div className="btn-group" role="group">
                      <button
                        className="btn btn-sm btn-outline-warning"
                        title="Edit"
                        onClick={() => openEdit(s)}
                      >
                        <IconEdit size={16} />
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        title="Deactivate"
                        onClick={() => handleDisableSupplier(s)}
                      >
                        <IconTrash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSuppliers.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No suppliers found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD SUPPLIER MODAL */}
      {showAddModal && (
        <div className="modal modal-blur show d-block" tabIndex={-1}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <IconPlus size={18} className="me-2" />
                  Add Supplier
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                />
              </div>

              <div className="modal-body">
                <input
                  className="form-control mb-2"
                  placeholder="Supplier Name"
                  value={addForm.supplier_name}
                  onChange={(e) =>
                    setAddForm({ ...addForm, supplier_name: e.target.value })
                  }
                />
                <input
                  className="form-control mb-2"
                  placeholder="GST No"
                  value={addForm.gst_no}
                  onChange={(e) => setAddForm({ ...addForm, gst_no: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Drug License No"
                  value={addForm.dl_no}
                  onChange={(e) => setAddForm({ ...addForm, dl_no: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Mobile"
                  value={addForm.mobile}
                  onChange={(e) => setAddForm({ ...addForm, mobile: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Email"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                />
                <textarea
                  className="form-control mb-2"
                  placeholder="Address"
                  value={addForm.address}
                  onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
                />
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  <IconX size={16} className="me-1" /> Cancel
                </button>
                <button className="btn btn-primary" onClick={handleAddSupplier}>
                  <IconCheck size={16} className="me-1" /> Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT SUPPLIER MODAL */}
      {showEditModal && selectedSupplier && editForm && (
        <div className="modal modal-blur show d-block" tabIndex={-1}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <IconEdit size={18} className="me-2" />
                  Edit Supplier
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditModal(false)}
                />
              </div>

              <div className="modal-body">
                <input
                  className="form-control mb-2"
                  value={editForm.supplier_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, supplier_name: e.target.value })
                  }
                />
                <input
                  className="form-control mb-2"
                  placeholder="GST No"
                  value={editForm.gst_no}
                  onChange={(e) => setEditForm({ ...editForm, gst_no: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Drug License No"
                  value={editForm.dl_no}
                  onChange={(e) => setEditForm({ ...editForm, dl_no: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Mobile"
                  value={editForm.mobile}
                  onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
                <textarea
                  className="form-control mb-2"
                  placeholder="Address"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedSupplier(null);
                    setEditForm(null);
                  }}
                >
                  <IconX size={16} className="me-1" /> Cancel
                </button>
                <button className="btn btn-primary" onClick={handleUpdateSupplier}>
                  <IconCheck size={16} className="me-1" /> Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}