import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import RoleProtectedRoute from "./RoleProtectedRoute";

import Dashboard from "../pages/Dashboard";
import Inventory from "../pages/Inventory";
import Sales from "../pages/Sales";
import Purchases from "../pages/Purchases";
import Reports from "../pages/Reports";
import Users from "../pages/Users";
import MedicineMaster from "../pages/MedicineMaster";
import Login from "../pages/Login";
import Unauthorized from "../pages/Unauthorized";
import SupplierManagement from "../pages/SupplierManagement";
// ...

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>

            <Route path="/unauthorized" element={<Unauthorized />} />

            <Route element={<RoleProtectedRoute page="dashboard" />}>
              <Route path="/" element={<Dashboard />} />
            </Route>

            <Route element={<RoleProtectedRoute page="inventory" />}>
              <Route path="/inventory" element={<Inventory />} />
            </Route>

            <Route element={<RoleProtectedRoute page="sales" />}>
              <Route path="/sales" element={<Sales />} />
            </Route>

            <Route element={<RoleProtectedRoute page="purchases" />}>
              <Route path="/purchases" element={<Purchases />} />
            </Route>

            <Route element={<RoleProtectedRoute page="reports" />}>
              <Route path="/reports" element={<Reports />} />
            </Route>
            <Route element={<RoleProtectedRoute page="suppliers" />}>
  <Route path="/suppliers" element={<SupplierManagement />} />
</Route>

            <Route element={<RoleProtectedRoute page="users" />}>
              <Route path="/users" element={<Users />} />
            </Route>

            {/* No RoleProtectedRoute wrapper needed here — ProtectedRoute above
                already guarantees login. medicineMaster is open to every role. */}
            <Route path="/medicine-master" element={<MedicineMaster />} />

          </Route>
        </Route>

      </Routes>
    </BrowserRouter>
  );
}