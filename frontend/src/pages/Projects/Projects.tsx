import { useEffect, useState } from "react";
import { Plus, Pencil, Archive } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api, unwrap } from "../../services/api";
import type { Project } from "../../types";
import type { User } from "../../types";

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ projectName: "", projectCode: "", description: "", status: "ACTIVE" as Project["status"] });
  const [editing, setEditing] = useState<Project | null>(null);
  const [employees, setEmployees] = useState<User[]>([]);
  const [assigning, setAssigning] = useState<Project | null>(null);
  const [employeeId, setEmployeeId] = useState("");

  const load = () => unwrap<Project[]>(api.get("/projects")).then(setProjects);
  useEffect(() => {
    void load();
    void unwrap<User[]>(api.get("/employees")).then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    await api.post("/projects", form);
    setShowForm(false);
    setForm({ projectName: "", projectCode: "", description: "", status: "ACTIVE" });
    load();
  };

  return (
    <div>
      <div className="page-heading"><div><h1>Projects</h1><p>Manage project assignments and statuses.</p></div>{user?.role === "ADMIN" && <button className="primary-button" onClick={() => setShowForm(true)}><Plus size={17} />New Project</button>}</div>
      <div className="project-grid">{projects.map((project) => <div className="panel project-card" key={project.id}><div className="project-card-heading"><div><h2>{project.projectName}</h2><span>{project.projectCode}</span></div><span className={`status ${project.status.toLowerCase()}`}>{project.status}</span></div><p>{project.description || "No description provided."}</p><div className="project-footer"><span>{Array.isArray(project.members) ? project.members.length : 0} assigned members</span>{user?.role === "ADMIN" && <div className="project-actions"><button onClick={() => { setAssigning(project); setEmployeeId(employees.find((person) => person.role === "EMPLOYEE")?.id || ""); }}><Plus size={14}/>Assign</button><button onClick={() => setEditing(project)}><Pencil size={14}/>Edit</button><button onClick={async () => { if (window.confirm(`Archive or delete ${project.projectName}?`)) { await api.delete(`/projects/${project.id}`); load(); } }}><Archive size={14}/>Archive/Delete</button></div>}</div></div>)}</div>
      {showForm && <div className="modal-backdrop"><form className="modal" onSubmit={create}><div className="modal-heading"><h2>Create project</h2><button type="button" onClick={() => setShowForm(false)}>×</button></div><label>Project name<input required value={form.projectName} onChange={(event) => setForm({ ...form, projectName: event.target.value })} /></label><label>Project code<input required value={form.projectCode} onChange={(event) => setForm({ ...form, projectCode: event.target.value })} /></label><label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Project["status"] })}><option>ACTIVE</option><option>COMPLETED</option><option>ARCHIVED</option></select></label><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary-button">Create Project</button></div></form></div>}
      {assigning && <div className="modal-backdrop"><form className="modal small-modal" onSubmit={async (event) => { event.preventDefault(); await api.post(`/projects/${assigning.id}/members`, { employeeId }); setAssigning(null); load(); }}><div className="modal-heading"><h2>Assign employee</h2><button type="button" onClick={() => setAssigning(null)}>×</button></div><label>Employee<select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>{employees.filter((person) => person.role === "EMPLOYEE").map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}</select></label><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setAssigning(null)}>Cancel</button><button className="primary-button" disabled={!employeeId}>Assign</button></div></form></div>}
      {editing && <div className="modal-backdrop"><form className="modal" onSubmit={async (event) => { event.preventDefault(); await api.put(`/projects/${editing.id}`, { projectName: editing.projectName, projectCode: editing.projectCode, description: editing.description, status: editing.status }); setEditing(null); load(); }}><div className="modal-heading"><h2>Edit project</h2><button type="button" onClick={() => setEditing(null)}>×</button></div><label>Project name<input required value={editing.projectName} onChange={(event) => setEditing({ ...editing, projectName: event.target.value })} /></label><label>Project code<input required value={editing.projectCode} onChange={(event) => setEditing({ ...editing, projectCode: event.target.value })} /></label><label>Description<textarea value={editing.description || ""} onChange={(event) => setEditing({ ...editing, description: event.target.value })} /></label><label>Status<select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as Project["status"] })}><option>ACTIVE</option><option>COMPLETED</option><option>ARCHIVED</option></select></label><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button><button className="primary-button">Save Changes</button></div></form></div>}
    </div>
  );
}
