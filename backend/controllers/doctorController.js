import Doctor from "../models/Doctor.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";
import bcrypt from "bcrypt";

//Helper Functions 
// this function will convert time to number of minutes from the start of the day, which will help in sorting the schedule slots
const parseTimeToMinutes = (t = "") => {
  const [time = "0:00", ampm = ""] = (t || "").split(" ");
  const [hh = 0, mm = 0] = time.split(":").map(Number);
  let h = hh % 12;
  if ((ampm || "").toUpperCase() === "PM") h += 12;
  return h * 60 + (mm || 0);
};


//this fucntion will remove duplicate slots and sort the schedule slots in ascending order for each date
function dedupeAndSortSchedule(schedule = {}) {
  const out = {};
  Object.entries(schedule).forEach(([date, slots]) => {
    if (!Array.isArray(slots)) return;
    const uniq = Array.from(new Set(slots));
    uniq.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));
    out[date] = uniq;
  });
  return out;
}

//this function will parse the schedule input from the client, which can be either a JSON string or an object, and then it will remove duplicate slots and sort the schedule slots in ascending order for each date
function parseScheduleInput(s) {
  if (!s) return {};
  if (typeof s === "string") {
    try {
      s = JSON.parse(s);
    } catch {
      return {};
    }
  }
  return dedupeAndSortSchedule(s || {});
}


//this function will normalize the doctor document before sending it to the client, it will convert the Mongoose Map to a plain object and also set default values for some fields if they are not present in the document
function normalizeDocForClient(raw = {}) {
  const doc = { ...raw };

  // convert Mongoose Map to plain object
  if (doc.schedule && typeof doc.schedule.forEach === "function") {
    const obj = {};
    doc.schedule.forEach((val, key) => {
      obj[key] = Array.isArray(val) ? val : [];
    });
    doc.schedule = obj;
  } else if (!doc.schedule || typeof doc.schedule !== "object") {
    doc.schedule = {};
  }

  doc.availability = doc.availability === undefined ? "Available" : doc.availability;
  doc.patients = doc.patients ?? "";
  doc.rating = doc.rating ?? 0;
  doc.fee = doc.fee ?? doc.fees ?? 0;

  return doc;
}

//to create a new doctor profile, it will upload the profile image to cloudinary and then save the doctor document in the database
export async function createDoctorProfile(req, res) {
    try{//
        const body = req.body || {};
        if(!body.email || !body.password || !body.name){
            return res.status(400).json({message: "Email, password and name are required"});
        }//check if doctor with the same email already exists
        const emailLC=(body.email || "").toLowerCase();
        if(await Doctor.findOne({email: emailLC})){
            return res.status(400).json({message: "Doctor with this email already exists"});
        }
        //upload profile image to cloudinary if it is present in the request
        let imageUrl = body.imageUrl || null;
        let imagePublicId = body.imagePublicId || null;
//if the request contains a file, it means the client is uploading a new image, so we need to upload it to cloudinary and get the new image URL and public ID, if the request does not contain a file but contains imageUrl and imagePublicId, it means the client is keeping the existing image, so we can use the existing image URL and public ID, if the request does not contain a file and does not contain imageUrl and imagePublicId, it means the client is removing the existing image, so we can set the image URL and public ID to null
        if (req.file?.path) {
            const result = await uploadToCloudinary(req.file.path, "doctor-profiles");
            imageUrl = result.secure_url;
            imagePublicId = result.public_id;
        }
//create a new doctor document and save it in the database
        const doctor = new Doctor({
            ...body,
            email: emailLC,
            imageUrl,
            imagePublicId
        });
//save the doctor document in the database and return the normalized doctor document to the client
        const savedDoctor = await doctor.save();
        return res.status(201).json(normalizeDocForClient(savedDoctor));
    } catch (error) {
        console.error("Error creating doctor profile:", error);
        return res.status(500).json({message: "Internal server error"});
        }
    }

//to get list of doctors
export async function getDoctors(req, res) {
  try {
    const doctors = await Doctor.find().select("-password");

    const normalized = doctors.map((doc) =>
      normalizeDocForClient(doc.toObject ? doc.toObject() : doc)
    );

    return res.status(200).json({
      success: true,
      count: normalized.length,
      data: normalized,
    });
  } catch (error) {
    console.error("Error fetching doctors:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

//to update doctor availability by id
export async function updateDoctorAvailability(req, res) {
  try {
    const { id } = req.params;
    const { availability } = req.body || {};

    if (!availability) {
      return res.status(400).json({
        success: false,
        message: "Availability is required",
      });
    }

    const doctor = await Doctor.findById(id).select("-password");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    doctor.availability = availability;
    const updatedDoctor = await doctor.save();

    return res.status(200).json({
      success: true,
      data: normalizeDocForClient(
        updatedDoctor.toObject ? updatedDoctor.toObject() : updatedDoctor
      ),
    });
  } catch (error) {
    console.error("Error updating doctor availability:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

//to update doctor schedule by id
export async function updateDoctorSchedule(req, res) {
  try {
    const { id } = req.params;
    const { schedule } = req.body || {};

    if (!schedule) {
      return res.status(400).json({
        success: false,
        message: "Schedule is required",
      });
    }

    const doctor = await Doctor.findById(id).select("-password");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    const parsedSchedule = parseScheduleInput(schedule);
    doctor.schedule = parsedSchedule;

    const updatedDoctor = await doctor.save();

    return res.status(200).json({
      success: true,
      data: normalizeDocForClient(
        updatedDoctor.toObject ? updatedDoctor.toObject() : updatedDoctor
      ),
    });
  } catch (error) {
    console.error("Error updating doctor schedule:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// Login doctor (email/password)
export async function loginDoctor(req, res) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const emailLC = (email || "").toLowerCase();

    const doctor = await Doctor.findOne({ email: emailLC }).select("+password");
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (doctor.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Doctor account is inactive",
      });
    }

    if (doctor.approvalStatus && doctor.approvalStatus !== "approved") {
      return res.status(403).json({
        success: false,
        message:
          doctor.approvalStatus === "rejected"
            ? "Doctor profile was rejected"
            : "Doctor profile is pending approval",
      });
    }

    const isMatch = await bcrypt.compare(password, doctor.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const plain = doctor.toObject ? doctor.toObject() : { ...doctor };
    delete plain.password;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: normalizeDocForClient(plain),
    });
  } catch (error) {
    console.error("Error logging in doctor:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}