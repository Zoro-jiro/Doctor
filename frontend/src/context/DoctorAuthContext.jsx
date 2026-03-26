import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { doctorLogin } from "../services/doctorApi.js";

const DoctorAuthContext = createContext(null);

const STORAGE_KEY = "medflow_doctor_auth";

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function DoctorAuthProvider({ children }) {
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? safeParse(stored) : null;
    if (parsed?.doctor?._id) {
      setDoctor(parsed.doctor);
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const json = await doctorLogin(email, password);
      const doc = json?.data || null;
      if (!doc?._id) {
        return { success: false, message: "Invalid login response" };
      }

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ doctor: doc }));
      setDoctor(doc);
      return { success: true, doctor: doc };
    } catch (e) {
      return {
        success: false,
        message: e?.message || "Invalid doctor credentials",
      };
    }
  };

  const logout = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setDoctor(null);
  };

  const value = useMemo(
    () => ({
      doctor,
      isDoctor: Boolean(doctor?._id),
      loading,
      login,
      logout,
      setDoctor,
    }),
    [doctor, loading]
  );

  return (
    <DoctorAuthContext.Provider value={value}>
      {children}
    </DoctorAuthContext.Provider>
  );
}

export function useDoctorAuth() {
  const ctx = useContext(DoctorAuthContext);
  if (!ctx) {
    throw new Error("useDoctorAuth must be used within DoctorAuthProvider");
  }
  return ctx;
}

