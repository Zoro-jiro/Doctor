import express from "express";
import {
  createDoctorProfile,
  getDoctors,
  loginDoctor,
  updateDoctorAvailability,
  updateDoctorSchedule,
} from "../controllers/doctorController.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { validateDoctorCreation } from "../validators/doctorValidators.js";

const router = express.Router();

// POST /api/v1/doctors/login
router.post("/doctors/login", loginDoctor);

// POST /api/v1/doctors
router.post("/doctors", validateRequest(validateDoctorCreation), createDoctorProfile);

// GET /api/v1/doctors
router.get("/doctors", getDoctors);

// PATCH /api/v1/doctors/:id/availability
router.patch("/doctors/:id/availability", updateDoctorAvailability);

// PATCH /api/v1/doctors/:id/schedule
router.patch("/doctors/:id/schedule", updateDoctorSchedule);

export default router;
