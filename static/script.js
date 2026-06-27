/* ══════════════════════════════════════════════════════════════
   UniPortal — Dashboard Frontend Logic
   ══════════════════════════════════════════════════════════════ */

const API = "/students";

// ── DOM ────────────────────────────────────────────────────────
const form          = document.getElementById("student-form");
const studentIdEl   = document.getElementById("student-id");
const nameInput     = document.getElementById("student-name");
const emailInput    = document.getElementById("student-email");
const formTitleText = document.getElementById("form-title-text");
const submitBtn     = document.getElementById("submit-btn");
const submitText    = document.getElementById("submit-btn-text");
const submitIcon    = document.getElementById("submit-icon");
const cancelBtn     = document.getElementById("cancel-btn");
const tbody         = document.getElementById("students-tbody");
const panelCount    = document.getElementById("panel-count");
const sidebarCount  = document.getElementById("sidebar-count");
const emptyState    = document.getElementById("empty-state");
const tableWrap     = document.getElementById("table-wrap");
const refreshBtn    = document.getElementById("refresh-btn");
const toastBox      = document.getElementById("toast-container");
const searchInput   = document.getElementById("search-input");

// Stat elements
const statTotal   = document.getElementById("stat-total-val");
const statNew     = document.getElementById("stat-new-val");
const statRate    = document.getElementById("stat-rate-val");
const statDomains = document.getElementById("stat-domains-val");

// Sidebar mobile
const sidebar        = document.getElementById("sidebar");
const mobileToggle   = document.getElementById("mobile-toggle");
const sidebarOverlay = document.getElementById("sidebar-overlay");

// Session tracking
let sessionCreated = 0;
let allStudents = [];


// ── Avatar Color Generator ────────────────────────────────────
const avatarColors = [
    "linear-gradient(135deg, #6366f1, #8b5cf6)",
    "linear-gradient(135deg, #059669, #10b981)",
    "linear-gradient(135deg, #ea580c, #f97316)",
    "linear-gradient(135deg, #0891b2, #06b6d4)",
    "linear-gradient(135deg, #dc2626, #ef4444)",
    "linear-gradient(135deg, #7c3aed, #a855f7)",
    "linear-gradient(135deg, #ca8a04, #eab308)",
    "linear-gradient(135deg, #2563eb, #3b82f6)",
];

function getAvatarColor(id) {
    return avatarColors[id % avatarColors.length];
}

function getInitials(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
}


// ── Toast Notifications ───────────────────────────────────────
function showToast(message, type = "info") {
    const icons = { success: "✓", error: "✕", info: "ℹ" };
    const toast = document.createElement("div");
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
        <span class="toast__icon">${icons[type] || "ℹ"}</span>
        <span>${message}</span>
    `;
    toastBox.appendChild(toast);
    setTimeout(() => {
        toast.classList.add("removing");
        toast.addEventListener("animationend", () => toast.remove());
    }, 3200);
}


// ── Statistics ────────────────────────────────────────────────
function updateStats(students) {
    const total = students.length;
    statTotal.textContent = total;
    statNew.textContent = sessionCreated;
    statRate.textContent = total > 0 ? `${Math.min(100, Math.round((sessionCreated / Math.max(total, 1)) * 100))}%` : "0%";

    // Unique email domains
    const domains = new Set(students.map(s => {
        const parts = s.email.split("@");
        return parts.length > 1 ? parts[1].toLowerCase() : "";
    }).filter(Boolean));
    statDomains.textContent = domains.size;
}


// ── Render Table ──────────────────────────────────────────────
function renderTable(students) {
    panelCount.textContent = students.length;
    sidebarCount.textContent = students.length;

    if (students.length === 0) {
        emptyState.style.display = "block";
        tableWrap.style.display = "none";
        return;
    }

    emptyState.style.display = "none";
    tableWrap.style.display = "block";

    tbody.innerHTML = students
        .map((s, i) => `
            <tr style="animation-delay:${i * 0.04}s">
                <td class="td-id">${s.id}</td>
                <td>
                    <div class="student-cell">
                        <div class="student-avatar" style="background:${getAvatarColor(s.id)}">${getInitials(s.name)}</div>
                        <span class="student-name">${escapeHtml(s.name)}</span>
                    </div>
                </td>
                <td class="td-email">${escapeHtml(s.email)}</td>
                <td class="td-actions">
                    <button class="btn btn--action btn--edit" onclick="startEdit(${s.id}, '${escapeAttr(s.name)}', '${escapeAttr(s.email)}')" title="Edit">
                        ✎ Edit
                    </button>
                    <button class="btn btn--action btn--delete" onclick="deleteStudent(${s.id})" title="Delete">
                        ✕ Delete
                    </button>
                </td>
            </tr>
        `)
        .join("");
}

function escapeHtml(text) {
    const el = document.createElement("span");
    el.textContent = text;
    return el.innerHTML;
}

function escapeAttr(text) {
    return text.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;");
}


// ── Fetch Students (READ) ────────────────────────────────────
async function fetchStudents() {
    refreshBtn.classList.add("spin");
    try {
        const res = await fetch(API);
        if (!res.ok) throw new Error("Failed to fetch students");
        allStudents = await res.json();
        renderTable(allStudents);
        updateStats(allStudents);
        applySearch();
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        setTimeout(() => refreshBtn.classList.remove("spin"), 500);
    }
}


// ── Create / Update ──────────────────────────────────────────
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name  = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!name || !email) {
        showToast("Please fill in all fields", "error");
        return;
    }

    const editingId = studentIdEl.value;
    const isEditing = editingId !== "";
    const url    = isEditing ? `${API}/${editingId}` : API;
    const method = isEditing ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email }),
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || "Operation failed");
        }

        if (!isEditing) sessionCreated++;
        showToast(isEditing ? "Student updated successfully" : "Student enrolled successfully", "success");
        resetForm();
        fetchStudents();
    } catch (err) {
        showToast(err.message, "error");
    }
});


// ── Edit Mode ────────────────────────────────────────────────
function startEdit(id, name, email) {
    studentIdEl.value = id;
    nameInput.value   = name;
    emailInput.value  = email;

    formTitleText.textContent = "Update Student";
    submitText.textContent = "Update Student";
    submitIcon.innerHTML = '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>';
    cancelBtn.style.display = "inline-flex";

    document.getElementById("form-panel").scrollIntoView({ behavior: "smooth" });
    nameInput.focus();
}

function cancelEdit() { resetForm(); }

function resetForm() {
    form.reset();
    studentIdEl.value = "";
    formTitleText.textContent = "Enroll New Student";
    submitText.textContent = "Enroll Student";
    submitIcon.innerHTML = '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>';
    cancelBtn.style.display = "none";
}


// ── Delete ────────────────────────────────────────────────────
async function deleteStudent(id) {
    if (!confirm("Are you sure you want to remove this student?")) return;

    try {
        const res = await fetch(`${API}/${id}`, { method: "DELETE" });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || "Delete failed");
        }
        showToast("Student removed successfully", "success");
        if (studentIdEl.value == id) resetForm();
        fetchStudents();
    } catch (err) {
        showToast(err.message, "error");
    }
}


// ── Search ────────────────────────────────────────────────────
function applySearch() {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
        renderTable(allStudents);
        return;
    }
    const filtered = allStudents.filter(
        s => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
    renderTable(filtered);
}

searchInput.addEventListener("input", applySearch);


// ── Mobile Sidebar ────────────────────────────────────────────
mobileToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("show");
});

sidebarOverlay.addEventListener("click", () => {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("show");
});


// ── Init ──────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", fetchStudents);
