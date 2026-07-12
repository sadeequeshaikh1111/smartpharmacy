import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  IconLock,
  IconMail,
  IconEye,
  IconEyeOff,
  IconBuildingStore,
} from "@tabler/icons-react";
import { useAuth } from "../contexts/AuthContext";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page page-center bg-light min-vh-100">
      <div className="container container-tight py-4">

        <div className="text-center mb-4">
          <div className="mb-3">
            <IconBuildingStore size={52} className="text-primary" />
          </div>
          <h1 className="mb-1">SmartPharmacy</h1>
          <div className="text-secondary">Pharmacy Management System</div>
        </div>

        <div className="card card-md shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-center mb-4">Sign in</h2>

            <form onSubmit={handleSubmit}>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="mb-3">
                <label className="form-label">Email / User ID</label>
                <div className="input-icon">
                  <span className="input-icon-addon">
                    <IconMail size={18} />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="owner@pharmacy.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Password</label>
                <div className="input-group">
                  <span className="input-group-text">
                    <IconLock size={18} />
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    className="form-control"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                  </button>
                </div>
              </div>

              <label className="form-check mb-4">
                <input type="checkbox" className="form-check-input" />
                <span className="form-check-label">Remember me</span>
              </label>

              <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                {loading ? "Signing in..." : "Login"}
              </button>

            </form>
          </div>
        </div>

        <div className="text-center mt-4 text-secondary small">
          SmartPharmacy v1.0.0
          <br />
          © 2026 SmartPharmacy
        </div>

      </div>
    </div>
  );
}