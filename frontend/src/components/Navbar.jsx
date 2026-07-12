import "@tabler/core/dist/css/tabler.min.css";
import "@tabler/core/dist/js/tabler.min.js";
import { useNavigate } from "react-router-dom";
import {
  IconMenu2,
  IconBell,
  IconUser,
  IconLock,
  IconBuildingStore,
  IconLogout,
  IconChevronDown,
} from "@tabler/icons-react";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar({ collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user?.user_name
    ? user.user_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "U";

  return (
    <header className="navbar navbar-expand-md d-print-none border-bottom">
      <div className="container-fluid">
        <button
          className="btn btn-icon btn-outline-secondary me-3"
          onClick={() => setCollapsed(!collapsed)}
        >
          <IconMenu2 size={20} />
        </button>

        <span className="navbar-brand mb-0 h2">SmartPharmacy</span>

        <div className="navbar-nav flex-row order-md-last ms-auto">
          <div className="nav-item me-3">
            <a href="#" className="nav-link px-0">
              <IconBell size={22} />
            </a>
          </div>

          <div className="nav-item dropdown">
            <a
              href="#"
              className="nav-link d-flex lh-1 text-reset p-0"
              data-bs-toggle="dropdown"
              role="button"
              aria-expanded="false"
              onClick={(e) => e.preventDefault()}
            >
              <span className="avatar avatar-sm">{initials}</span>

              <div className="d-none d-xl-block ps-2">
                <div>{user?.user_name || "User"}</div>
                <div className="mt-1 small text-secondary">
                  {user?.user_role || ""}
                </div>
              </div>

              <IconChevronDown size={18} className="ms-2 mt-2" />
            </a>

            <div className="dropdown-menu dropdown-menu-end dropdown-menu-arrow">
              <a
                className="dropdown-item"
                href="#"
                onClick={(e) => e.preventDefault()}
              >
                <IconUser size={16} className="me-2" />
                My Profile
              </a>

              <a
                className="dropdown-item"
                href="#"
                onClick={(e) => e.preventDefault()}
              >
                <IconLock size={16} className="me-2" />
                Change Password
              </a>

              <a
                className="dropdown-item"
                href="#"
                onClick={(e) => e.preventDefault()}
              >
                <IconBuildingStore size={16} className="me-2" />
                Pharmacy Settings
              </a>

              <div className="dropdown-divider"></div>

              <a
                className="dropdown-item text-danger"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  handleLogout();
                }}
              >
                <IconLogout size={16} className="me-2" />
                Logout
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}