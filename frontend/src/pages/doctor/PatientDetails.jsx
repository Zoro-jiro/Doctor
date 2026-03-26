import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useDoctorAuth } from "../../context/DoctorAuthContext.jsx";
import { getDoctorAppointments, updateAppointmentStatus } from "../../services/doctorApi.js";
import { formatShortDate } from "../../utils/date.js";

const Field = ({ label, value }) => (
  <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
      {label}
    </div>
    <div className="mt-2 text-sm text-slate-100 break-words">{value || "—"}</div>
  </div>
);

const PatientDetails = () => {
  const { appointmentId } = useParams();
  const { doctor } = useDoctorAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const json = await getDoctorAppointments(doctor?._id);
        setAppointments(Array.isArray(json?.data) ? json.data : []);
      } catch (e) {
        setError(e.message || "Failed to load appointment");
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };
    if (doctor?._id) load();
  }, [doctor?._id]);

  const appt = useMemo(
    () => appointments.find((a) => a?._id === appointmentId) || null,
    [appointments, appointmentId]
  );

  const when = appt?.appointmentDate ? new Date(appt.appointmentDate) : null;

  const setStatus = async (status) => {
    if (!appt?._id) return;
    setBusy(true);
    setError("");
    try {
      await updateAppointmentStatus(appt._id, status);
      const json = await getDoctorAppointments(doctor?._id);
      setAppointments(Array.isArray(json?.data) ? json.data : []);
    } catch (e) {
      setError(e.message || "Failed to update status");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              to="/doctor/appointments"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-slate-700 text-slate-300 hover:bg-slate-800/80 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Link>
          </div>
          <h1 className="mt-3 text-xl font-semibold text-slate-50 truncate">
            Patient details
          </h1>
          <p className="text-sm text-slate-400">
            View patient identity, symptoms submitted during booking, and appointment details.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-slate-400">Loading...</div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : !appt ? (
        <div className="text-sm text-slate-400">Appointment not found.</div>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Patient name" value={appt?.patient?.name} />
            <Field label="Patient email" value={appt?.patient?.email} />
            <Field label="Status" value={appt?.status} />
            <Field label="Appointment date" value={when ? formatShortDate(when) : "—"} />
            <Field label="Time slot" value={appt?.timeSlot} />
            <Field label="Payment status" value={appt?.paymentStatus || "pending"} />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-4">
            <div className="text-sm font-semibold text-slate-50">Symptoms</div>
            <div className="mt-2 text-sm text-slate-200 whitespace-pre-wrap">
              {appt?.symptoms || "—"}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || appt?.status === "confirmed"}
              onClick={() => setStatus("confirmed")}
              className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              Accept
            </button>
            <button
              type="button"
              disabled={busy || appt?.status === "cancelled"}
              onClick={() => setStatus("cancelled")}
              className="rounded-lg bg-rose-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-rose-300 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={busy || appt?.status === "completed"}
              onClick={() => setStatus("completed")}
              className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/70 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              Mark completed
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default PatientDetails;

