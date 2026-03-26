import React from "react";
import { Outlet } from "react-router-dom";
import DoctorSidebar from "./DoctorSidebar.jsx";
import DoctorTopbar from "./DoctorTopbar.jsx";

const DoctorLayout = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <DoctorSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <DoctorTopbar />
        <main className="flex-1 overflow-y-auto px-6 py-4 lg:px-8 lg:py-6 bg-slate-900/60 border-l border-slate-800">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DoctorLayout;

