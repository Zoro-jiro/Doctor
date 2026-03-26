import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { useDoctorAuth } from "../../context/DoctorAuthContext.jsx";
import {
  getDoctorAppointments,
  updateAppointmentStatus,
} from "../../services/doctorApi.js";
import { formatShortDate, isAfterDay, isSameDay } from "../../utils/date.js";

const StatusPill = ({ status }) => {
  const s = status || "pending";
  const cls =
    s === "confirmed"
      ? "bg-emerald-500/15 text-emerald-200 border-emerald-500/30"
      : s === "completed"
        ? "bg-sky-500/15 text-sky-200 border-sky-500/30"
        : s === "cancelled"
          ? "bg-rose-500/15 text-rose-200 border-rose-500/30"
          : "bg-amber-500/15 text-amber-200 border-amber-500/30";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] capitalize ${cls}`}>
      {s}
    </span>
  );
};

const Row = ({ a, onAccept, onReject, onSetStatus }) => {
  const when = a?.appointmentDate ? new Date(a.appointmentDate) : null;
  const canRespond = a?.status === "pending";
  const canComplete = a?.status === "confirmed";

  return (
    <tr className="text-slate-200">
      <td className="px-4 py-3 text-slate-300">
        <div className="font-medium text-slate-50">
          {when ? formatShortDate(when) : "—"}
        </div>
        <div className="text-xs text-slate-400">{a?.timeSlot || "—"}</div>
      </td>
      <td className="px-4 py-3">
        <div className="font-medium text-slate-50">{a?.patient?.name || "—"}</div>
        <div className="text-xs text-slate-400">{a?.patient?.email || "—"}</div>
      </td>
      <td className="px-4 py-3">
        <StatusPill status={a?.status} />
      </td>
      <td className="px-4 py-3">
        <div className="text-xs text-slate-300 line-clamp-2">
          {a?.symptoms || "—"}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 justify-end">
          <Link
            to={`/doctor/patients/${a?._id}`}
            className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/70 transition-colors"
          >
            View
          </Link>

          {canRespond && (
            <>
              <button
                type="button"
                onClick={() => onAccept(a)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => onReject(a)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-rose-300 transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                Reject
              </button>
            </>
          )}

          {canComplete && (
            <button
              type="button"
              onClick={() => onSetStatus(a, "completed")}
              className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/70 transition-colors"
            >
              Mark completed
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};

const MyAppointments = () => {
  const { doctor } = useDoctorAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [filter, setFilter] = useState("requests"); // requests | today | upcoming | history

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const json = await getDoctorAppointments(doctor?._id);
      setRows(Array.isArray(json?.data) ? json.data : []);
    } catch (e) {
      setError(e.message || "Failed to load appointments");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (doctor?._id) load();
  }, [doctor?._id]);

  const filtered = useMemo(() => {
    const now = new Date();
    const all = Array.isArray(rows) ? rows : [];
    const sorted = [...all].sort(
      (a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime()
    );

    if (filter === "requests") return sorted.filter((a) => a?.status === "pending");
    if (filter === "today")
      return sorted.filter(
        (a) => a?.status === "confirmed" && a?.appointmentDate && isSameDay(new Date(a.appointmentDate), now)
      );
    if (filter === "upcoming")
      return sorted.filter(
        (a) => a?.status === "confirmed" && a?.appointmentDate && isAfterDay(new Date(a.appointmentDate), now)
      );
    return sorted.filter((a) => a?.status === "completed" || a?.status === "cancelled");
  }, [rows, filter]);

  const mutateStatus = async (appt, status) => {
    if (!appt?._id) return;
    setBusyId(appt._id);
    setError("");
    try {
      await updateAppointmentStatus(appt._id, status);
      await load();
    } catch (e) {
      setError(e.message || "Failed to update appointment");
    } finally {
      setBusyId("");
    }
  };

  const onAccept = (a) => mutateStatus(a, "confirmed");
  const onReject = (a) => mutateStatus(a, "cancelled");
  const onSetStatus = (a, status) => mutateStatus(a, status);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">My Appointments</h1>
          <p className="text-sm text-slate-400">
            Review appointment requests, manage statuses, and open patient details.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800/70 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "requests", label: "Requests" },
          { id: "today", label: "Today" },
          { id: "upcoming", label: "Upcoming" },
          { id: "history", label: "History" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={[
              "rounded-full px-3 py-1.5 text-xs border transition-colors",
              filter === t.id
                ? "bg-slate-100 text-slate-950 border-slate-100"
                : "bg-slate-950/30 text-slate-200 border-slate-800 hover:bg-slate-800/60",
            ].join(" ")}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-950/40 text-slate-300">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Patient</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Symptoms</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td className="px-4 py-6 text-slate-400" colSpan={5}>
                    Loading...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-slate-400" colSpan={5}>
                    No appointments found.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <Row
                    key={a._id}
                    a={a}
                    onAccept={onAccept}
                    onReject={onReject}
                    onSetStatus={onSetStatus}
                    disabled={busyId === a._id}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {busyId && (
        <div className="text-xs text-slate-400">
          Updating appointment… please wait.
        </div>
      )}
    </div>
  );
};

export default MyAppointments;

