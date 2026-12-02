import { useState } from "react";

export default function Settings() {
  const [maxHours, setMaxHours] = useState(() => Number(localStorage.getItem("atlas_max_hours") || 24));
  const [workflow, setWorkflow] = useState(() => localStorage.getItem("atlas_workflow") || "manager");
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <div className="page-heading"><div><h1>Settings</h1><p>Organization and application preferences.</p></div></div>
      <div className="panel settings-panel"><h2>Working-hour policy</h2>{saved && <div className="alert success">Settings saved.</div>}<label>Maximum daily working hours<input type="number" min="1" max="24" value={maxHours} onChange={(event) => setMaxHours(Number(event.target.value))} /></label><label>Approval workflow<select value={workflow} onChange={(event) => setWorkflow(event.target.value)}><option value="manager">Direct manager approval</option><option value="escalation">Manager approval with escalation</option></select></label><button className="primary-button" onClick={() => { localStorage.setItem("atlas_max_hours", String(maxHours)); localStorage.setItem("atlas_workflow", workflow); setSaved(true); }}>Save Settings</button></div>
    </div>
  );
}
