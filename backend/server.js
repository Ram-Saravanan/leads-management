require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const express = require("express");
const Staff = require("./models/Staff");
const Lead = require("./models/Lead");

const app = express();
app.use(express.json());
// FRONTEND_URL (e.g. https://my-crm.vercel.app, no trailing slash) locks CORS to your site.
// shortcut: unset means every origin is allowed, fine locally, always set it when deployed.
app.use(cors({ origin: process.env.FRONTEND_URL || true }));

// Serverless functions start cold on each deploy/idle period, so connect on demand and reuse the connection.
let dbReady;
app.use(async (req, res, next) => {
  try {
    dbReady = dbReady || mongoose.connect(process.env.MONGO_URI);
    await dbReady;
    next();
  } catch (err) {
    dbReady = null; // allow a retry on the next request
    res.status(500).json({ message: "Database unavailable" });
  }
});

// ---------- middleware ----------
// protect: checks the JWT and puts { id, role } on req.user
function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

// allowRoles: role check, runs after protect
function allowRoles(...roles) {
  return (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ message: "Forbidden" });
}

// only these fields may be changed through the API (stops someone sending assignedTo/createdBy themselves)
const LEAD_FIELDS = ["name", "company", "email", "phone", "status", "notes"];
const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

// record-level rule: Admin/Manager see all, Employee only leads assigned to them
const canAccess = (lead, user) =>
  user.role !== "Employee" || String(lead.assignedTo) === user.id;

// ---------- auth ----------
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const staff = await Staff.findOne({ email });
    if (!staff) return res.status(401).json({ message: "Invalid credentials" });
    const ok = await bcrypt.compare(password || "", staff.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });
    const token = jwt.sign(
      { id: staff._id, role: staff.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );
    res.json({
      token,
      user: { id: staff._id, name: staff.name, email: staff.email, role: staff.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get("/api/auth/me", protect, async (req, res) => {
  const staff = await Staff.findById(req.user.id).select("-passwordHash");
  if (!staff) return res.status(401).json({ message: "User no longer exists" });
  res.json(staff);
});

// ---------- staff (Admin creates accounts) ----------
app.get("/api/staff", protect, allowRoles("Admin", "Manager"), async (req, res) => {
  res.json(await Staff.find().select("-passwordHash").sort("name"));
});

app.post("/api/staff", protect, allowRoles("Admin"), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!password || password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    const passwordHash = await bcrypt.hash(password, 10);
    const staff = await Staff.create({ name, email, passwordHash, role });
    res.status(201).json({ id: staff._id, name: staff.name, email: staff.email, role: staff.role });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.patch("/api/staff/:id", protect, allowRoles("Admin"), async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      pick(req.body, ["name", "role"]),
      { new: true, runValidators: true }
    ).select("-passwordHash");
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    res.json(staff);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ---------- leads ----------
// GET /api/leads?q=&status=&sort=&page=&limit=
app.get("/api/leads", protect, async (req, res) => {
  try {
    const { q, status, sort = "-createdAt" } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    const filter = {};
    if (req.user.role === "Employee") filter.assignedTo = req.user.id;
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { company: rx }];
    }

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("assignedTo", "name"),
      Lead.countDocuments(filter),
    ]);
    res.json({ leads, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.post("/api/leads", protect, async (req, res) => {
  try {
    const data = pick(req.body, LEAD_FIELDS);
    data.createdBy = req.user.id;
    // Employee-created leads go to that employee; Admin/Manager can leave unassigned
    data.assignedTo = req.user.role === "Employee" ? req.user.id : null;
    res.status(201).json(await Lead.create(data));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.patch("/api/leads/:id", protect, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    if (!canAccess(lead, req.user)) return res.status(403).json({ message: "Forbidden" });
    lead.set(pick(req.body, LEAD_FIELDS));
    await lead.save(); // save() runs the schema validators (e.g. the status enum)
    res.json(lead);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.patch("/api/leads/:id/assign", protect, allowRoles("Admin", "Manager"), async (req, res) => {
  try {
    const { assignedTo } = req.body; // staff id, or null to unassign
    if (assignedTo && !(await Staff.exists({ _id: assignedTo })))
      return res.status(400).json({ message: "Staff not found" });
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { assignedTo: assignedTo || null },
      { new: true }
    ).populate("assignedTo", "name");
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json(lead);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.delete("/api/leads/:id", protect, allowRoles("Admin"), async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json({ message: "Lead deleted" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ---------- dashboard ----------
app.get("/api/dashboard", protect, allowRoles("Admin", "Manager"), async (req, res) => {
  const rows = await Lead.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
  const counts = { New: 0, Contacted: 0, Converted: 0, Lost: 0 };
  rows.forEach((r) => (counts[r._id] = r.count));
  res.json({ total: Object.values(counts).reduce((a, b) => a + b, 0), counts });
});

// Run directly (node server.js) -> start a normal server. On Vercel the file is imported instead.
if (require.main === module) {
  app.listen(process.env.PORT || 3000, () => console.log("server running on port 3000"));
}

module.exports = app;
