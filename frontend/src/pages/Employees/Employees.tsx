import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api, unwrap } from "../../services/api";
import type { User } from "../../types";

export default function Employees() {
  const [users, setUsers] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "EMPLOYEE" as User["role"], department: "", designation: "" });
  const [editing, setEditing] = useState<User | null>(null);
  const [managers, setManagers] = useState<User[]>([]);

  const load = () => unwrap<User[]>(api.get("/employees")).then(setUsers);
  useEffect(() => { void load(); void unwrap<User[]>(api.get("/employees")).then((rows) => setManagers(rows.filter((person) => person.role === "MANAGER"))).catch(() => setManagers([])); }, []);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    await api.post("/employees", form);
    setShowForm(false);
    setForm({ fullName: "", email: "", password: "", role: "EMPLOYEE", department: "", designation: "" });
    load();
  };

  return (
    <div>
      <div className="page-heading"><div><h1>Employees</h1><p>Manage people, roles, and account access.</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={17} />Add Employee</button></div>
      <div className="panel"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Actions</th></tr></thead><tbody>{users.map((person) => <tr key={person.id}><td><strong>{person.fullName}</strong><small>{person.designation || ""}</small></td><td>{person.email}</td><td>{person.role}</td><td>{person.department || "—"}</td><td><span className={`status ${person.isActive ? "approved" : "rejected"}`}>{person.isActive ? "ACTIVE" : "INACTIVE"}</span></td><td><button className="table-action" onClick={() => setEditing(person)}>Edit</button><button className="table-action reject" onClick={async () => { if (window.confirm(`${person.isActive ? "Deactivate" : "Activate"} ${person.fullName}?`)) { await api.put(`/employees/${person.id}`, { isActive: !person.isActive }); load(); } }}>{person.isActive ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table></div>
      {showForm && <div className="modal-backdrop"><form className="modal" onSubmit={create}><div className="modal-heading"><h2>Add employee</h2><button type="button" onClick={() => setShowForm(false)}>×</button></div><label>Full name<input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label><label>Email<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><div className="detail-grid"><label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as User["role"] })}><option>EMPLOYEE</option><option>MANAGER</option><option>ADMIN</option></select></label><label>Department<input value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} /></label></div><label>Temporary password<input type="password" minLength={8} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary-button">Create Employee</button></div></form></div>}
      {editing && <div className="modal-backdrop"><form className="modal" onSubmit={async (event) => { event.preventDefault(); await api.put(`/employees/${editing.id}`, { fullName: editing.fullName, email: editing.email, role: editing.role, department: editing.department, designation: editing.designation, isActive: editing.isActive, managerId: editing.managerId }); setEditing(null); load(); }}><div className="modal-heading"><h2>Edit employee</h2><button type="button" onClick={() => setEditing(null)}>×</button></div><label>Full name<input required value={editing.fullName} onChange={(event) => setEditing({ ...editing, fullName: event.target.value })} /></label><label>Email<input type="email" required value={editing.email} onChange={(event) => setEditing({ ...editing, email: event.target.value })} /></label><div className="detail-grid"><label>Role<select value={editing.role} onChange={(event) => setEditing({ ...editing, role: event.target.value as User["role"] })}><option>EMPLOYEE</option><option>MANAGER</option><option>ADMIN</option></select></label><label>Department<input value={editing.department || ""} onChange={(event) => setEditing({ ...editing, department: event.target.value })} /></label></div><label>Designation<input value={editing.designation || ""} onChange={(event) => setEditing({ ...editing, designation: event.target.value })} /></label><label>Assigned manager<select value={editing.managerId || ""} onChange={(event) => setEditing({ ...editing, managerId: event.target.value || null })}><option value="">No manager</option>{managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.fullName}</option>)}</select></label><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button><button className="primary-button">Save Changes</button></div></form></div>}
    </div>
  );
}
