import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Clock3, CheckCircle2, Timer, XCircle, Plus, History, Bot } from "lucide-react";
import { api, unwrap } from "../../services/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    unwrap<any>(api.get("/timesheets/summary")).then(setSummary).catch(() => setSummary(null));
  }, []);

  const statusData = summary ? [
    { name: "Approved", value: summary.approved, color: "#16a34a" },
    { name: "Submitted", value: summary.submitted, color: "#d97706" },
    { name: "Rejected", value: summary.rejected, color: "#dc2626" },
    { name: "Draft", value: summary.draft, color: "#64748b" },
  ] : [];

  const cards = [
    { label: "Hours this week", value: summary?.weekHours ?? 0, icon: Clock3, tone: "blue" },
    { label: "Hours this month", value: summary?.monthHours ?? 0, icon: Timer, tone: "purple" },
    { label: "Pending timesheets", value: summary?.submitted ?? 0, icon: Timer, tone: "orange" },
    { label: "Approved", value: summary?.approved ?? 0, icon: CheckCircle2, tone: "green" },
  ];

  return (
    <div>
      <div className="page-heading"><div><h1>Dashboard</h1><p>Track your time and timesheet status.</p></div></div>
      <div className="metric-grid">
        {cards.map((card) => (
          <div className="metric-card" key={card.label}>
            <div className={`metric-icon ${card.tone}`}><card.icon size={20} /></div>
            <div><span>{card.label}</span><strong>{card.value}</strong></div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel chart-panel">
          <div className="panel-heading"><div><h2>Weekly working hours</h2><p>Current week</p></div></div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={summary?.weekSeries || [{ day: "Mon", hours: 0 }, { day: "Tue", hours: 0 }, { day: "Wed", hours: 0 }, { day: "Thu", hours: 0 }, { day: "Fri", hours: 0 }, { day: "Sat", hours: 0 }, { day: "Sun", hours: 0 }]}>
              <XAxis dataKey="day" /><YAxis /><Tooltip /><Bar dataKey="hours" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="panel chart-panel">
          <div className="panel-heading"><div><h2>Timesheet status</h2><p>Record distribution</p></div></div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={78} paddingAngle={3}>
              {statusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
            </Pie><Tooltip /></PieChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="dashboard-bottom">
        <div className="panel">
          <div className="panel-heading"><div><h2>Quick actions</h2></div></div>
          <div className="quick-actions">
            <button onClick={() => navigate("/timesheet")}><Plus size={18} />Create Timesheet</button>
            <button onClick={() => navigate("/history")}><History size={18} />View History</button>
            <button onClick={() => document.querySelector<HTMLButtonElement>(".chat-fab")?.click()}><Bot size={18} />Open Chatbot</button>
          </div>
        </div>
        <div className="panel">
          <div className="panel-heading"><div><h2>Recent activity</h2></div></div>
          {summary?.recent?.length ? summary.recent.map((item: any) => (
            <div className="activity-row" key={item.id}><XCircle size={16} /><div><strong>{item.project?.projectName || "Timesheet"}</strong><span>{item.status} · {item.totalHours} hours</span></div></div>
          )) : <p className="empty-text">No recent timesheets.</p>}
        </div>
      </div>
    </div>
  );
}
