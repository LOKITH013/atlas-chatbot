import { useEffect, useState } from "react";
import { Check, Eye, X } from "lucide-react";
import { api, unwrap } from "../../services/api";
import type { Timesheet } from "../../types";

export default function Approvals() {
  const [items, setItems] = useState<Timesheet[]>([]);
  const [status, setStatus] = useState("SUBMITTED");
  const [selected, setSelected] = useState<Timesheet | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [allItems, setAllItems] = useState<Timesheet[]>([]);

  const load = () => Promise.all([
    unwrap<Timesheet[]>(api.get("/approvals", { params: { status: status || undefined } })),
    unwrap<Timesheet[]>(api.get("/approvals")),
  ]).then(([filtered, all]) => { setItems(filtered); setAllItems(all); });
  useEffect(() => { void load(); }, [status]);

  const approve = async (id: string) => {
    if (!window.confirm("Approve this timesheet?")) return;
    await api.post(`/approvals/${id}/approve`);
    load();
  };

  const reject = async () => {
    if (!rejectId || comment.trim().length < 3) return;
    await api.post(`/approvals/${rejectId}/reject`, { comment });
    setRejectId(null); setComment(""); load();
  };

  const counts = {
    submitted: allItems.filter((item) => item.status === "SUBMITTED").length,
    approved: allItems.filter((item) => item.status === "APPROVED").length,
    rejected: allItems.filter((item) => item.status === "REJECTED").length,
  };

  return (
    <div>
      <div className="page-heading"><div><h1>Timesheet Approvals</h1><p>Review your team’s submitted work.</p></div></div>
      <div className="metric-grid">
        <div className="metric-card"><div className="metric-icon blue">#</div><div><span>Total submissions</span><strong>{allItems.length}</strong></div></div>
        <div className="metric-card"><div className="metric-icon orange">P</div><div><span>Pending</span><strong>{counts.submitted}</strong></div></div>
        <div className="metric-card"><div className="metric-icon green">A</div><div><span>Approved</span><strong>{counts.approved}</strong></div></div>
        <div className="metric-card"><div className="metric-icon red">R</div><div><span>Rejected</span><strong>{counts.rejected}</strong></div></div>
      </div>
      <div className="panel"><div className="filter-bar"><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All</option><option>SUBMITTED</option><option>APPROVED</option><option>REJECTED</option></select></label></div>
        <table><thead><tr><th>Employee</th><th>Date</th><th>Project</th><th>Hours</th><th>Tasks</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {items.map((item) => <tr key={item.id}><td>{item.employee?.fullName || "Employee"}</td><td>{new Date(item.entryDate).toLocaleDateString()}</td><td>{item.project.projectName}</td><td>{Number(item.totalHours).toFixed(1)}</td><td>{item.tasks.length}</td><td><span className={`status ${item.status.toLowerCase()}`}>{item.status}</span></td><td><button className="table-action" onClick={() => setSelected(item)}><Eye size={15} />View</button>{item.status === "SUBMITTED" && <><button className="table-action approve" onClick={() => approve(item.id)}><Check size={15} />Approve</button><button className="table-action reject" onClick={() => setRejectId(item.id)}><X size={15} />Reject</button></>}</td></tr>)}
          {items.length === 0 && <tr><td colSpan={7} className="empty-text">No submissions match this filter.</td></tr>}
        </tbody></table>
      </div>
      {selected && <div className="modal-backdrop" onMouseDown={() => setSelected(null)}><div className="modal" onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><h2>Timesheet Details</h2><button onClick={() => setSelected(null)}>×</button></div><div className="detail-grid"><span>Employee<strong>{selected.employee?.fullName}</strong></span><span>Project<strong>{selected.project.projectName}</strong></span><span>Date<strong>{new Date(selected.entryDate).toLocaleDateString()}</strong></span><span>Total<strong>{Number(selected.totalHours).toFixed(1)} hours</strong></span></div>{selected.tasks.map((task) => <div className="detail-task" key={task.id || task.taskName}><strong>{task.taskName}</strong><span>{task.taskType} · {task.hours} hours</span><p>{task.description}</p></div>)}</div></div>}
      {rejectId && <div className="modal-backdrop"><div className="modal small-modal"><div className="modal-heading"><h2>Reject timesheet</h2><button onClick={() => setRejectId(null)}>×</button></div><label>Rejection comment<textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Explain what needs to be corrected…" /></label><div className="form-actions"><button className="secondary-button" onClick={() => setRejectId(null)}>Cancel</button><button className="danger-button" disabled={comment.trim().length < 3} onClick={reject}>Reject Timesheet</button></div></div></div>}
    </div>
  );
}
