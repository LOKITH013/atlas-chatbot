import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { api, unwrap } from "../../services/api";

export default function Reports() {
  const [report, setReport] = useState<any>(null);
  const [start, setStart] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [end, setEnd] = useState(new Date().toISOString().slice(0, 10));

  const load = () => unwrap<any>(api.get("/reports/summary", { params: { start, end } })).then(setReport);
  useEffect(() => { void load(); }, [start, end]);

  const exportCsv = () => {
    const csv = ["Date,Project,Status,Hours", ...(report?.rows || []).map((row: any) => `${row.entryDate.slice(0, 10)},${row.project.projectName},${row.status},${row.totalHours}`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a"); link.href = url; link.download = "atlas-report.csv"; link.click(); URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-heading"><div><h1>Reports & Analytics</h1><p>Working-hour insights from stored timesheets.</p></div><button className="secondary-button" onClick={exportCsv}>Export CSV</button></div>
      <div className="filter-bar"><label>Start date<input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label><label>End date<input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label></div>
      <div className="metric-grid"><div className="metric-card"><div className="metric-icon blue">H</div><div><span>Total hours</span><strong>{report?.totalHours ?? 0}</strong></div></div><div className="metric-card"><div className="metric-icon green">A</div><div><span>Approved hours</span><strong>{report?.statusHours?.find((item: any) => item.name === "APPROVED")?.hours ?? 0}</strong></div></div></div>
      <div className="dashboard-grid"><div className="panel chart-panel"><div className="panel-heading"><h2>Project-wise hours</h2></div><ResponsiveContainer width="100%" height={260}><BarChart data={report?.projectHours || []}><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="hours" fill="#2563eb" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div><div className="panel chart-panel"><div className="panel-heading"><h2>Employee-wise hours</h2></div><ResponsiveContainer width="100%" height={260}><BarChart data={report?.employeeHours || []}><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="hours" fill="#16a34a" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div></div>
    </div>
  );
}
