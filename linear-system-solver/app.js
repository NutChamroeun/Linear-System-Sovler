"use strict";

/* ============================================================
   TEAM ROSTER
   ------------------------------------------------------------
   Edit this array any time — that's the whole point of it.
   Each entry needs: name, role, photo (path to an image, or
   leave it pointing at the placeholder until you have a real
   one), Only 4 real photos were supplied, so 3 slots below use
   assets/members/placeholder.svg — just swap the `photo` path
   once you have the picture, no other code needs to change.
   ============================================================ */
const TEAM = [
  { name: "NUT CHAMROEUN",              role: "Developer", photo: "assets/members/ROEUN.jpg",   confirmed: true },
  { name: "PHANG PANHA",         role: "SUPPORT Developer", photo: "assets/members/NHA.jpg",   confirmed: true },
  { name: "NOU CHEASAMNANG",         role: "Quality Assurance", photo: "assets/members/NANG.jpg",   confirmed: true },
  { name: "TRY KIMHORNG",         role: "MEMBER", photo: "assets/members/HORNG.png",   confirmed: true },
  { name: "NETH MONGKOLREAKSA",         role: "MEMBERr", photo: "assets/members/RAKSA1.png", confirmed: true},
  { name: "NY KIMKHEANG",         role: "MEMBER", photo: "assets/members/KHEANG.PNG", confirmed: true },
  { name: "NORN SOTHEARITH",         role: "MEMBER", photo: "assets/members/RITH.jpg", confirmed:   true },
];

function renderTeam(){
  const grid = document.getElementById("teamGrid");
  if (!grid) return;
  grid.innerHTML = TEAM.map((m, i) => {
    const code = `GR5-${String(i + 1).padStart(2, "0")}`;
    const pending = !m.confirmed;
    return `
    <div class="member-card${pending ? " member-card--pending" : ""}">
      <div class="member-topbar">
        <span class="member-code">${code}</span>
        <span>${pending ? "រង់ចាំរូបភាព" : "A3 · ITE"}</span>
      </div>
      <div class="member-photo">
        <img src="${m.photo}" alt="${m.name}" loading="lazy">
      </div>
      <div class="member-plate">
        <p class="member-name">${m.name}</p>
        <span class="member-role">${m.role}</span>
      </div>
    </div>`;
  }).join("");
}

/* ============================================================
   VIEW SWITCHING — cover <-> solver
   ============================================================ */
function showView(name){
  document.querySelectorAll(".view").forEach(v => v.hidden = v.dataset.view !== name);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ============================================================
   ABOUT MODAL
   ============================================================ */
function openAbout(){
  document.getElementById("aboutModal").hidden = false;
  document.body.style.overflow = "hidden";
}
function closeAbout(){
  document.getElementById("aboutModal").hidden = true;
  document.body.style.overflow = "";
}

/* ============================================================
   THEME (day / night) — persisted in localStorage
   ============================================================ */
function applyTheme(theme){
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("ls-theme", theme);
}
function initTheme(){
  const saved = localStorage.getItem("ls-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}
function toggleTheme(){
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
}

/* ============================================================
   Wiring
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  renderTeam();

  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("brandBtn").addEventListener("click", () => showView("cover"));

  document.querySelectorAll("[data-goto-solver]").forEach(btn =>
    btn.addEventListener("click", () => showView("solver")));
  document.querySelectorAll("[data-goto-cover]").forEach(btn =>
    btn.addEventListener("click", () => showView("cover")));

  document.querySelectorAll("[data-open-about]").forEach(btn =>
    btn.addEventListener("click", openAbout));
  document.getElementById("aboutClose").addEventListener("click", closeAbout);
  document.getElementById("aboutModal").addEventListener("click", (e) => {
    if (e.target.id === "aboutModal") closeAbout();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAbout();
  });
});
