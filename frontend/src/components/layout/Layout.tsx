import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Bell, BriefcaseBusiness, ChartNoAxesCombined, ChevronDown, CircleCheck,
  ClipboardCheck, Clock3, LayoutDashboard, Settings as SettingsIcon, Users,
  LogOut, Bot,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api, unwrap } from "../../services/api";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Array<{ id: string; title: string; message: string; isRead: boolean }>>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([
    { role: "assistant", content: "Hello! I’m ATLAS Assistant. How can I help with your timesheet?" },
  ]);

  useEffect(() => {
    unwrap<Array<{ id: string; title: string; message: string; isRead: boolean }>>(api.get("/notifications"))
      .then(setNotifications)
      .catch(() => setNotifications([]));
  }, []);

  const links = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["EMPLOYEE", "MANAGER", "ADMIN"] },
    { to: "/timesheet", label: "Daily Timesheet", icon: Clock3, roles: ["EMPLOYEE", "MANAGER", "ADMIN"] },
    { to: "/history", label: "My Timesheets", icon: ClipboardCheck, roles: ["EMPLOYEE", "MANAGER", "ADMIN"] },
    { to: "/approvals", label: "Approvals", icon: CircleCheck, roles: ["MANAGER", "ADMIN"] },
    { to: "/projects", label: "Projects", icon: BriefcaseBusiness, roles: ["EMPLOYEE", "MANAGER", "ADMIN"] },
    { to: "/employees", label: "Employees", icon: Users, roles: ["MANAGER", "ADMIN"] },
    { to: "/reports", label: "Reports", icon: ChartNoAxesCombined, roles: ["EMPLOYEE", "MANAGER", "ADMIN"] },
    { to: "/settings", label: "Settings", icon: SettingsIcon, roles: ["ADMIN"] },
  ];

  const sendChat = async () => {
    if (!chatInput.trim()) return;
    const message = chatInput.trim();
    setChatInput("");
    setChatMessages((items) => [...items, { role: "user", content: message }]);
    try {
      const result = await unwrap<{ reply: string }>(api.post("/chatbot/message", { message }));
      setChatMessages((items) => [...items, { role: "assistant", content: result.reply }]);
    } catch {
      setChatMessages((items) => [...items, { role: "assistant", content: "I couldn't reach the backend. Please try again." }]);
    }
  };

  const unread = notifications.filter((item) => !item.isRead).length;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Clock3 size={20} /></div>
          <div><strong>ATLAS</strong><span>Time Management</span></div>
        </div>
        <nav>
          {links.filter((link) => link.roles.includes(user?.role || "EMPLOYEE")).map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <link.icon size={18} /><span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-title">TimeSheet Pro</div>
          <div className="topbar-actions">
            <button className="icon-button notification-button" onClick={() => setShowNotifications((value) => !value)} aria-label="Notifications">
              <Bell size={19} />{unread > 0 && <span className="badge">{unread}</span>}
            </button>
            {showNotifications && (
              <div className="notification-menu">
                <strong>Notifications</strong>
                {notifications.length === 0 && <p>No notifications</p>}
                {notifications.map((item) => (
                  <button key={item.id} onClick={async () => {
                    await api.patch(`/notifications/${item.id}/read`);
                    setNotifications((rows) => rows.map((row) => row.id === item.id ? { ...row, isRead: true } : row));
                  }}>
                    <span>{item.title}</span><small>{item.message}</small>
                  </button>
                ))}
              </div>
            )}
            <div className="profile">
              <div className="avatar">{user?.fullName?.charAt(0)}</div>
              <div><strong>{user?.fullName}</strong><span>{user?.role}</span></div>
              <ChevronDown size={16} />
              <button className="logout-button" title="Log out" onClick={() => { logout(); navigate("/login"); }}>
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
      {showChat ? (
        <div className="chat-panel">
          <div className="chat-header"><div><strong>ATLAS Assistant</strong><span>Your intelligent timesheet companion</span></div><button onClick={() => setShowChat(false)}>×</button></div>
          <div className="chat-messages">
            {chatMessages.map((message, index) => <div key={index} className={`chat-message ${message.role}`}>{message.content}</div>)}
          </div>
          <div className="chat-input"><input value={chatInput} onChange={(event) => setChatInput(event.target.value)} onKeyDown={(event) => event.key === "Enter" && sendChat()} placeholder="Ask about your timesheet…" /><button onClick={sendChat}>Send</button></div>
        </div>
      ) : (
        <button className="chat-fab" onClick={() => setShowChat(true)} aria-label="Open chatbot"><Bot size={24} /></button>
      )}
    </div>
  );
}
