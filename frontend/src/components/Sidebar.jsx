import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { canAccess } from "../utils/permissions";

export default function Sidebar({ collapsed }) {
  const { user } = useAuth();

  // Ensure role is always a string
  const role = user?.user_role ?? "";

  const links = [
    { to: "/", label: "Dashboard", short: "D", page: "dashboard" },
    { to: "/inventory", label: "Inventory", short: "I", page: "inventory" },
    { to: "/sales", label: "Sales", short: "S", page: "sales" },
    {
      to: "/medicine-master",
      label: "Medicine Master",
      short: "M",
      page: "medicineMaster",
    },
    { to: "/purchases", label: "Purchases", short: "P", page: "purchases" },
    { to: "/reports", label: "Reports", short: "R", page: "reports" },
    { to: "/suppliers", label: "Suppliers", short: "Sp", page: "suppliers" },

    { to: "/users", label: "Users", short: "U", page: "users" },
  ];

  console.log("User:", user);
  console.log("Role:", role);

  return (
    <div
      style={{
        width: collapsed ? "70px" : "220px",
        transition: "0.3s",
        background: "#f4f4f4",
        height: "100vh",
        padding: "20px",
      }}
    >
      {!collapsed && (
        <>
          <h2>SmartPharmacy 22</h2>
          <div
            style={{
              fontSize: "12px",
              color: "#888",
              marginBottom: "10px",
              textTransform: "uppercase",
            }}
          >
            Role: {role || "N/A"}
          </div>
        </>
      )}

      <ul style={{ listStyle: "none", padding: 0 }}>
        {links.map((link) => {
          const allowed = canAccess(link.page, role);

          console.log(
            `${link.page} -> ${allowed} (role=${role})`
          );

          if (!allowed) return null;

          return (
            <li key={link.to}>
              <Link to={link.to}>
                {collapsed ? link.short : link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}