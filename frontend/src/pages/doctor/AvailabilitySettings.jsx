import React, { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { useDoctorAuth } from "../../context/DoctorAuthContext.jsx";
import { updateDoctorAvailability, updateDoctorSchedule } from "../../services/doctorApi.js";

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const AvailabilitySettings = () => {
  const { doctor, setDoctor } = useDoctorAuth();

  const [availability, setAvailability] = useState(doctor?.availability || "Available");
  const [schedule, setSchedule] = useState(doctor?.schedule || {});
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [slot, setSlot] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setAvailability(doctor?.availability || "Available");
    setSchedule(doctor?.schedule || {});
  }, [doctor?._id]);

  const slotsForDate = useMemo(() => {
    const arr = schedule?.[selectedDate];
    return Array.isArray(arr) ? arr : [];
  }, [schedule, selectedDate]);

  const addSlot = () => {
    setSuccess("");
    setError("");
    const normalized = slot.trim();
    if (!normalized) return;

    setSchedule((prev) => {
      const next = { ...(prev || {}) };
      const existing = Array.isArray(next[selectedDate]) ? next[selectedDate] : [];
      const merged = Array.from(new Set([...existing, normalized]));
      next[selectedDate] = merged;
      return next;
    });
    setSlot("");
  };

  const removeSlot = (s) => {
    setSuccess("");
    setError("");
    setSchedule((prev) => {
      const next = { ...(prev || {}) };
      const existing = Array.isArray(next[selectedDate]) ? next[selectedDate] : [];
      next[selectedDate] = existing.filter((x) => x !== s);
      if (next[selectedDate].length === 0) delete next[selectedDate];
      return next;
    });
  };

  const saveAll = async () => {
    if (!doctor?._id) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const [availRes, schedRes] = await Promise.all([
        updateDoctorAvailability(doctor._id, availability),
        updateDoctorSchedule(doctor._id, schedule),
      ]);

      const updated = schedRes?.data || availRes?.data || null;
      if (updated?._id) {
        setDoctor(updated);
        window.localStorage.setItem(
          "medflow_doctor_auth",
          JSON.stringify({ doctor: updated })
        );
      }
      setSuccess("Saved successfully.");
    } catch (e) {
      setError(e.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-50">Availability Settings</h1>
        <p className="text-sm text-slate-400">
          Manage your availability and add time slots for specific dates.
        </p>
      </div>

      {(error || success) && (
        <div
          className={[
            "rounded-xl border px-4 py-3 text-sm",
            error
              ? "border-rose-500/40 bg-rose-950/40 text-rose-200"
              : "border-emerald-500/30 bg-emerald-950/30 text-emerald-200",
          ].join(" ")}
        >
          {error || success}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="text-sm font-semibold text-slate-50">Availability</div>
          <div className="flex items-center gap-3">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
            >
              <option value="Available">Available</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
          <div className="text-xs text-slate-400">
            Set to <span className="text-slate-200">Unavailable</span> when you are not accepting new bookings.
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="text-sm font-semibold text-slate-50">Working schedule</div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
            />
            <div className="flex gap-2">
              <input
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                placeholder='e.g. "10:00 AM"'
              />
              <button
                type="button"
                onClick={addSlot}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/30 overflow-hidden">
            {slotsForDate.length === 0 ? (
              <div className="px-3 py-3 text-sm text-slate-400">
                No slots for this date.
              </div>
            ) : (
              <ul className="divide-y divide-slate-800">
                {slotsForDate.map((s) => (
                  <li key={s} className="flex items-center justify-between px-3 py-2">
                    <span className="text-sm text-slate-200">{s}</span>
                    <button
                      type="button"
                      onClick={() => removeSlot(s)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/60 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800/70 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="text-xs text-slate-400">
            Slots are saved per-date using \(YYYY-MM-DD\) keys.
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={saveAll}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-400 to-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:from-emerald-300 hover:to-sky-400 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </div>
  );
};

export default AvailabilitySettings;

