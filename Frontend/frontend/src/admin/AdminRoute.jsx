
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { api } from "../api.js";

export default function AdminRoute() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    api("/admin/me/", { auth: true })
      .then(() => {
        if (active) setStatus("allowed");
      })
      .catch((err) => {
        if (!active) return;
        setStatus(err.status === 401 ? "login" : "denied");
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return <div>Verifying administrator access...</div>;
  }

  if (status === "login") return <Navigate to="/login" replace />;
  if (status === "denied") return <Navigate to="/posts" replace />;

  return <Outlet />;
}
