import { useState, useEffect } from "react";
import {
    getUsers,
    createUser
} from "../services/userService";
import {
    IconPlus,
    IconEdit,
    IconKey,
    IconUserOff
} from "@tabler/icons-react";

export default function Users() {

    const [search, setSearch] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);

    const [selectedUser, setSelectedUser] = useState(null);
    const [users, setUsers] = useState([]);
   
    const [addForm, setAddForm] = useState({
    user_name: "",
    email: "",
    mobile: "",
    password: "",
    user_role: "SALES",
    pharmacy_name: "",
    city: "",
    country: ""
});



    /*const users = [
        {
            id: 1,
            name: "Sadik",
            username: "admin",
            role: "ADMIN",
            status: "ACTIVE"
        },
        {
            id: 2,
            name: "John",
            username: "john",
            role: "CASHIER",
            status: "ACTIVE"
        }
    ];
*/
useEffect(() => {
    loadUsers();
}, []);

const loadUsers = async () => {
    try {

        const response = await getUsers();

        const formattedUsers =
            response.data.map(user => ({
                id: user.id,
                name: user.user_name,
                email: user.email,
                role: user.user_role,
                contact:user.mobile,
                pharmacy_name:user.pharmacy_name,
                city:user.city,

                status: user.is_active
                    ? "ACTIVE"
                    : "INACTIVE"
            }));

        setUsers(formattedUsers);

    } catch (error) {

        console.error(
            "Failed to load users",
            error
        );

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

    } catch (error) {

        console.error(error);

        alert("Failed to create user");

    }
};


    const filteredUsers = users.filter(
        (user) =>
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        user.role.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="container-xl">

            <div className="d-flex justify-content-between mb-3">

                <h2>User Management</h2>

                <button
                    className="btn btn-primary"
                    onClick={() => setShowAddModal(true)}
                >
                    <IconPlus size={18} />
                    {" "}Add User
                </button>

            </div>

            <div className="card">

                <div className="card-header">

                    <input
                        type="text"
                        className="form-control"
                        placeholder="Search Users..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                </div>

                <div className="table-responsive">

                    <table className="table table-vcenter">

                        <thead>

                            <tr>
                                <th>Id</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Mobile</th>
                                <th>Pharmacy_name</th>
                                <th>City</th>
                                <th>Actions</th>
                            </tr>

                        </thead>

                        <tbody>

                            {filteredUsers.map((user) => (

                                <tr key={user.id}>
                                    <td>{user.id}</td>

                                    <td>{user.name}</td>

                                    <td>{user.email}</td>

                                    <td>{user.role}</td>

                                    <td>{user.contact}</td>

                                    <td>{user.pharmacy_name}</td>
                                    <td>{user.city}</td>

                                    <td>

                                        <button
                                            className="btn btn-sm btn-warning me-2"
                                            onClick={() => {
                                                setSelectedUser(user);
                                                setShowEditModal(true);
                                            }}
                                        >
                                            <IconEdit size={16} />
                                        </button>

                                        <button
                                            className="btn btn-sm btn-info me-2"
                                            onClick={() => {
                                                setSelectedUser(user);
                                                setShowResetModal(true);
                                            }}
                                        >
                                            <IconKey size={16} />
                                        </button>

                                        {user.role !== "ADMIN" && (

                                            <button
                                                className="btn btn-sm btn-danger"
                                            >
                                                <IconUserOff size={16} />
                                            </button>

                                        )}

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            </div>

            {/* ADD USER MODAL */}

            {showAddModal && (

                <div className="modal modal-blur show d-block">

                    <div className="modal-dialog">

                        <div className="modal-content">

                            <div className="modal-header">

                                <h5>Add User</h5>

                            </div>

                            <div className="modal-body">

                                <input
                                    className="form-control mb-2"
                                    placeholder="User Name"
                                    value={addForm.user_name}
                                    onChange={(e) =>
                                        setAddForm({
                                            ...addForm,
                                            user_name: e.target.value
                                        })
                                    }
                                />

                                <input
    className="form-control mb-2"
    placeholder="Email"
    value={addForm.email}
    onChange={(e) =>
        setAddForm({
            ...addForm,
            email: e.target.value
        })
    }
/>


 

                             <input
    className="form-control mb-2"
    placeholder="Mobile"
    value={addForm.mobile}
    onChange={(e) =>
        setAddForm({
            ...addForm,
            mobile: e.target.value
        })
    }
/>
     <input
    type="password"
    className="form-control mb-2"
    placeholder="Password"
    value={addForm.password}
    onChange={(e) =>
        setAddForm({
            ...addForm,
            password: e.target.value
        })
    }
/>

<select
    className="form-select mb-2"
    value={addForm.user_role}
    onChange={(e) =>
        setAddForm({
            ...addForm,
            user_role: e.target.value
        })
    }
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
        setAddForm({
            ...addForm,
            pharmacy_name: e.target.value
        })
    }
/>
<input
    className="form-control mb-2"
    placeholder="City"
    value={addForm.city}
    onChange={(e) =>
        setAddForm({
            ...addForm,
            city: e.target.value
        })
    }
/>

            
                        <input
    className="form-control mb-2"
    placeholder="Country"
    value={addForm.country}
    onChange={(e) =>
        setAddForm({
            ...addForm,
            country: e.target.value
        })
    }
/>

                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
                                    onClick={() =>
                                        setShowAddModal(false)
                                    }
                                >
                                    Cancel
                                </button>

<button
    className="btn btn-primary"
    onClick={handleAddUser}
>
    Save
</button>t               </div>

                        </div>

                    </div>

                </div>

            )}

            {/* EDIT USER MODAL */}

            {showEditModal && selectedUser && (

                <div className="modal modal-blur show d-block">

                    <div className="modal-dialog">

                        <div className="modal-content">

                            <div className="modal-header">

                                <h5>Edit User</h5>

                            </div>

                            <div className="modal-body">

                                <input
                                    defaultValue={selectedUser.name}
                                    className="form-control mb-2"
                                />

                                <input
                                    defaultValue={selectedUser.username}
                                    className="form-control mb-2"
                                />

                                <select
                                    defaultValue={selectedUser.role}
                                    className="form-select"
                                >

                                    <option>ADMIN</option>
                                    <option>MANAGER</option>
                                    <option>PHARMACIST</option>
                                    <option>CASHIER</option>

                                </select>

                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
                                    onClick={() =>
                                        setShowEditModal(false)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    className="btn btn-primary"
                                >
                                    Update
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}

            {/* RESET PASSWORD MODAL */}

            {showResetModal && (

                <div className="modal modal-blur show d-block">

                    <div className="modal-dialog">

                        <div className="modal-content">

                            <div className="modal-header">

                                <h5>Reset Password</h5>

                            </div>

                            <div className="modal-body">

                                <input
                                    type="password"
                                    className="form-control mb-2"
                                    placeholder="New Password"
                                />

                                <input
                                    type="password"
                                    className="form-control"
                                    placeholder="Confirm Password"
                                />

                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
                                    onClick={() =>
                                        setShowResetModal(false)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    className="btn btn-primary"
                                >
                                    Reset
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}


            

        </div>
    );
}