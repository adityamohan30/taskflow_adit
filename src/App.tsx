import { useState, useEffect, useRef } from "react";

const PRIORITIES = {
  high: { label: "High", color: "#ef4444", bg: "#fef2f2" },
  medium: { label: "Medium", color: "#f59e0b", bg: "#fffbeb" },
  low: { label: "Low", color: "#10b981", bg: "#f0fdf4" },
  none: { label: "None", color: "#94a3b8", bg: "#f8fafc" },
};

const CATEGORIES = ["Personal", "Work", "Shopping", "Health", "Finance", "Other"];

const initialTasks = [
  { id: 1, title: "Review Q2 report", done: false, priority: "high", category: "Work", due: "2026-06-03", notes: "", driveFiles: [], createdAt: Date.now() - 86400000 },
  { id: 2, title: "Schedule dentist appointment", done: false, priority: "medium", category: "Health", due: "2026-06-10", notes: "", driveFiles: [], createdAt: Date.now() - 3600000 },
  { id: 3, title: "Buy groceries", done: true, priority: "low", category: "Shopping", due: "", notes: "Eggs, milk, bread", driveFiles: [], createdAt: Date.now() - 7200000 },
];

function DriveFilePicker({ onSelect, onClose }) {
  const [loading, setLoading] = useState(true);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const fetchFiles = async (searchQuery = "") => {
    setSearching(true);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: searchQuery
              ? `Search Google Drive for files matching: "${searchQuery}". List up to 8 results.`
              : "List the 8 most recent files from Google Drive."
          }],
          mcp_servers: [{ type: "url", url: "https://drivemcp.googleapis.com/mcp/v1", name: "gdrive" }]
        })
      });
      const data = await response.json();
      const toolResults = data.content?.filter(b => b.type === "mcp_tool_result") || [];
      let parsed = [];
      for (const r of toolResults) {
        const text = r.content?.[0]?.text || "";
        try { parsed = JSON.parse(text); } catch {
          const lines = text.split("\n").filter(l => l.includes("://") || l.match(/\d+\./));
          parsed = lines.slice(0, 8).map((l, i) => ({ id: `f${i}`, name: l.replace(/^\d+\.\s*/, "").trim(), mimeType: "application/octet-stream", webViewLink: "#" }));
        }
        if (parsed.length) break;
      }
      if (!parsed.length) {
        const textBlocks = data.content?.filter(b => b.type === "text") || [];
        const combined = textBlocks.map(b => b.text).join("\n");
        const lines = combined.split("\n").filter(l => l.match(/^\d+[\.\)]/));
        parsed = lines.slice(0, 8).map((l, i) => ({ id: `f${i}`, name: l.replace(/^\d+[\.\)]\s*/, "").trim(), mimeType: "text/plain", webViewLink: "#" }));
      }
      setFiles(parsed);
    } catch (e) {
      setError("Could not connect to Google Drive. Make sure it's connected in Claude settings.");
    }
    setLoading(false);
    setSearching(false);
  };

  useEffect(() => { fetchFiles(); }, []);

  const iconFor = (mime = "") => {
    if (mime.includes("document")) return "📄";
    if (mime.includes("spreadsheet")) return "📊";
    if (mime.includes("presentation")) return "📋";
    if (mime.includes("pdf")) return "📕";
    if (mime.includes("image")) return "🖼️";
    if (mime.includes("folder")) return "📁";
    return "📎";
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", backdropFilter: "blur(4px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", borderRadius: 20, width: 480, maxHeight: "80vh", display: "flex", flexDirection: "column", boxShadow: "0 32px 80px rgba(0,0,0,0.25)", overflow: "hidden" }}>
        <div style={{ padding: "24px 24px 16px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 22 }}>☁️</span>
              <span style={{ fontFamily: "'Crimson Pro', Georgia, serif", fontSize: 20, fontWeight: 700, color: "#0f172a" }}>Google Drive</span>
            </div>
            <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#94a3b8", lineHeight: 1 }}>✕</button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && fetchFiles(query)}
              placeholder="Search files..."
              style={{ flex: 1, padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, fontFamily: "inherit", outline: "none" }}
            />
            <button onClick={() => fetchFiles(query)} style={{ padding: "10px 16px", background: "#6366f1", color: "#fff", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 14, fontWeight: 600 }}>
              {searching ? "…" : "Search"}
            </button>
          </div>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px" }}>
          {loading && <div style={{ textAlign: "center", padding: 40, color: "#94a3b8", fontFamily: "inherit" }}>Loading your files…</div>}
          {error && <div style={{ padding: 20, color: "#ef4444", fontSize: 14, textAlign: "center" }}>{error}</div>}
          {!loading && !error && files.map(f => (
            <button key={f.id} onClick={() => onSelect(f)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 12px", border: "none", background: "none", borderRadius: 10, cursor: "pointer", textAlign: "left", transition: "background 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"}
              onMouseLeave={e => e.currentTarget.style.background = "none"}>
              <span style={{ fontSize: 24 }}>{iconFor(f.mimeType)}</span>
              <span style={{ fontSize: 14, color: "#1e293b", fontFamily: "inherit", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
            </button>
          ))}
          {!loading && !error && files.length === 0 && (
            <div style={{ textAlign: "center", padding: 40, color: "#94a3b8", fontSize: 14 }}>No files found</div>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskModal({ task, onSave, onClose, onDelete }) {
  const [form, setForm] = useState(task || { title: "", priority: "none", category: "Personal", due: "", notes: "", driveFiles: [], done: false });
  const [showDrive, setShowDrive] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleDriveSelect = (file) => {
    setForm(f => ({ ...f, driveFiles: [...(f.driveFiles || []), { id: file.id, name: file.name, link: file.webViewLink }] }));
    setShowDrive(false);
  };

  const removeFile = (id) => setForm(f => ({ ...f, driveFiles: f.driveFiles.filter(x => x.id !== id) }));

  return (
    <>
      {showDrive && <DriveFilePicker onSelect={handleDriveSelect} onClose={() => setShowDrive(false)} />}
      <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", backdropFilter: "blur(4px)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ background: "#fff", borderRadius: 24, width: 540, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 32px 80px rgba(0,0,0,0.2)", padding: "32px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
            <span style={{ fontFamily: "'Crimson Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#0f172a" }}>{task ? "Edit Task" : "New Task"}</span>
            <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#94a3b8" }}>✕</button>
          </div>

          <label style={labelStyle}>Task Title</label>
          <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="What needs to be done?" style={inputStyle} autoFocus />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 20 }}>
            <div>
              <label style={labelStyle}>Priority</label>
              <select value={form.priority} onChange={e => set("priority", e.target.value)} style={inputStyle}>
                {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Category</label>
              <select value={form.category} onChange={e => set("category", e.target.value)} style={inputStyle}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <label style={labelStyle}>Due Date</label>
            <input type="date" value={form.due} onChange={e => set("due", e.target.value)} style={inputStyle} />
          </div>

          <div style={{ marginTop: 20 }}>
            <label style={labelStyle}>Notes</label>
            <textarea value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Add notes or details…" rows={3} style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} />
          </div>

          <div style={{ marginTop: 20 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>Google Drive Files</label>
              <button onClick={() => setShowDrive(true)} style={{ fontSize: 13, color: "#6366f1", background: "none", border: "1.5px solid #6366f1", borderRadius: 8, padding: "5px 12px", cursor: "pointer", fontWeight: 600, fontFamily: "inherit" }}>
                ☁️ Attach
              </button>
            </div>
            {(form.driveFiles || []).map(f => (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#f8fafc", borderRadius: 8, marginBottom: 6 }}>
                <span>📎</span>
                <a href={f.link} target="_blank" rel="noreferrer" style={{ flex: 1, fontSize: 13, color: "#6366f1", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</a>
                <button onClick={() => removeFile(f.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", fontSize: 16 }}>×</button>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
            {task && <button onClick={() => onDelete(task.id)} style={{ padding: "12px 20px", background: "#fef2f2", color: "#ef4444", border: "none", borderRadius: 12, cursor: "pointer", fontWeight: 600, fontSize: 14, fontFamily: "inherit" }}>Delete</button>}
            <div style={{ flex: 1 }} />
            <button onClick={onClose} style={{ padding: "12px 20px", background: "#f1f5f9", color: "#64748b", border: "none", borderRadius: 12, cursor: "pointer", fontWeight: 600, fontSize: 14, fontFamily: "inherit" }}>Cancel</button>
            <button onClick={() => onSave(form)} disabled={!form.title.trim()} style={{ padding: "12px 24px", background: form.title.trim() ? "#6366f1" : "#e2e8f0", color: form.title.trim() ? "#fff" : "#94a3b8", border: "none", borderRadius: 12, cursor: form.title.trim() ? "pointer" : "default", fontWeight: 700, fontSize: 14, fontFamily: "inherit" }}>
              {task ? "Save Changes" : "Add Task"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

const labelStyle = { display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, fontFamily: "inherit" };
const inputStyle = { width: "100%", padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, fontFamily: "inherit", color: "#1e293b", background: "#fff", outline: "none", boxSizing: "border-box", transition: "border-color 0.15s" };

function TaskItem({ task, onToggle, onClick }) {
  const p = PRIORITIES[task.priority] || PRIORITIES.none;
  const isOverdue = task.due && !task.done && new Date(task.due) < new Date(new Date().toDateString());
  return (
    <div onClick={() => onClick(task)} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "14px 18px", borderRadius: 14, background: task.done ? "#f8fafc" : "#fff", border: "1.5px solid", borderColor: task.done ? "#f1f5f9" : "#e8edf5", marginBottom: 8, cursor: "pointer", transition: "all 0.15s", boxShadow: task.done ? "none" : "0 1px 4px rgba(0,0,0,0.04)" }}
      onMouseEnter={e => { if (!task.done) e.currentTarget.style.boxShadow = "0 4px 16px rgba(99,102,241,0.12)"; e.currentTarget.style.borderColor = "#c7d2fe"; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = task.done ? "none" : "0 1px 4px rgba(0,0,0,0.04)"; e.currentTarget.style.borderColor = task.done ? "#f1f5f9" : "#e8edf5"; }}>
      <button onClick={e => { e.stopPropagation(); onToggle(task.id); }} style={{ width: 22, height: 22, borderRadius: 6, border: `2px solid ${task.done ? "#6366f1" : "#cbd5e1"}`, background: task.done ? "#6366f1" : "transparent", cursor: "pointer", flexShrink: 0, marginTop: 2, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
        {task.done && <span style={{ color: "#fff", fontSize: 12, lineHeight: 1 }}>✓</span>}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: task.done ? "#94a3b8" : "#1e293b", textDecoration: task.done ? "line-through" : "none", fontFamily: "inherit", marginBottom: 4 }}>{task.title}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {task.priority !== "none" && <span style={{ fontSize: 11, fontWeight: 700, color: p.color, background: p.bg, padding: "2px 8px", borderRadius: 20 }}>{p.label}</span>}
          <span style={{ fontSize: 11, color: "#94a3b8", background: "#f1f5f9", padding: "2px 8px", borderRadius: 20 }}>{task.category}</span>
          {task.due && <span style={{ fontSize: 11, color: isOverdue ? "#ef4444" : "#64748b", background: isOverdue ? "#fef2f2" : "#f1f5f9", padding: "2px 8px", borderRadius: 20, fontWeight: isOverdue ? 700 : 400 }}>
            {isOverdue ? "⚠ " : "📅 "}{new Date(task.due + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>}
          {(task.driveFiles || []).length > 0 && <span style={{ fontSize: 11, color: "#6366f1", background: "#eef2ff", padding: "2px 8px", borderRadius: 20 }}>☁️ {task.driveFiles.length} file{task.driveFiles.length > 1 ? "s" : ""}</span>}
        </div>
        {task.notes && <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.notes}</div>}
      </div>
    </div>
  );
}

export default function TaskFlow() {
  const [tasks, setTasks] = useState(() => {
    try { const s = localStorage.getItem("taskflow_tasks"); return s ? JSON.parse(s) : initialTasks; } catch { return initialTasks; }
  });
  const [modal, setModal] = useState(null); // null | "new" | task object
  const [filter, setFilter] = useState("all"); // all | today | overdue | done
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("created");

  useEffect(() => {
    try { localStorage.setItem("taskflow_tasks", JSON.stringify(tasks)); } catch {}
  }, [tasks]);

  const saveTask = (form) => {
    if (modal === "new") {
      setTasks(t => [{ ...form, id: Date.now(), createdAt: Date.now() }, ...t]);
    } else {
      setTasks(t => t.map(x => x.id === modal.id ? { ...x, ...form } : x));
    }
    setModal(null);
  };

  const deleteTask = (id) => {
    setTasks(t => t.filter(x => x.id !== id));
    setModal(null);
  };

  const toggleDone = (id) => setTasks(t => t.map(x => x.id === id ? { ...x, done: !x.done } : x));

  const today = new Date().toISOString().split("T")[0];

  const filtered = tasks.filter(t => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
    if (filter === "today") return t.due === today && !t.done;
    if (filter === "overdue") return t.due && t.due < today && !t.done;
    if (filter === "done") return t.done;
    if (filter === "all") return !t.done;
    return true;
  }).sort((a, b) => {
    if (sortBy === "priority") { const o = { high: 0, medium: 1, low: 2, none: 3 }; return o[a.priority] - o[b.priority]; }
    if (sortBy === "due") return (a.due || "9999") < (b.due || "9999") ? -1 : 1;
    return b.createdAt - a.createdAt;
  });

  const counts = {
    all: tasks.filter(t => !t.done).length,
    today: tasks.filter(t => t.due === today && !t.done).length,
    overdue: tasks.filter(t => t.due && t.due < today && !t.done).length,
    done: tasks.filter(t => t.done).length,
  };

  const navItems = [
    { key: "all", label: "All Tasks", icon: "◈" },
    { key: "today", label: "Today", icon: "☀" },
    { key: "overdue", label: "Overdue", icon: "⚑" },
    { key: "done", label: "Completed", icon: "✓" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;600;700&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'DM Sans', sans-serif; background: #f0f4ff; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }
      `}</style>
      <div style={{ minHeight: "100vh", display: "flex", fontFamily: "'DM Sans', sans-serif", background: "linear-gradient(135deg, #eef2ff 0%, #f0f9ff 50%, #fdf4ff 100%)" }}>

        {/* Sidebar */}
        <div style={{ width: 260, background: "#fff", borderRight: "1px solid #e8edf5", padding: "32px 20px", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh", overflowY: "auto" }}>
          <div style={{ marginBottom: 36 }}>
            <div style={{ fontFamily: "'Crimson Pro', Georgia, serif", fontSize: 28, fontWeight: 700, color: "#1e293b", letterSpacing: "-0.5px" }}>TaskFlow</div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>Connected to Google Drive ☁️</div>
          </div>

          <button onClick={() => setModal("new")} style={{ width: "100%", padding: "13px", background: "#6366f1", color: "#fff", border: "none", borderRadius: 14, cursor: "pointer", fontSize: 15, fontWeight: 700, fontFamily: "inherit", marginBottom: 28, boxShadow: "0 4px 16px rgba(99,102,241,0.3)", transition: "all 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.background = "#4f46e5"}
            onMouseLeave={e => e.currentTarget.style.background = "#6366f1"}>
            + Add Task
          </button>

          <div style={{ marginBottom: 8 }}>
            {navItems.map(n => (
              <button key={n.key} onClick={() => setFilter(n.key)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 14px", background: filter === n.key ? "#eef2ff" : "none", color: filter === n.key ? "#6366f1" : "#64748b", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 14, fontWeight: filter === n.key ? 700 : 500, fontFamily: "inherit", marginBottom: 4, transition: "all 0.15s" }}>
                <span><span style={{ marginRight: 10 }}>{n.icon}</span>{n.label}</span>
                {counts[n.key] > 0 && <span style={{ fontSize: 12, background: filter === n.key ? "#6366f1" : "#f1f5f9", color: filter === n.key ? "#fff" : "#64748b", padding: "2px 8px", borderRadius: 20, fontWeight: 700 }}>{counts[n.key]}</span>}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 24, borderTop: "1px solid #f1f5f9", paddingTop: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10, paddingLeft: 14 }}>Categories</div>
            {["all", ...CATEGORIES].map(c => (
              <button key={c} onClick={() => setCategoryFilter(c)} style={{ width: "100%", textAlign: "left", padding: "9px 14px", background: categoryFilter === c ? "#f8fafc" : "none", color: categoryFilter === c ? "#1e293b" : "#64748b", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: categoryFilter === c ? 600 : 400, fontFamily: "inherit", marginBottom: 2 }}>
                {c === "all" ? "All Categories" : c}
              </button>
            ))}
          </div>

          <div style={{ marginTop: "auto", paddingTop: 20, fontSize: 12, color: "#cbd5e1", textAlign: "center" }}>
            {tasks.filter(t => t.done).length} of {tasks.length} tasks complete
          </div>
        </div>

        {/* Main */}
        <div style={{ flex: 1, padding: "40px 48px", overflowY: "auto" }}>
          <div style={{ maxWidth: 720, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
              <div style={{ flex: 1, position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", fontSize: 16 }}>⌕</span>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…" style={{ ...inputStyle, paddingLeft: 40, background: "#fff" }} />
              </div>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, fontFamily: "inherit", color: "#64748b", background: "#fff", cursor: "pointer", outline: "none" }}>
                <option value="created">Newest first</option>
                <option value="priority">By priority</option>
                <option value="due">By due date</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <h1 style={{ fontFamily: "'Crimson Pro', Georgia, serif", fontSize: 32, fontWeight: 700, color: "#0f172a", letterSpacing: "-0.5px" }}>
                  {navItems.find(n => n.key === filter)?.label || "Tasks"}
                </h1>
                <div style={{ fontSize: 14, color: "#94a3b8", marginTop: 2 }}>{filtered.length} task{filtered.length !== 1 ? "s" : ""}</div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "80px 0", color: "#cbd5e1" }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>{filter === "done" ? "🎉" : "✦"}</div>
                <div style={{ fontSize: 18, fontWeight: 600, color: "#94a3b8", fontFamily: "'Crimson Pro', serif" }}>
                  {filter === "done" ? "No completed tasks yet" : "All clear here!"}
                </div>
                <div style={{ fontSize: 14, marginTop: 8 }}>
                  {filter === "all" ? "Add a task to get started" : filter === "overdue" ? "You're on top of everything" : ""}
                </div>
              </div>
            ) : (
              filtered.map(t => <TaskItem key={t.id} task={t} onToggle={toggleDone} onClick={setModal} />)
            )}
          </div>
        </div>
      </div>

      {modal && (
        <TaskModal
          task={modal === "new" ? null : modal}
          onSave={saveTask}
          onClose={() => setModal(null)}
          onDelete={deleteTask}
        />
      )}
    </>
  );
}