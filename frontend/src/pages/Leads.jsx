import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";

const STATUSES = ["New", "Contacted", "Converted", "Lost"];
const EMPTY = { name: "", company: "", email: "", phone: "", notes: "" };

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
  </svg>
);

export default function Leads() {
  const { user } = useAuth();
  const isBoss = user.role !== "Employee"; // Admin or Manager
  const isAdmin = user.role === "Admin";

  const [data, setData] = useState({ leads: [], total: 0, page: 1, pages: 1 });
  const [stats, setStats] = useState(null); // dashboard counts, Admin/Manager only
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  // re-fetch whenever a filter, the sort or the page changes
  async function load() {
    try {
      const params = new URLSearchParams({ q, status, sort, page });
      setData(await api(`/leads?${params}`));
      if (isBoss) setStats(await api("/dashboard"));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => { load(); }, [q, status, sort, page]);

  // only Admin/Manager need the staff list (for the "assign" dropdown)
  useEffect(() => {
    if (isBoss) api("/staff").then(setStaff).catch(() => {});
  }, [isBoss]);

  // helper: run an API action, then reload the list; show errors instead of crashing
  async function act(path, options) {
    try {
      await api(path, options);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createLead(e) {
    e.preventDefault();
    await act("/leads", { method: "POST", body: form });
    setForm(EMPTY);
    setShowForm(false);
  }

  const field = (name, placeholder, extra = {}) => (
    <input placeholder={placeholder} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...extra} />
  );

  return (
    <>
      <div className="page-head">
        <h2>Lead Manager</h2>
        <button className="primary" onClick={() => setShowForm(true)}>+ Add Lead</button>
      </div>

      {isBoss && stats && (
        <div className="stats">
          <div className="card stat">Total leads<div className="num">{stats.total}</div></div>
          <div className="card stat Contacted">Contacted<div className="num">{stats.counts.Contacted}</div></div>
          <div className="card stat Converted">Converted<div className="num">{stats.counts.Converted}</div></div>
        </div>
      )}
      {!isBoss && <p className="hint">You see only leads assigned to you. Leads you create are assigned to you.</p>}

      <div className="card row">
        <input placeholder="Search name or company" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="-createdAt">Newest first</option>
          <option value="createdAt">Oldest first</option>
          <option value="name">Name A-Z</option>
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="card table-card">
        <table>
          <thead>
            <tr><th>Name</th><th>Company</th><th>Contact</th><th>Status</th><th>Assigned to</th><th></th></tr>
          </thead>
          <tbody>
            {data.leads.map((l) => (
              <tr key={l._id}>
                <td>{l.name}<div className="muted">{l.notes}</div></td>
                <td>{l.company}</td>
                <td>{l.email}<div className="muted">{l.phone}</div></td>
                <td>
                  <select className={`pill ${l.status}`} value={l.status} onChange={(e) => act(`/leads/${l._id}`, { method: "PATCH", body: { status: e.target.value } })}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  {isBoss ? (
                    <select className="plain" value={l.assignedTo?._id || ""} onChange={(e) => act(`/leads/${l._id}/assign`, { method: "PATCH", body: { assignedTo: e.target.value || null } })}>
                      <option value="">Unassigned</option>
                      {staff.map((s) => <option key={s._id} value={s._id}>{s.role === "Employee" ? s.name : `${s.name} (${s.role})`}</option>)}
                    </select>
                  ) : (l.assignedTo?.name || "Me")}
                </td>
                <td>
                  {isAdmin && (
                    <button className="icon" title="Delete lead" onClick={() => window.confirm("Delete this lead?") && act(`/leads/${l._id}`, { method: "DELETE" })}>
                      <TrashIcon />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {data.leads.length === 0 && <tr><td colSpan="6" className="muted">No leads found</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="row pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span>Page {data.page} of {data.pages} ({data.total} leads)</span>
        <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>

      {showForm && (
        <div className="overlay" onClick={() => setShowForm(false)}>
          {/* stopPropagation: clicking inside the box must not close it */}
          <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={createLead}>
            <h2>New lead</h2>
            {field("name", "Name *", { required: true, autoFocus: true })}
            {field("company", "Company")}
            {field("email", "Email", { type: "email" })}
            {field("phone", "Phone")}
            {field("notes", "Notes")}
            <div className="row">
              <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="primary">Add lead</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
