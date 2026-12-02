import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Trash2, Clock3, Save } from "lucide-react";
import { api, unwrap } from "../../services/api";
import type { Project, TimesheetTask } from "../../types";

const taskTypes = ["Development", "Testing", "Debugging", "Meetings", "Documentation", "Research", "Deployment", "Code Review", "Client Communication", "Support", "Other"];

export default function TimesheetEntry() {
  const [searchParams] = useSearchParams();
  const editingId = searchParams.get("id");
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [tasks, setTasks] = useState<TimesheetTask[]>([{ taskName: "", taskType: "", hours: 3, description: "" }]);
  const [saveStatus, setSaveStatus] = useState("Ready");
  const [timesheetId, setTimesheetId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    unwrap<Project[]>(api.get("/projects")).then((items) => {
      setProjects(items);
      setProjectId(items[0]?.id || "");
    }).catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    if (!editingId) return;
    unwrap<any>(api.get(`/timesheets/${editingId}`)).then((timesheet) => {
      setTimesheetId(timesheet.id);
      setProjectId(timesheet.projectId);
      setEntryDate(timesheet.entryDate.slice(0, 10));
      setTasks(timesheet.tasks.map((task: TimesheetTask) => ({
        taskName: task.taskName,
        taskType: task.taskType,
        hours: Number(task.hours),
        description: task.description || "",
      })));
      setSaveStatus(timesheet.status === "REJECTED" ? "Rejected entry loaded" : "Draft loaded");
    }).catch(() => setMessage("The timesheet could not be loaded."));
  }, [editingId]);

  const total = useMemo(() => tasks.reduce((sum, task) => sum + (Number(task.hours) || 0), 0), [tasks]);
  const weekend = [0, 6].includes(new Date(`${entryDate}T12:00:00`).getDay());

  const updateTask = (index: number, field: keyof TimesheetTask, value: string | number) => {
    setTasks((items) => items.map((task, i) => i === index ? { ...task, [field]: value } : task));
  };

  const validate = () => {
    if (!projectId) return "Select a project.";
    if (tasks.length === 0) return "Add at least one task.";
    if (tasks.some((task) => !task.taskName.trim() || !task.taskType || Number(task.hours) <= 0)) return "Complete each task and enter hours greater than zero.";
    if (total > 24) return "Daily working hours cannot exceed 24.";
    return "";
  };

  const payload = () => ({ projectId, entryDate, tasks: tasks.map((task) => ({ ...task, hours: Number(task.hours) })) });

  const saveDraft = async (submit = false) => {
    const error = validate();
    if (error) { setMessage(error); return; }
    setSaveStatus("Saving…");
    try {
      const saved = timesheetId
        ? await unwrap<any>(api.put(`/timesheets/${timesheetId}`, payload()))
        : await unwrap<any>(api.post("/timesheets", payload()));
      setTimesheetId(saved.id);
      if (submit) {
        await api.post(`/timesheets/${saved.id}/submit`);
        setSaveStatus("Submitted");
        setMessage("Timesheet submitted for manager approval.");
      } else {
        setSaveStatus("Saved just now");
        setMessage("Draft saved.");
      }
    } catch (error: any) {
      setSaveStatus("Save failed");
      setMessage(error?.response?.data?.error || "Could not save the timesheet.");
    }
  };

  return (
    <div>
      <div className="page-heading"><div><h1>Daily Timesheet Entry – Multiple Tasks</h1><p>Record work performed for today.</p></div></div>
      <div className="panel timesheet-panel">
        <div className="entry-meta">
          <label>Date<input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} /></label>
          {weekend && <div className="weekend-warning">⚠ Weekend entry – Please confirm this entry is approved.</div>}
          <label>Project *<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">Select project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.projectName}</option>)}</select></label>
          <div className="total-hours"><span>Total Hours</span><strong><Clock3 size={17} /> {total.toFixed(1)} hours</strong></div>
        </div>
        <div className="autosave"><Save size={14} /> {saveStatus}</div>
        {message && <div className={`alert ${message.includes("failed") || message.includes("cannot") || message.includes("Select") || message.includes("Complete") || message.includes("exceed") ? "error" : "success"}`}>{message}</div>}
        <div className="tasks-heading"><div><h2>Tasks for the Day</h2><p>Break down your work into task entries.</p></div><button className="secondary-button" onClick={() => setTasks((items) => [...items, { taskName: "", taskType: "", hours: 1, description: "" }])}><Plus size={17} /> Add Task</button></div>
        {tasks.map((task, index) => (
          <div className="task-card" key={index}>
            <div className="task-card-heading"><strong>Task {index + 1}</strong>{tasks.length > 1 && <button className="icon-button danger" onClick={() => setTasks((items) => items.filter((_, i) => i !== index))}><Trash2 size={16} /></button>}</div>
            <div className="task-grid">
              <label>Task Name *<input value={task.taskName} onChange={(event) => updateTask(index, "taskName", event.target.value)} placeholder="e.g., Customer meeting" /></label>
              <label>Task Type *<select value={task.taskType} onChange={(event) => updateTask(index, "taskType", event.target.value)}><option value="">Select type</option>{taskTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label>Hours *<input type="number" min="0.25" max="24" step="0.25" value={task.hours} onChange={(event) => updateTask(index, "hours", event.target.value)} /></label>
            </div>
            <label>Description<textarea value={task.description} onChange={(event) => updateTask(index, "description", event.target.value)} placeholder="Describe what you worked on… (optional)" /></label>
          </div>
        ))}
        <div className="form-actions"><button className="secondary-button" onClick={() => { setTasks([{ taskName: "", taskType: "", hours: 3, description: "" }]); setMessage(""); setTimesheetId(null); }}>Reset</button><button className="secondary-button" onClick={() => saveDraft(false)}>Save Draft</button><button className="primary-button" onClick={() => saveDraft(true)}>Submit Timesheet</button></div>
      </div>
    </div>
  );
}
