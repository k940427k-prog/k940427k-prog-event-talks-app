/* ================================================================
   BigQuery Release Notes — app.js
   ================================================================ */

"use strict";

// ── State ──────────────────────────────────────────────────────────
let allEntries = [];
let selectedEntry = null;

// ── DOM refs ───────────────────────────────────────────────────────
const refreshBtn       = document.getElementById("refresh-btn");
const refreshIcon      = document.getElementById("refresh-icon");
const refreshLabel     = document.getElementById("refresh-label");
const lastUpdatedEl    = document.getElementById("last-updated");
const statsBar         = document.getElementById("stats-bar");
const statTotal        = document.getElementById("stat-total");
const statFeatures     = document.getElementById("stat-features");
const statFixes        = document.getElementById("stat-fixes");
const notesContainer   = document.getElementById("notes-container");
const skeletonContainer= document.getElementById("skeleton-container");
const errorContainer   = document.getElementById("error-container");
const errorMsg         = document.getElementById("error-msg");
const emptyState       = document.getElementById("empty-state");
const tweetModal       = document.getElementById("tweet-modal");
const tweetTextarea    = document.getElementById("tweet-text");
const charCount        = document.getElementById("char-count");
const charRingFill     = document.getElementById("char-ring-fill");

// ── Utilities ──────────────────────────────────────────────────────
function show(el) { el.classList.remove("hidden"); }
function hide(el) { el.classList.add("hidden"); }

function setLoading(loading) {
  refreshBtn.disabled = loading;
  if (loading) {
    refreshIcon.classList.add("spinning");
    refreshLabel.textContent = "Refreshing…";
  } else {
    refreshIcon.classList.remove("spinning");
    refreshLabel.textContent = "Refresh";
  }
}

function formatTimeAgo(isoString) {
  if (!isoString) return "";
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ── Chip classification ────────────────────────────────────────────
function chipClass(cat) {
  const l = cat.toLowerCase();
  if (l.includes("feature"))          return "chip-feature";
  if (l.includes("fix") || l.includes("issue") || l.includes("bug"))
                                       return "chip-fix";
  if (l.includes("breaking"))         return "chip-breaking-change";
  if (l.includes("deprecated"))       return "chip-deprecated";
  if (l.includes("security"))         return "chip-security";
  if (l.includes("announce") || l.includes("changed"))
                                       return "chip-announcement";
  return "chip-default";
}

// ── Render cards ───────────────────────────────────────────────────
function renderCards(entries) {
  notesContainer.innerHTML = "";

  if (!entries.length) {
    hide(notesContainer);
    show(emptyState);
    return;
  }

  show(notesContainer);
  hide(emptyState);

  entries.forEach((entry, idx) => {
    const card = document.createElement("article");
    card.className = "note-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Release notes for ${entry.title}`);
    card.dataset.idx = idx;

    // chips
    const chipsHTML = entry.categories.length
      ? `<div class="chip-list">${entry.categories.map(c =>
          `<span class="chip ${chipClass(c)}">${c}</span>`).join("")}</div>`
      : "";

    card.innerHTML = `
      <div class="card-header">
        <div class="card-date-wrap">
          <div class="card-date">${entry.formatted_date}</div>
          <div class="card-title">${entry.title}</div>
        </div>
      </div>
      ${chipsHTML}
      <div class="card-body">${entry.html_content}</div>
      <div class="card-footer">
        <a class="card-link" href="${entry.link}" target="_blank" rel="noopener"
           onclick="event.stopPropagation()">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          View on Google Cloud
        </a>
        <div class="card-actions-row">
          <button class="btn-copy-card" data-idx="${idx}"
                  onclick="copyToClipboard(event, ${idx})"
                  aria-label="Copy release note text to clipboard">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <span>Copy</span>
          </button>
          <button class="btn-tweet-card" data-idx="${idx}"
                  onclick="openTweetModal(event, ${idx})"
                  aria-label="Tweet about ${entry.title}">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="13" height="13">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.912-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor"/>
            </svg>
            <span>Tweet</span>
          </button>
        </div>
      </div>`;

    notesContainer.appendChild(card);
  });
}

// ── Stats ──────────────────────────────────────────────────────────
function updateStats(entries) {
  const total    = entries.length;
  const features = entries.reduce((sum, e) =>
    sum + e.categories.filter(c => c.toLowerCase().includes("feature")).length, 0);
  const fixes    = entries.reduce((sum, e) =>
    sum + e.categories.filter(c =>
      c.toLowerCase().includes("fix") ||
      c.toLowerCase().includes("issue") ||
      c.toLowerCase().includes("bug")).length, 0);

  statTotal.textContent    = total;
  statFeatures.textContent = features;
  statFixes.textContent    = fixes;
  show(statsBar);
}

// ── Fetch release notes ────────────────────────────────────────────
async function loadNotes() {
  setLoading(true);
  hide(errorContainer);
  hide(notesContainer);
  hide(emptyState);
  hide(statsBar);
  show(skeletonContainer);

  try {
    const res = await fetch("/api/release-notes");
    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    allEntries = data.entries || [];
    hide(skeletonContainer);
    renderCards(allEntries);
    updateStats(allEntries);

    // Update "fetched at" label
    lastUpdatedEl.textContent = `Updated ${formatTimeAgo(data.fetched_at)}`;

    // Keep refreshing relative timestamp
    startRelativeTimer(data.fetched_at);

  } catch (err) {
    hide(skeletonContainer);
    errorMsg.textContent = err.message || "Unable to fetch release notes. Please try again.";
    show(errorContainer);
  } finally {
    setLoading(false);
  }
}

// ── Relative time ticker ───────────────────────────────────────────
let _relativeTimer = null;
function startRelativeTimer(isoString) {
  if (_relativeTimer) clearInterval(_relativeTimer);
  _relativeTimer = setInterval(() => {
    lastUpdatedEl.textContent = `Updated ${formatTimeAgo(isoString)}`;
  }, 30_000);
}

// ── Tweet modal ────────────────────────────────────────────────────
function buildDefaultTweet(entry) {
  const MAX = 280;
  const hashtags = "\n\n#BigQuery #GoogleCloud";
  const link = `\n${entry.link}`;
  const prefix = `📢 BigQuery Update — ${entry.title}\n\n`;

  // Strip HTML for plain text summary
  const plain = entry.plain_text || "";
  const budget = MAX - prefix.length - hashtags.length - link.length - 3;
  const summary = plain.length > budget
    ? plain.slice(0, budget).replace(/\s+\S*$/, "") + "…"
    : plain;

  return (prefix + summary + hashtags + link).slice(0, MAX);
}

function openTweetModal(event, idx) {
  event.stopPropagation();
  selectedEntry = allEntries[idx];
  if (!selectedEntry) return;

  const draft = buildDefaultTweet(selectedEntry);
  tweetTextarea.value = draft;
  updateCharCounter(draft.length);
  show(tweetModal);
  tweetTextarea.focus();
  tweetTextarea.setSelectionRange(0, 0);
}

function closeModal(event) {
  // If clicking the overlay background itself (not the card)
  if (event && event.target !== tweetModal) return;
  _closeModal();
}

// Called from close button directly (no event needed)
function _closeModal() {
  hide(tweetModal);
  selectedEntry = null;
}

// Expose for onclick="" in HTML close button and cancel button
window.closeModal = function(event) {
  if (event instanceof MouseEvent && event.target !== tweetModal) return;
  _closeModal();
};

function openTwitter() {
  const text = tweetTextarea.value.trim();
  if (!text) return;
  const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer,width=600,height=450");
}

// ── Character counter ──────────────────────────────────────────────
const CIRCUMFERENCE = 2 * Math.PI * 15.9; // ≈ 99.9

function updateCharCounter(len) {
  charCount.textContent = len;
  const pct = len / 280;
  const offset = CIRCUMFERENCE * (1 - pct);
  charRingFill.style.strokeDashoffset = offset;

  charCount.classList.toggle("warn",   len >= 240 && len < 270);
  charCount.classList.toggle("danger", len >= 270);
  charRingFill.style.stroke = len >= 270 ? "#ef4444" : len >= 240 ? "#f59e0b" : "#4f86f7";
}

tweetTextarea.addEventListener("input", () => {
  const len = tweetTextarea.value.length;
  updateCharCounter(len);
});

// ── Keyboard accessibility ─────────────────────────────────────────
document.addEventListener("keydown", e => {
  if (e.key === "Escape") _closeModal();
});

// ── Copy to Clipboard ──────────────────────────────────────────────
async function copyToClipboard(event, idx) {
  event.stopPropagation();
  const entry = allEntries[idx];
  if (!entry) return;

  const btn = event.currentTarget;
  const originalHTML = btn.innerHTML;

  // Format the text cleanly
  const textToCopy = `BigQuery Release Note — ${entry.formatted_date}\n\n【${entry.title}】\n類別: ${entry.categories.join(', ') || '無'}\n\n${entry.plain_text}\n\n詳細連結: ${entry.link}`;

  try {
    await navigator.clipboard.writeText(textToCopy);
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2.5" width="13" height="13">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      <span>Copied!</span>
    `;
    btn.classList.add("copied");
  } catch (err) {
    console.error("Failed to copy text: ", err);
    btn.innerHTML = `<span>Error ⚠️</span>`;
  }

  setTimeout(() => {
    btn.innerHTML = originalHTML;
    btn.classList.remove("copied");
  }, 2000);
}

// ── Export to CSV ──────────────────────────────────────────────────
function exportToCSV() {
  if (!allEntries || !allEntries.length) {
    alert("No data available to export.");
    return;
  }

  const headers = ["Date", "Title", "Categories", "Plain Text Description", "Link"];

  const escapeCSV = (val) => {
    if (val === null || val === undefined) return "";
    let formatted = val.toString().replace(/"/g, '""');
    if (formatted.includes(",") || formatted.includes("\n") || formatted.includes('"')) {
      formatted = `"${formatted}"`;
    }
    return formatted;
  };

  const rows = allEntries.map(e => [
    e.formatted_date,
    e.title,
    e.categories.join(", "),
    e.plain_text,
    e.link
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map(row => row.map(escapeCSV).join(","))
  ].join("\n");

  const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ── Theme Switch ───────────────────────────────────────────────────
function toggleTheme(checkbox) {
  if (checkbox.checked) {
    document.body.classList.add("light-theme");
    localStorage.setItem("theme", "light");
  } else {
    document.body.classList.remove("light-theme");
    localStorage.setItem("theme", "dark");
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem("theme");
  const checkbox = document.getElementById("checkbox");
  if (savedTheme === "light") {
    document.body.classList.add("light-theme");
    if (checkbox) checkbox.checked = true;
  } else {
    document.body.classList.remove("light-theme");
    if (checkbox) checkbox.checked = false;
  }
}

// Expose functions used in HTML inline handlers
window.loadNotes = loadNotes;
window.openTweetModal = openTweetModal;
window.openTwitter = openTwitter;
window.copyToClipboard = copyToClipboard;
window.exportToCSV = exportToCSV;
window.toggleTheme = toggleTheme;

// ── Init ───────────────────────────────────────────────────────────
initTheme();
loadNotes();
