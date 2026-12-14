import express from "express";
import cors from "cors";
import { pool } from "./db.js";

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));

app.get("/", (req, res) => {
  res.json({
    message: "BaCReMS API is running!",
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT NOW()");
    res.json({
      status: "success",
      message: "Database connected successfully!",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: "Database connection failed.",
    });
  }
});

const STATUSES = ["Pending", "Approved"];

// Today's date in the Philippines (YYYY-MM-DD), so "future date" checks are correct at any hour
const todayPH = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

// SR6: the ID must be a positive whole number before it reaches SQL
function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// SR3 / FR7: server-side validation, used by POST and PUT
function validateRequest(body) {
  const errors = [];
  const {
    resident_id,
    certificate_type_id,
    staff_id,
    request_date,
    purpose_of_request,
    request_status,
  } = body;

  if (!parseId(resident_id)) errors.push("Resident is required");
  if (!certificate_type_id || String(certificate_type_id).length > 10)
    errors.push("Certificate type is required");
  if (!staff_id || String(staff_id).length > 10)
    errors.push("Staff is required");

  const dateOk =
    /^\d{4}-\d{2}-\d{2}$/.test(request_date || "") &&
    !Number.isNaN(new Date(request_date).getTime());
  if (!dateOk) errors.push("Request date must be a valid date");
  else if (request_date > todayPH())
    errors.push("Request date cannot be in the future");

  const purpose = (purpose_of_request || "").trim();
  if (purpose.length < 3) errors.push("Purpose must be at least 3 characters");
  if (purpose.length > 150)
    errors.push("Purpose must be 150 characters or less");

  if (!STATUSES.includes(request_status))
    errors.push("Status must be Pending or Approved");
  return errors;
}

// One reusable SELECT with JOINs: names instead of IDs (FR1).
// to_char() keeps the date as plain text and avoids timezone shifting.
const SELECT_REQUESTS = `
  SELECT r.request_id, r.resident_id, r.certificate_type_id, r.staff_id,
         to_char(r.request_date, 'YYYY-MM-DD') AS request_date,
         r.purpose_of_request, r.request_status,
         res.resident_name, ct.certificate_name, bs.staff_name
  FROM certificate_request r
  JOIN resident res        ON res.resident_id = r.resident_id
  JOIN certificate_type ct ON ct.certificate_type_id = r.certificate_type_id
  JOIN barangay_staff bs   ON bs.staff_id = r.staff_id`;

async function findRequest(id) {
  const { rows } = await pool.query(
    `${SELECT_REQUESTS} WHERE r.request_id = $1`,
    [id]
  );
  return rows[0];
}

// SR5: details go to the server log, the user gets a short generic message
function handleError(err, res, fallbackMessage) {
  console.error(err);
  if (err.code === "23503")
    // foreign key violation
    return res.status(400).json({
      error: "Please fix the highlighted fields",
      errors: ["Selected resident, certificate type, or staff does not exist"],
    });
  res.status(500).json({ error: fallbackMessage });
}

// ---------- Certificate requests: create ----------

app.post("/api/requests", async (req, res) => {
  const errors = validateRequest(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields",
      errors,
    });
  }

  const {
    resident_id,
    certificate_type_id,
    staff_id,
    request_date,
    purpose_of_request,
    request_status,
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO certificate_request
       (resident_id, certificate_type_id, staff_id,
        request_date, purpose_of_request, request_status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING request_id`,
      [
        resident_id,
        certificate_type_id,
        staff_id,
        request_date,
        purpose_of_request.trim(),
        request_status,
      ]
    );

    const request = await findRequest(result.rows[0].request_id);
    res.status(201).json(request);
  } catch (err) {
    handleError(err, res, "Could not create the request");
  }
});

// ---------- Certificate requests: read ----------

// GET list: search (?q=) and filter (?status=), newest first
app.get("/api/requests", async (req, res) => {
  const q = (req.query.q || "").trim() || null;
  const status = req.query.status || null;
  if (status && !STATUSES.includes(status))
    return res.status(400).json({ error: "Invalid status filter" });
  try {
    const { rows } = await pool.query(
      `${SELECT_REQUESTS}
       WHERE ($1::text IS NULL
              OR res.resident_name ILIKE '%' || $1 || '%'
              OR ct.certificate_name ILIKE '%' || $1 || '%'
              OR r.purpose_of_request ILIKE '%' || $1 || '%')
         AND ($2::text IS NULL OR r.request_status = $2)
       ORDER BY r.request_date DESC, r.request_id DESC`,
      [q, status]
    );
    res.json(rows);
  } catch (err) {
    handleError(err, res, "Could not load requests");
  }
});

// GET one
app.get("/api/requests/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: "Request not found" });
  try {
    const request = await findRequest(id);
    if (!request) return res.status(404).json({ error: "Request not found" });
    res.json(request);
  } catch (err) {
    handleError(err, res, "Could not load the request");
  }
});

// ---------- Certificate requests: update ----------

app.put("/api/requests/:id", async (req, res) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(404).json({ error: "Request not found" });
  }

  const errors = validateRequest(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields",
      errors,
    });
  }

  const {
    resident_id,
    certificate_type_id,
    staff_id,
    request_date,
    purpose_of_request,
    request_status,
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE certificate_request
       SET resident_id = $1,
           certificate_type_id = $2,
           staff_id = $3,
           request_date = $4,
           purpose_of_request = $5,
           request_status = $6
       WHERE request_id = $7
       RETURNING request_id`,
      [
        resident_id,
        certificate_type_id,
        staff_id,
        request_date,
        purpose_of_request.trim(),
        request_status,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Request not found" });
    }

    const request = await findRequest(id);
    res.json(request);
  } catch (err) {
    handleError(err, res, "Could not update the request");
  }
});

// ---------- Certificate requests: delete ----------

app.delete("/api/requests/:id", async (req, res) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(404).json({ error: "Request not found" });
  }

  try {
    const result = await pool.query(
      `DELETE FROM certificate_request
       WHERE request_id = $1
       RETURNING request_id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Request not found" });
    }

    res.status(204).send();
  } catch (err) {
    handleError(err, res, "Could not delete the request");
  }
});

// ---------- Lookup tables (read only, for dropdowns) ----------

app.get("/api/residents", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT resident_id, resident_name FROM resident ORDER BY resident_name"
    );
    res.json(rows);
  } catch (err) {
    handleError(err, res, "Could not load residents");
  }
});

app.get("/api/certificate-types", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT certificate_type_id, certificate_name FROM certificate_type ORDER BY certificate_name"
    );
    res.json(rows);
  } catch (err) {
    handleError(err, res, "Could not load certificate types");
  }
});

app.get("/api/staff", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT staff_id, staff_name FROM barangay_staff ORDER BY staff_name"
    );
    res.json(rows);
  } catch (err) {
    handleError(err, res, "Could not load staff");
  }
});

// ---------- Start Server ----------
// ---------- Start Server ----------
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log("API running on port " + PORT);
  });
}

export default app;
