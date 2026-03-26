import { jsonFetch } from "./apiClient.js";

export function doctorLogin(email, password) {
  return jsonFetch("/doctors/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function getDoctorAppointments(doctorId) {
  return jsonFetch(`/appointments/doctor/${doctorId}`);
}

export function updateAppointmentStatus(appointmentId, status) {
  return jsonFetch(`/appointments/${appointmentId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function updateDoctorAvailability(doctorId, availability) {
  return jsonFetch(`/doctors/${doctorId}/availability`, {
    method: "PATCH",
    body: JSON.stringify({ availability }),
  });
}

export function updateDoctorSchedule(doctorId, schedule) {
  return jsonFetch(`/doctors/${doctorId}/schedule`, {
    method: "PATCH",
    body: JSON.stringify({ schedule }),
  });
}

