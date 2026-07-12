import { useState, useEffect } from "react";
import {
  getUsers,
  createUser,
  updateUser,
  resetPassword,
  disableUser
} from "../services/userService";
import {
  IconPlus,
  IconEdit,
  IconKey,
  IconUserOff,
  IconSearch,
  IconUser,
  IconPhone,
  IconMapPin,
  IconBuildingStore,
  IconTrash,
  IconCheck,
  IconX
} from "@tabler/icons-react";

export default function Users() {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);

  const [addForm, setAddForm] = useState({
    user_name: "",
    email: "",
    mobile: "",
    password: "",
    user_role: "SALES",
    pharmacy_name: "",
    city: "",
    country: "",
    pharmacy_id: ""
  });

  const [editForm, setEditForm] = useState(null);

  const [resetForm, setResetForm] = useState({
    newPassword: "",
    confirmPassword: ""
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await getUsers();
      const formatted = res.data.map((u) => ({
        id: u.id,
        name: u.user_name,
        email: u.email,
        role: u.user_role,
        contact: u.mobile,
        pharmacy_name: u.pharmacy_name,
        city: u.city,
        is_active: u.is_active
      }));
      setUsers(formatted);
    } catch (err) {
      console.error("loadUsers:", err);
    }
  };

  const handleAddUser = async () => {
    try {
      await createUser(addForm);
      await loadUsers();
      setShowAddModal(false);
      setAddForm({
        user_name: "",
        email: "",
        mobile: "",
        password: "",
        user_role: "SALES",
        pharmacy_name: "",
        city: "",
        country: ""
      });
    } catch (err) {
      console.error(err);
      alert("Failed to create user");
    }
  };

  const openEdit = (user) => {
    setSelectedUser(user);
    setEditForm({
      name: user.name || "",
      email: user.email || "",
      role: user.role || "SALES",
      contact: user.contact || "",
      pharmacy_name: user.pharmacy_name || "",
      city: user.city || "",
      country: user.country || ""

    });
    setShowEditModal(true);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser || !editForm) return;
    try {
      const payload = {
        user_name: editForm.name,
        email: editForm.email,
        mobile: editForm.contact,
        user_role: editForm.role,
        pharmacy_name: editForm.pharmacy_name,
        city: editForm.city,
        country: editForm.country
      };
      await updateUser(selectedUser.id, payload);
      await loadUsers();
      setShowEditModal(false);
      setSelectedUser(null);
      setEditForm(null);
    } catch (err) {
      console.error("update:", err);
      alert("Failed to update user");
    }
  };

  const openReset = (user) => {
    setSelectedUser(user);
    setResetForm({ newPassword: "", confirmPassword: "" });
    setShowResetModal(true);
  };

  const handleResetPassword = async () => {
    if (resetForm.newPassword.length === 0) {
      alert("Enter a new password");
      return;
    }
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    try {
      await resetPassword(selectedUser.id, { new_password: resetForm.newPassword });
      setShowResetModal(false);
      setSelectedUser(null);
      setResetForm({ newPassword: "", confirmPassword: "" });
      alert("Password reset successful");
    } catch (err) {
      console.error("reset:", err);
      alert("Failed to reset password");
    }
  };

const handleDisableUser = async (user) => {
  const confirmed = window.confirm(
    `Are you sure you want to deactivate ${user.name}?`
  );

  if (!confirmed) return;

  try {
    await disableUser(user.id);

    await loadUsers();

    alert("User deactivated successfully");
  } catch (err) {
    console.error("disable:", err);
    alert("Failed to deactivate user");
  }
};

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.role || "").toLowerCase().includes(q) ||
      (u.pharmacy_name || "").toLowerCase().includes(q) ||
      (u.city || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="container-xl">
      <div className="d-flex justify-content-between mb-3 align-items-center">
        <h2 className="m-0 d-flex align-items-center">
          <IconUser size={20} className="me-2" />
          User Management
        </h2>

        <div className="d-flex align-items-center">
          <div className="input-group me-3">
            <span className="input-group-text bg-white border-end-0">
              <IconSearch size={16} />
            </span>
            <input
              type="search"
              className="form-control border-start-0"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="btn btn-primary d-flex align-items-center"
            onClick={() => setShowAddModal(true)}
          >
            <IconPlus size={18} />
            <span className="ms-2">Add User</span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table table-vcenter table-hover">
            <thead>
              <tr>
                <th>Id</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>
                  <IconPhone size={14} className="me-1" /> Mobile
                </th>
                <th>
                  <IconBuildingStore size={14} className="me-1" /> Pharmacy
                </th>
                <th>
                  <IconMapPin size={14} className="me-1" /> City
                </th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.contact}</td>
                  <td>{u.pharmacy_name}</td>
                  <td>{u.city}</td>
                  <td>
                    <div className="btn-group" role="group">
                      <button
                        className="btn btn-sm btn-outline-warning"
                        title="Edit"
                        onClick={() => openEdit(u)}
                      >
                        <IconEdit size={16} />
                      </button>

                      <button
                        className="btn btn-sm btn-outline-info"
                        title="Reset Password"
                        onClick={() => openReset(u)}
                      >
                        <IconKey size={16} />
                      </button>

                      <button
                        className="btn btn-sm btn-outline-danger"
                        title={u.is_active ? "Deactivate" : "Activate"}
                        onClick={() =>
                          handleDisableUser(u)
                        }
                      >
                        <IconUserOff size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD USER MODAL */}
      {showAddModal && (
        <div className="modal modal-blur show d-block" tabIndex={-1}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <IconPlus size={18} className="me-2" />
                  Add User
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
                  placeholder="User Name"
                  value={addForm.user_name}
                  onChange={(e) =>
                    setAddForm({ ...addForm, user_name: e.target.value })
                  }
                />
                <input
                  className="form-control mb-2"
                  placeholder="Email"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Mobile"
                  value={addForm.mobile}
                  onChange={(e) => setAddForm({ ...addForm, mobile: e.target.value })}
                />
                <input
                  type="password"
                  className="form-control mb-2"
                  placeholder="Password"
                  value={addForm.password}
                  onChange={(e) =>
                    setAddForm({ ...addForm, password: e.target.value })
                  }
                />
                <select
                  className="form-select mb-2"
                  value={addForm.user_role}
                  onChange={(e) => setAddForm({ ...addForm, user_role: e.target.value })}
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="SALES">SALES</option>
                </select>
                <input
                  className="form-control mb-2"
                  placeholder="Pharmacy Name"
                  value={addForm.pharmacy_name}
                  onChange={(e) =>
                    setAddForm({ ...addForm, pharmacy_name: e.target.value })
                  }
                />
                <input
                  className="form-control mb-2"
                  placeholder="Pharmacy Id"
                  value={addForm.pharmacy_id}
                  onChange={(e) =>
                    setAddForm({ ...addForm, pharmacy_id: e.target.value })
                  }
                />
                <input
                  className="form-control mb-2"
                  placeholder="City"
                  value={addForm.city}
                  onChange={(e) => setAddForm({ ...addForm, city: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Country"
                  value={addForm.country}
                  onChange={(e) =>
                    setAddForm({ ...addForm, country: e.target.value })
                  }
                />
              </div>

              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setShowAddModal(false)}>
                  <IconX size={16} className="me-1" /> Cancel
                </button>
                <button className="btn btn-primary" onClick={handleAddUser}>
                  <IconCheck size={16} className="me-1" /> Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {showEditModal && selectedUser && editForm && (
        <div className="modal modal-blur show d-block" tabIndex={-1}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <IconEdit size={18} className="me-2" />
                  Edit User
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)} />
              </div>

              <div className="modal-body">
                <input
                  className="form-control mb-2"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
                <select
                  className="form-select mb-2"
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="PHARMACIST">PHARMACIST</option>
                  <option value="CASHIER">CASHIER</option>
                  <option value="SALES">SALES</option>
                </select>
                <input
                  className="form-control mb-2"
                  placeholder="Mobile"
                  value={editForm.contact}
                  onChange={(e) => setEditForm({ ...editForm, contact: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Pharmacy Name"
                  value={editForm.pharmacy_name}
                  onChange={(e) => setEditForm({ ...editForm, pharmacy_name: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="City"
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  placeholder="Country"
                  value={editForm.country}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                />
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedUser(null);
                    setEditForm(null);
                  }}
                >
                  <IconX size={16} className="me-1" /> Cancel
                </button>
                <button className="btn btn-primary" onClick={handleUpdateUser}>
                  <IconCheck size={16} className="me-1" /> Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {showResetModal && selectedUser && (
        <div className="modal modal-blur show d-block" tabIndex={-1}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <IconKey size={18} className="me-2" /> Reset Password
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowResetModal(false)} />
              </div>

              <div className="modal-body">
                <input
                  type="password"
                  className="form-control mb-2"
                  placeholder="New Password"
                  value={resetForm.newPassword}
                  onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
                />
                <input
                  type="password"
                  className="form-control"
                  placeholder="Confirm Password"
                  value={resetForm.confirmPassword}
                  onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
                />
              </div>

              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setShowResetModal(false)}>
                  <IconX size={16} className="me-1" /> Cancel
                </button>
                <button className="btn btn-primary" onClick={handleResetPassword}>
                  <IconCheck size={16} className="me-1" /> Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}