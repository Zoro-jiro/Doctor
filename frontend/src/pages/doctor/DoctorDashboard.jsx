import React, { useEffect, useMemo, useState } from "react";
import { CalendarCheck2, ClipboardList, Users } from "lucide-react";
import { useDoctorAuth } from "../../context/DoctorAuthContext.jsx";
import { getDoctorAppointments } from "../../services/doctorApi.js";
import { formatShortDate, isAfterDay, isSameDay } from "../../utils/date.js";

const StatCard = ({ label, value, icon: Icon, accent }) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-4 flex items-center justify-between">
    <div>
      <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-slate-50">
        {value ?? "—"}
      </p>
    </div>
    <div
      className={`h-10 w-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${accent}`}
    >
      <Icon className="w-5 h-5 text-slate-950" />
    </div>
  </div>
);

const AppointmentRow = ({ a }) => {
  const when = a?.appointmentDate ? new Date(a.appointmentDate) : null;
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-50 truncate">
          {a?.patient?.name || "—"}
        </div>
        <div className="text-xs text-slate-400 truncate">
          {when ? formatShortDate(when) : "—"} • {a?.timeSlot || "—"} •{" "}
          <span className="capitalize">{a?.status || "pending"}</span>
        </div>
      </div>
      <div className="text-xs text-slate-400">{a?.patient?.email || ""}</div>
    </div>
  );
};

const DoctorDashboard = () => {
  const { doctor } = useDoctorAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const json = await getDoctorAppointments(doctor?._id);
        setAppointments(Array.isArray(json?.data) ? json.data : []);
      } catch (e) {
        setError(e.message || "Failed to load appointments");
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };

    if (doctor?._id) load();
  }, [doctor?._id]);

  const computed = useMemo(() => {
    const now = new Date();
    const todays = [];
    const upcoming = [];
    const requests = [];
    const patientIds = new Set();

    for (const a of appointments) {
      if (a?.patient?._id) patientIds.add(a.patient._id);
      const d = a?.appointmentDate ? new Date(a.appointmentDate) : null;
      if (a?.status === "pending") requests.push(a);
      if (!d) continue;

      if (a?.status === "confirmed" && isSameDay(d, now)) {
        todays.push(a);
      } else if (a?.status === "confirmed" && isAfterDay(d, now)) {
        upcoming.push(a);
      }
    }

    const byDate = (x, y) =>
      new Date(x.appointmentDate).getTime() - new Date(y.appointmentDate).getTime();
    todays.sort(byDate);
    upcoming.sort(byDate);

    return {
      todays,
      upcoming,
      requestCount: requests.length,
      totalPatients: patientIds.size,
    };
  }, [appointments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl md:text-2xl font-semibold text-slate-50">
          Welcome, {doctor?.name ? doctor.name.split(" ")[0] : "Doctor"}
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Quick snapshot of today’s schedule, upcoming appointments, and patient volume.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Today's appointments"
          value={loading ? "…" : computed.todays.length}
          icon={CalendarCheck2}
          accent="from-emerald-400 to-sky-500"
        />
        <StatCard
          label="Upcoming appointments"
          value={loading ? "…" : computed.upcoming.length}
          icon={ClipboardList}
          accent="from-amber-400 to-orange-500"
        />
        <StatCard
          label="Total patients"
          value={loading ? "…" : computed.totalPatients}
          icon={Users}
          accent="from-fuchsia-500 to-sky-400"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-50">Today</div>
              <div className="text-xs text-slate-400">
                Confirmed appointments scheduled for today.
              </div>
            </div>
            <div className="text-xs text-slate-400">
              {loading ? "Loading…" : `${computed.todays.length} total`}
            </div>
          </div>
          {loading ? (
            <div className="px-4 py-6 text-sm text-slate-400">Loading...</div>
          ) : error ? (
            <div className="px-4 py-6 text-sm text-rose-200">{error}</div>
          ) : computed.todays.length === 0 ? (
            <div className="px-4 py-6 text-sm text-slate-400">
              No confirmed appointments for today.
            </div>
          ) : (
            computed.todays.slice(0, 6).map((a) => <AppointmentRow key={a._id} a={a} />)
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-50">Upcoming</div>
              <div className="text-xs text-slate-400">
                Next confirmed appointments (future dates).
              </div>
            </div>
            <div className="text-xs text-slate-400">
              {loading ? "Loading…" : `${computed.upcoming.length} total`}
            </div>
          </div>
          {loading ? (
            <div className="px-4 py-6 text-sm text-slate-400">Loading...</div>
          ) : error ? (
            <div className="px-4 py-6 text-sm text-rose-200">{error}</div>
          ) : computed.upcoming.length === 0 ? (
            <div className="px-4 py-6 text-sm text-slate-400">
              No upcoming confirmed appointments.
            </div>
          ) : (
            computed.upcoming
              .slice(0, 6)
              .map((a) => <AppointmentRow key={a._id} a={a} />)
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;

