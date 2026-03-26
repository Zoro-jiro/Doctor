import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDoctorAuth } from "../../context/DoctorAuthContext.jsx";

const DoctorRoute = () => {
  const { isDoctor, loading } = useDoctorAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="animate-spin h-8 w-8 rounded-full border-4 border-slate-700 border-t-emerald-400" />
      </div>
    );
  }

  if (!isDoctor) {
    return (
      <Navigate
        to="/doctor/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <Outlet />;
};

export default DoctorRoute;

