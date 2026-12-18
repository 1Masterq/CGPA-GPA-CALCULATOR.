const subjectsEl = document.getElementById("subjects");
const subjectCountEl = document.getElementById("subject-count");
const addBtn = document.getElementById("add-subject");
const removeBtn = document.getElementById("remove-subject");
const resetBtn = document.getElementById("reset-btn");
const calculateBtn = document.getElementById("calculate");
const outputEl = document.getElementById("output");
const errorEl = document.getElementById("form-error");
const prevCgpaEl = document.getElementById("prev-cgpa");
const prevCreditsEl = document.getElementById("prev-credits");
const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");

const gradeOptions = [
  { label: "A  (70–100) · 5", value: 5 },
  { label: "B  (60–69) · 4", value: 4 },
  { label: "C  (50–59) · 3", value: 3 },
  { label: "D  (45–49) · 2", value: 2 },
  { label: "E  (40–44) · 1", value: 1 },
  { label: "F  (0–39) · 0", value: 0 }
];

/* ===== THEME TOGGLE ===== */
function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  themeToggle.checked = isDark;
  themeLabel.textContent = isDark ? "Dark" : "Light";
}

const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark") {
  applyTheme(true);
} else if (savedTheme === "light") {
  applyTheme(false);
} else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
  applyTheme(true);
}

themeToggle.addEventListener("change", () => {
  const isDark = themeToggle.checked;
  applyTheme(isDark);
  localStorage.setItem("theme", isDark ? "dark" : "light");
});

/* ===== SUBJECT ROWS ===== */
function renumberRows() {
  const rows = subjectsEl.querySelectorAll(".subject-row");
  rows.forEach((row, idx) => {
    row.querySelector(".row-num").textContent = String(idx + 1).padStart(2, "0");
    const rm = row.querySelector(".remove-row");
    rm.disabled = rows.length <= 1;
  });
  subjectCountEl.textContent = `${rows.length} ${rows.length === 1 ? "course" : "courses"}`;
}

function createSubjectRow(name = "", credit = 3, grade = 5) {
  const row = document.createElement("div");
  row.className = "subject-row";

  row.innerHTML = `
    <span class="row-num">01</span>
    <input type="text" class="course-name" placeholder="e.g. MTH 101" value="${name}" aria-label="Course code or name" />
    <input type="number" class="credit" step="1" min="0" max="15" value="${credit}" aria-label="Credit units" />
    <select class="grade" aria-label="Grade point">
      ${gradeOptions
        .map(
          (o) =>
            `<option value="${o.value}"${o.value === grade ? " selected" : ""}>${o.label}</option>`
        )
        .join("")}
    </select>
    <button type="button" class="remove-row" aria-label="Remove course">&times;</button>
  `;

  row.querySelector(".remove-row").addEventListener("click", () => {
    if (subjectsEl.children.length > 1) {
      row.remove();
      renumberRows();
    }
  });

  return row;
}

function renderSubjects(count = 4) {
  subjectsEl.innerHTML = "";
  for (let i = 0; i < count; i += 1) {
    subjectsEl.appendChild(createSubjectRow());
  }
  renumberRows();
}

function getSubjectData() {
  return Array.from(subjectsEl.querySelectorAll(".subject-row")).map((row) => ({
    credit: parseFloat(row.querySelector(".credit").value) || 0,
    grade: parseFloat(row.querySelector(".grade").value) || 0
  }));
}

/* ===== CALCULATIONS ===== */
function getClassification(cgpa) {
  if (cgpa >= 4.5) return "First Class";
  if (cgpa >= 3.5) return "Second Class Upper (2:1)";
  if (cgpa >= 2.4) return "Second Class Lower (2:2)";
  if (cgpa >= 1.5) return "Third Class";
  if (cgpa >= 1.0) return "Pass";
  return "Fail";
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
  outputEl.hidden = true;
}

addBtn.addEventListener("click", () => {
  subjectsEl.appendChild(createSubjectRow());
  renumberRows();
});

removeBtn.addEventListener("click", () => {
  if (subjectsEl.children.length > 1) {
    subjectsEl.removeChild(subjectsEl.lastElementChild);
    renumberRows();
  }
});

resetBtn.addEventListener("click", () => {
  renderSubjects(4);
  prevCgpaEl.value = "";
  prevCreditsEl.value = "";
  errorEl.hidden = true;
  outputEl.hidden = true;
});

calculateBtn.addEventListener("click", () => {
  errorEl.hidden = true;

  const subjects = getSubjectData();
  const termCredits = subjects.reduce((sum, s) => sum + s.credit, 0);
  const termPoints = subjects.reduce((sum, s) => sum + s.credit * s.grade, 0);

  if (termCredits <= 0) {
    showError("Enter at least 1 credit unit for the current semester.");
    return;
  }

  const prevCgpaRaw = prevCgpaEl.value.trim();
  const prevCreditsRaw = prevCreditsEl.value.trim();
  const prevCgpa = prevCgpaRaw === "" ? 0 : parseFloat(prevCgpaRaw);
  const prevCredits = prevCreditsRaw === "" ? 0 : parseFloat(prevCreditsRaw);

  if (prevCgpa < 0 || prevCgpa > 5 || Number.isNaN(prevCgpa)) {
    showError("Previous CGPA must be between 0.00 and 5.00.");
    return;
  }
  if (prevCredits < 0 || Number.isNaN(prevCredits)) {
    showError("Previous total units cannot be negative.");
    return;
  }

  const currentGpa = termPoints / termCredits;
  const totalCredits = termCredits + prevCredits;
  const cgpa =
    prevCredits > 0
      ? (termPoints + prevCgpa * prevCredits) / totalCredits
      : currentGpa;

  const classification = getClassification(cgpa);
  const pct = Math.min(100, Math.max(0, (cgpa / 5) * 100));

  outputEl.hidden = false;
  outputEl.innerHTML = `
    <div class="result-top">
      <div>
        <div class="meta">${prevCredits > 0 ? "Cumulative CGPA" : "Semester GPA"}</div>
        <div class="cgpa-big">${cgpa.toFixed(2)} <span>/ 5.00</span></div>
      </div>
      <span class="class-badge">${classification}</span>
    </div>

    <div class="meter" aria-hidden="true">
      <div class="meter-fill" style="width: ${pct}%"></div>
    </div>

    <table class="result-table">
      <tbody>
        <tr><td>Semester GPA</td><td>${currentGpa.toFixed(2)}</td></tr>
        <tr><td>Semester Units</td><td>${termCredits}</td></tr>
        <tr><td>Semester Quality Points</td><td>${termPoints.toFixed(0)}</td></tr>
        ${
          prevCredits > 0
            ? `<tr><td>Previous CGPA (${prevCredits} units)</td><td>${prevCgpa.toFixed(2)}</td></tr>
               <tr><td>Total Cumulative Units</td><td>${totalCredits}</td></tr>`
            : ""
        }
      </tbody>
    </table>
  `;
});

renderSubjects(4);
