// Demo data. Run once: node seed.js   (safe to re-run, it skips what already exists)
require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Staff = require("./models/Staff");
const Lead = require("./models/Lead");

// demo accounts only: password = the email's first part + 123 (arjun@test.com -> arjun123)
const demoPassword = (email) => email.split("@")[0] + "123";
const people = [
  { name: "Ram", email: "ram@test.com", role: "Admin" }, // first Admin: there is no public sign-up
  { name: "Maya Rao", email: "manager@test.com", role: "Manager" },
  { name: "Arjun Nair", email: "arjun@test.com", role: "Employee" },
  { name: "Sneha Iyer", email: "sneha@test.com", role: "Employee" },
  { name: "Karan Joshi", email: "karan@test.com", role: "Employee" },
];

// [name, company, email, phone, status, notes, owner index (-1 = unassigned), days ago]
const leads = [
  ["Arun Kumar", "Acme Tech", "arun@acmetech.com", "9876500001", "New", "Asked for a demo", 0, 1],
  ["Priya Nair", "Nova Labs", "priya@novalabs.io", "9876500002", "Contacted", "Call back Friday", 0, 2],
  ["Rahul Verma", "Vertex Solutions", "rahul@vertex.com", "9876500003", "Converted", "Signed annual plan", 1, 9],
  ["Divya Menon", "BrightPath", "divya@brightpath.in", "9876500004", "New", "Found us on LinkedIn", -1, 0],
  ["Sanjay Rao", "Orbit Systems", "sanjay@orbit.com", "9876500005", "Contacted", "Sent pricing deck", 1, 3],
  ["Neha Kapoor", "Greenleaf Foods", "neha@greenleaf.in", "9876500006", "Lost", "Went with a competitor", 2, 14],
  ["Vikram Singh", "Skyline Realty", "vikram@skyline.com", "9876500007", "Converted", "Referred by Rahul", 2, 11],
  ["Ananya Iyer", "PixelCraft", "ananya@pixelcraft.io", "9876500008", "New", "Needs a CRM for 15 people", -1, 1],
  ["Rohit Sharma", "Zenith Logistics", "rohit@zenith.com", "9876500009", "Contacted", "Meeting booked Monday", 0, 4],
  ["Meera Pillai", "Lotus Clinic", "meera@lotusclinic.in", "9876500010", "New", "Inbound enquiry", 1, 0],
  ["Aditya Joshi", "Quantum Edge", "aditya@quantumedge.ai", "9876500011", "Contacted", "Waiting on budget approval", 2, 5],
  ["Kavya Reddy", "Bluewave Travels", "kavya@bluewave.com", "9876500012", "Converted", "Upgraded to team plan", 0, 20],
  ["Harish Gupta", "Metro Motors", "harish@metromotors.com", "9876500013", "Lost", "No budget this year", -1, 18],
  ["Pooja Desai", "Urban Nest", "pooja@urbannest.in", "9876500014", "New", "Trade show contact", 1, 2],
  ["Manish Tiwari", "Apex Pharma", "manish@apexpharma.com", "9876500015", "Contacted", "Needs compliance info", 2, 6],
  ["Ishita Bose", "Craft Cafe", "ishita@craftcafe.in", "9876500016", "New", "Small business, 5 users", -1, 0],
  ["Nikhil Patel", "Rapid Couriers", "nikhil@rapidcouriers.com", "9876500017", "Converted", "Paid first invoice", 1, 25],
  ["Shreya Ghosh", "Studio Nine", "shreya@studionine.in", "9876500018", "Contacted", "Wants API access", 0, 7],
  ["Tarun Malhotra", "Fusion Foods", "tarun@fusionfoods.com", "9876500019", "Lost", "Not responding", 2, 30],
  ["Lakshmi Narayan", "Temple Tours", "lakshmi@templetours.in", "9876500020", "New", "Asked about WhatsApp integration", 1, 1],
  ["Dev Mehta", "CloudNine IT", "dev@cloudnine.io", "9876500021", "Contacted", "Trial account created", 0, 3],
  ["Ritu Agarwal", "Silk Route Exports", "ritu@silkroute.com", "9876500022", "Converted", "3-year contract", 2, 40],
  ["Sameer Khan", "Falcon Security", "sameer@falconsec.com", "9876500023", "New", "Cold email reply", -1, 0],
  ["Tanvi Shah", "Bloom Florists", "tanvi@bloomflorists.in", "9876500024", "Lost", "Chose a free tool", 1, 22],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const staff = [];
  for (const p of people) {
    staff.push(
      (await Staff.findOne({ email: p.email })) ||
        (await Staff.create({ ...p, passwordHash: await bcrypt.hash(demoPassword(p.email), 10) }))
    );
  }
  const admin = await Staff.findOne({ role: "Admin" });
  const owners = staff.filter((s) => s.role === "Employee");

  let added = 0;
  for (const [name, company, email, phone, status, notes, owner, daysAgo] of leads) {
    if (await Lead.exists({ name, company })) continue;
    const createdAt = new Date(Date.now() - daysAgo * 86400000);
    await Lead.create({
      name, company, email, phone, status, notes, createdAt,
      assignedTo: owner === -1 ? null : owners[owner % owners.length]._id,
      createdBy: admin?._id,
    });
    added++;
  }

  console.log(`Staff ready: ${staff.map((s) => s.email).join(", ")}`);
  console.log(`Leads added: ${added}, total now: ${await Lead.countDocuments()}`);
  await mongoose.disconnect();
})().catch((e) => { console.error("Seed failed:", e.message); process.exit(1); });

