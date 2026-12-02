import { useEffect, useState } from "react";
import { Eye, Pencil } from "lucide-react";
import { api, unwrap } from "../../services/api";
import type { Timesheet } from "../../types";

export default function TimesheetHistory() {
  const [items, setItems] = useState<Timesheet[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Timesheet | null>(null);

  const load = () => {
    setLoading(true);
    unwrap<Timesheet[]>(api.get("/timesheets", { params: { status: status || undefined } }))
      .then(setItems).finally(() => setLoading(false));
  };

  useEffect(load, [status]);

  const view = async (id: string) => {
    const item = await unwrap<Timesheet>(api.get(`/timesheets/${id}`));
    setSelected(item);
  };

  return (
    <div>
      <div className="page-heading"><div><h1>My Timesheets</h1><p>Review submitted and saved work entries.</p></div></div>
      <div className="panel">
        <div className="filter-bar"><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{["DRAFT","SUBMITTED","APPROVED","REJECTED"].map((value) => <option key={value}>{value}</option>)}</select></label></div>
        {loading ? <div className="loading">Loading timesheets…</div> : (
          <table><thead><tr><th>Date</th><th>Project</th><th>Tasks</th><th>Hours</th><th>Status</th><th>Actions</th></tr></thead><tbody>
            {items.map((item) => (
              <tr key={item.id}><td>{new Date(item.entryDate).toLocaleDateString()}</td><td>{item.project.projectName}</td><td>{item.tasks.length}</td><td>{Number(item.totalHours).toFixed(1)}</td><td><span className={`status ${item.status.toLowerCase()}`}>{item.status}</span></td><td><button className="table-action" onClick={() => view(item.id)}><Eye size={15} /> View</button>{["DRAFT","REJECTED"].includes(item.status) && <button className="table-action" onClick={() => window.location.assign(`/timesheet?id=${item.id}`)}><Pencil size={15} /> Edit</button>}</td></tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6} className="empty-text">No timesheets found.</td></tr>}
          </tbody></table>
        )}
      </div>
      {selected && <div className="modal-backdrop" onMouseDown={() => setSelected(null)}><div className="modal" onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><h2>Timesheet Details</h2><button onClick={() => setSelected(null)}>×</button></div>{selected.managerComment && <div className="alert error">Manager comment: {selected.managerComment}</div>}<div className="detail-grid"><span>Project<strong>{selected.project.projectName}</strong></span><span>Date<strong>{new Date(selected.entryDate).toLocaleDateString()}</strong></span><span>Total<strong>{Number(selected.totalHours).toFixed(1)} hours</strong></span><span>Status<strong>{selected.status}</strong></span></div>{selected.tasks.map((task) => <div className="detail-task" key={task.id || task.taskName}><strong>{task.taskName}</strong><span>{task.taskType} · {task.hours} hours</span><p>{task.description || "No description"}</p></div>)}</div></div>}
    </div>
  );
}
