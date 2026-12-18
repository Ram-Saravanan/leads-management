import { useEffect, useState } from "react";
import { api } from "../api";

const ROLES = ["Admin", "Manager", "Employee"];
const EMPTY = { name: "", email: "", password: "", role: "Employee" };

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  const load = () => api("/staff").then(setStaff).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function createStaff(e) {
    e.preventDefault();
    try {
      await api("/staff", { method: "POST", body: form });
      setForm(EMPTY);
      setError("");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeRole(id, role) {
    try {
      await api(`/staff/${id}`, { method: "PATCH", body: { role } });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h2>Staff</h2>
      <form className="card row" onSubmit={createStaff}>
        <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input type="password" placeholder="Password (min 6)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <button className="primary">Create account</button>
      </form>
      {error && <p className="error">{error}</p>}
      <div className="card table-card"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s._id}>
              <td>{s.name}</td>
              <td>{s.email}</td>
              <td>
                <select value={s.role} onChange={(e) => changeRole(s._id, e.target.value)}>
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </>
  );
}
