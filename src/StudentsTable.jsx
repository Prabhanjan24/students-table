import { useState, useEffect, useRef } from "react";

const INITIAL_STUDENTS = [
  { id: 1, name: "Aisha Patel", email: "aisha.patel@uni.edu", age: 21 },
  { id: 2, name: "Marcus Chen", email: "marcus.chen@uni.edu", age: 23 },
  { id: 3, name: "Priya Nair", email: "priya.nair@uni.edu", age: 20 },
  { id: 4, name: "Jordan Lee", email: "jordan.lee@uni.edu", age: 22 },
  { id: 5, name: "Sofia Rossi", email: "sofia.rossi@uni.edu", age: 24 },
];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = { name: "", email: "", age: "" };

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.email.trim()) errors.email = "Email is required";
  else if (!emailRegex.test(form.email)) errors.email = "Enter a valid email";
  if (!form.age) errors.age = "Age is required";
  else if (isNaN(form.age) || +form.age < 1 || +form.age > 120)
    errors.age = "Enter a valid age (1–120)";
  return errors;
}

function exportToExcel(rows) {
  const headers = ["Name", "Email", "Age"];
  const csvRows = [
    headers.join(","),
    ...rows.map((s) => [s.name, s.email, s.age].join(",")),
  ];
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "students.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function StudentsTable() {
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'delete'
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [sortField, setSortField] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const nextId = useRef(INITIAL_STUDENTS.length + 1);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const simulateLoading = (fn) => {
    setLoading(true);
    setTimeout(() => {
      fn();
      setLoading(false);
    }, 700);
  };

  const filtered = students
    .filter(
      (s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase()) ||
        String(s.age).includes(search)
    )
    .sort((a, b) => {
      if (!sortField) return 0;
      const va = sortField === "age" ? +a[sortField] : a[sortField].toLowerCase();
      const vb = sortField === "age" ? +b[sortField] : b[sortField].toLowerCase();
      return sortDir === "asc" ? (va > vb ? 1 : -1) : va < vb ? 1 : -1;
    });

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setEditId(null);
    setModal("add");
  };

  const openEdit = (s) => {
    setForm({ name: s.name, email: s.email, age: String(s.age) });
    setErrors({});
    setEditId(s.id);
    setModal("edit");
  };

  const openDelete = (id) => {
    setDeleteId(id);
    setModal("delete");
  };

  const closeModal = () => {
    setModal(null);
    setForm(EMPTY_FORM);
    setErrors({});
  };

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("asc"); }
  };

  const handleSubmit = () => {
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    simulateLoading(() => {
      if (modal === "add") {
        setStudents((prev) => [
          ...prev,
          { id: nextId.current++, name: form.name.trim(), email: form.email.trim(), age: +form.age },
        ]);
        showToast("Student added successfully!");
      } else {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === editId ? { ...s, name: form.name.trim(), email: form.email.trim(), age: +form.age } : s
          )
        );
        showToast("Student updated successfully!");
      }
      closeModal();
    });
  };

  const handleDelete = () => {
    simulateLoading(() => {
      setStudents((prev) => prev.filter((s) => s.id !== deleteId));
      showToast("Student deleted.", "error");
      closeModal();
    });
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span style={{ opacity: 0.3 }}>⇅</span>;
    return <span>{sortDir === "asc" ? "↑" : "↓"}</span>;
  };

  return (
    <div style={styles.root}>
      <style>{css}</style>

      {/* Toast */}
      {toast && (
        <div style={{ ...styles.toast, background: toast.type === "error" ? "#ef4444" : "#10b981" }}>
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={styles.header}>
        <div>
          <div style={styles.badge}>Academic Registry</div>
          <h1 style={styles.title}>Students <span style={styles.accent}>Directory</span></h1>
          <p style={styles.subtitle}>{students.length} enrolled students · manage with precision</p>
        </div>
        <button onClick={openAdd} style={styles.addBtn} className="add-btn">
          <span style={{ fontSize: 18 }}>＋</span> Add Student
        </button>
      </div>

      {/* Toolbar */}
      <div style={styles.toolbar}>
        <div style={styles.searchWrap}>
          <span style={styles.searchIcon}>⌕</span>
          <input
            style={styles.search}
            placeholder="Search by name, email or age…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")} style={styles.clearBtn}>✕</button>
          )}
        </div>
        <button
          onClick={() => exportToExcel(filtered)}
          style={styles.exportBtn}
          className="export-btn"
          title="Download CSV"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Stats */}
      <div style={styles.statsRow}>
        {[
          { label: "Total", val: students.length, color: "#6366f1" },
          { label: "Showing", val: filtered.length, color: "#10b981" },
          { label: "Avg Age", val: students.length ? (students.reduce((a, s) => a + s.age, 0) / students.length).toFixed(1) : "—", color: "#f59e0b" },
        ].map((s) => (
          <div key={s.label} style={styles.statCard}>
            <div style={{ ...styles.statVal, color: s.color }}>{s.val}</div>
            <div style={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={styles.tableWrap}>
        {loading ? (
          <div style={styles.loadingWrap}>
            <div className="spinner" />
            <p style={{ color: "#94a3b8", marginTop: 16 }}>Processing…</p>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {[["name", "Name"], ["email", "Email"], ["age", "Age"]].map(([f, label]) => (
                  <th key={f} style={styles.th} onClick={() => handleSort(f)} className="th-sort">
                    {label} <SortIcon field={f} />
                  </th>
                ))}
                <th style={{ ...styles.th, textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} style={styles.empty}>
                    <div style={{ fontSize: 40 }}>🎓</div>
                    <div>No students found</div>
                  </td>
                </tr>
              ) : (
                filtered.map((s, i) => (
                  <tr key={s.id} style={styles.tr} className="table-row">
                    <td style={styles.td}>
                      <div style={styles.nameCell}>
                        <div style={{ ...styles.avatar, background: avatarColor(s.name) }}>
                          {s.name[0].toUpperCase()}
                        </div>
                        <span style={styles.nameText}>{s.name}</span>
                      </div>
                    </td>
                    <td style={styles.td}><span style={styles.email}>{s.email}</span></td>
                    <td style={styles.td}><span style={styles.ageBadge}>{s.age}</span></td>
                    <td style={{ ...styles.td, textAlign: "center" }}>
                      <button onClick={() => openEdit(s)} style={styles.editBtn} className="action-btn">Edit</button>
                      <button onClick={() => openDelete(s.id)} style={styles.deleteBtn} className="action-btn">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(modal === "add" || modal === "edit") && (
        <div style={styles.overlay} onClick={closeModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>{modal === "add" ? "Add New Student" : "Edit Student"}</h2>
              <button onClick={closeModal} style={styles.closeBtn}>✕</button>
            </div>
            <div style={styles.modalBody}>
              {[
                { key: "name", label: "Full Name", type: "text", placeholder: "e.g. Aisha Patel" },
                { key: "email", label: "Email Address", type: "email", placeholder: "e.g. aisha@uni.edu" },
                { key: "age", label: "Age", type: "number", placeholder: "e.g. 21" },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key} style={styles.field}>
                  <label style={styles.label}>{label} <span style={{ color: "#ef4444" }}>*</span></label>
                  <input
                    type={type}
                    style={{ ...styles.input, ...(errors[key] ? styles.inputError : {}) }}
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, [key]: e.target.value }));
                      if (errors[key]) setErrors((err) => { const n = { ...err }; delete n[key]; return n; });
                    }}
                    min={type === "number" ? 1 : undefined}
                    max={type === "number" ? 120 : undefined}
                    className="form-input"
                  />
                  {errors[key] && <span style={styles.errMsg}>{errors[key]}</span>}
                </div>
              ))}
            </div>
            <div style={styles.modalFooter}>
              <button onClick={closeModal} style={styles.cancelBtn} className="cancel-btn">Cancel</button>
              <button onClick={handleSubmit} style={styles.submitBtn} className="submit-btn">
                {modal === "add" ? "Add Student" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {modal === "delete" && (
        <div style={styles.overlay} onClick={closeModal}>
          <div style={{ ...styles.modal, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div style={styles.deleteIcon}>⚠️</div>
            <h2 style={{ ...styles.modalTitle, textAlign: "center", marginBottom: 8 }}>Confirm Deletion</h2>
            <p style={styles.deleteMsg}>
              This will permanently remove the student record. This action cannot be undone.
            </p>
            <div style={{ ...styles.modalFooter, justifyContent: "center" }}>
              <button onClick={closeModal} style={styles.cancelBtn} className="cancel-btn">Cancel</button>
              <button onClick={handleDelete} style={{ ...styles.submitBtn, background: "#ef4444" }} className="submit-btn">
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const avatarColor = (name) => {
  const colors = ["#6366f1","#10b981","#f59e0b","#ec4899","#14b8a6","#8b5cf6","#f97316"];
  return colors[name.charCodeAt(0) % colors.length];
};

const styles = {
  root: { minHeight: "100vh", background: "#0f172a", fontFamily: "'DM Sans', 'Segoe UI', sans-serif", padding: "32px 24px", color: "#e2e8f0" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32, flexWrap: "wrap", gap: 16 },
  badge: { display: "inline-block", background: "rgba(99,102,241,0.15)", color: "#818cf8", fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", padding: "4px 12px", borderRadius: 20, border: "1px solid rgba(99,102,241,0.3)", marginBottom: 12 },
  title: { fontSize: 36, fontWeight: 800, margin: 0, letterSpacing: -1, color: "#f1f5f9" },
  accent: { color: "#6366f1" },
  subtitle: { color: "#64748b", fontSize: 14, marginTop: 6 },
  addBtn: { background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "#fff", border: "none", borderRadius: 12, padding: "12px 24px", fontSize: 15, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 4px 24px rgba(99,102,241,0.4)" },
  toolbar: { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" },
  searchWrap: { flex: 1, position: "relative", minWidth: 200 },
  searchIcon: { position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 20, color: "#64748b" },
  search: { width: "100%", padding: "12px 44px", background: "#1e293b", border: "1px solid #334155", borderRadius: 12, color: "#e2e8f0", fontSize: 14, outline: "none", boxSizing: "border-box" },
  clearBtn: { position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 14 },
  exportBtn: { background: "#1e293b", border: "1px solid #334155", color: "#94a3b8", borderRadius: 12, padding: "12px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  statsRow: { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" },
  statCard: { background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: "16px 24px", minWidth: 100, flex: 1 },
  statVal: { fontSize: 28, fontWeight: 800, lineHeight: 1 },
  statLabel: { color: "#64748b", fontSize: 12, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase", marginTop: 4 },
  tableWrap: { background: "#1e293b", border: "1px solid #334155", borderRadius: 16, overflow: "hidden" },
  loadingWrap: { display: "flex", flexDirection: "column", alignItems: "center", padding: "64px 0" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { padding: "14px 20px", textAlign: "left", background: "#0f172a", color: "#64748b", fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", borderBottom: "1px solid #334155", cursor: "pointer", userSelect: "none" },
  tr: { borderBottom: "1px solid #1e293b", transition: "background 0.15s" },
  td: { padding: "14px 20px", fontSize: 14, color: "#cbd5e1" },
  nameCell: { display: "flex", alignItems: "center", gap: 12 },
  avatar: { width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 800, color: "#fff", flexShrink: 0 },
  nameText: { fontWeight: 600, color: "#f1f5f9" },
  email: { color: "#94a3b8", fontFamily: "monospace", fontSize: 13 },
  ageBadge: { background: "rgba(99,102,241,0.15)", color: "#818cf8", padding: "4px 12px", borderRadius: 20, fontSize: 13, fontWeight: 700 },
  editBtn: { background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#10b981", borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", marginRight: 8 },
  deleteBtn: { background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  empty: { textAlign: "center", padding: "60px 20px", color: "#475569", fontSize: 15 },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 },
  modal: { background: "#1e293b", border: "1px solid #334155", borderRadius: 20, width: "100%", maxWidth: 500, boxShadow: "0 24px 64px rgba(0,0,0,0.6)" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "24px 28px 0" },
  modalTitle: { fontSize: 22, fontWeight: 800, color: "#f1f5f9", margin: 0 },
  closeBtn: { background: "none", border: "none", color: "#64748b", fontSize: 20, cursor: "pointer", lineHeight: 1 },
  modalBody: { padding: "20px 28px" },
  field: { marginBottom: 18 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#94a3b8", marginBottom: 6, letterSpacing: 0.4 },
  input: { width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 10, padding: "11px 14px", color: "#f1f5f9", fontSize: 14, outline: "none", boxSizing: "border-box", transition: "border 0.2s" },
  inputError: { borderColor: "#ef4444" },
  errMsg: { color: "#ef4444", fontSize: 12, marginTop: 4, display: "block" },
  modalFooter: { padding: "0 28px 28px", display: "flex", gap: 10, justifyContent: "flex-end" },
  cancelBtn: { background: "#0f172a", border: "1px solid #334155", color: "#94a3b8", borderRadius: 10, padding: "11px 22px", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  submitBtn: { background: "linear-gradient(135deg,#6366f1,#8b5cf6)", border: "none", color: "#fff", borderRadius: 10, padding: "11px 22px", fontSize: 14, fontWeight: 700, cursor: "pointer" },
  deleteIcon: { textAlign: "center", fontSize: 48, paddingTop: 28, paddingBottom: 8 },
  deleteMsg: { textAlign: "center", color: "#94a3b8", fontSize: 14, padding: "0 28px 20px", lineHeight: 1.6 },
  toast: { position: "fixed", top: 24, right: 24, color: "#fff", fontWeight: 700, fontSize: 14, padding: "14px 22px", borderRadius: 12, zIndex: 2000, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", animation: "slideIn 0.3s ease" },
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap');
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0f172a; }
.add-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 32px rgba(99,102,241,0.5) !important; }
.add-btn:active { transform: translateY(0); }
.export-btn:hover { background: #334155 !important; color: #e2e8f0 !important; }
.table-row:hover { background: rgba(255,255,255,0.03) !important; }
.th-sort:hover { color: #e2e8f0 !important; }
.action-btn:hover { transform: scale(1.05); }
.form-input:focus { border-color: #6366f1 !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.15); }
.cancel-btn:hover { background: #1e293b !important; color: #e2e8f0 !important; }
.submit-btn:hover { opacity: 0.9; transform: translateY(-1px); }
.spinner { width: 40px; height: 40px; border: 3px solid #334155; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes slideIn { from { transform: translateX(40px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: #0f172a; } ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
input[type=number]::-webkit-inner-spin-button { opacity: 0.5; }
`;
