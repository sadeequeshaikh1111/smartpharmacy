import { Link } from "react-router-dom";
import { IconLock } from "@tabler/icons-react";

export default function Unauthorized() {
  return (
    <div className="page page-center">
      <div className="container container-tight py-4 text-center">
        <IconLock size={48} className="text-danger mb-3" />
        <h2>Access Denied</h2>
        <p className="text-secondary">
          You don't have permission to view this page.
        </p>
        <Link to="/" className="btn btn-primary mt-2">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}