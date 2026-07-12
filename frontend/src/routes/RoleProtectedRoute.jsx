import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { canAccess } from "../utils/permissions";

/**
 * Wrap this INSIDE <ProtectedRoute> (so login is already guaranteed).
 * Usage in AppRoutes.jsx:
 *
 *   <Route element={<ProtectedRoute />}>
 *     <Route element={<MainLayout />}>
 *       <Route element={<RoleProtectedRoute page="reports" />}>
 *         <Route path="/reports" element={<Reports />} />
 *       </Route>
 *     </Route>
 *   </Route>
 */
export default function RoleProtectedRoute({ page }) {
  const { user } = useAuth();
  const role = user?.user_role;

  if (!canAccess(page, role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}