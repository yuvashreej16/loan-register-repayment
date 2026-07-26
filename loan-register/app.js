/* =========================================================
   Cooperative Society Loan Repayment Register
   Vanilla JS — no build step. Data loads from data/loan_data.json
   ========================================================= */

const DATA_URL = "data/loan_data.json";

let RECORDS = [];          // full dataset once loaded
let loadState = "loading"; // "loading" | "ready" | "error"

/* ---------------------------------------------------------
   Formatting helpers — every "missing value" case is handled
   here so no cell / figure is ever left blank or broken.
   --------------------------------------------------------- */
function money(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return null;
  return "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
function fmtOrDash(v, formatter) {
  const out = formatter ? formatter(v) : v;
  if (out === null || out === undefined || out === "" ) {
    return '<span class="missing">not recorded</span>';
  }
  return out;
}
function fmtDate(d) {
  if (!d) return null;
  const dt = new Date(d + "T00:00:00");
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/* ---------------------------------------------------------
   Data loading — loading / empty / error states are explicit,
   never a blank screen.
   --------------------------------------------------------- */
async function loadData() {
  const banner = document.getElementById("registerState");
  const countEl = document.getElementById("resultCount");
  banner.hidden = false;
  banner.textContent = "Loading the register…";
  countEl.textContent = "Loading…";

  try {
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      loadState = "empty";
      banner.hidden = false;
      banner.textContent = "The register has no records yet.";
      RECORDS = [];
    } else {
      loadState = "ready";
      banner.hidden = true;
      RECORDS = data;
    }
  } catch (err) {
    loadState = "error";
    banner.hidden = false;
    banner.classList.add("error");
    banner.textContent =
      "Could not load the register data (" + err.message + "). " +
      "If you opened this file directly, run a local server instead — see README.";
    RECORDS = [];
  }
  renderRegister();
}

/* ---------------------------------------------------------
   TASK 2 — Register list: live search + filter + count
   --------------------------------------------------------- */
function currentFilters() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const status = document.getElementById("statusFilter").value;
  return { q, status };
}

function filteredRecords() {
  const { q, status } = currentFilters();
  return RECORDS.filter(r => {
    if (status !== "all" && r.status !== status) return false;
    if (!q) return true;
    const haystack = [r.entry_id, r.member_id, r.member_name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

function statusStamp(status) {
  const cls = status === "Overdue" ? "stamp-overdue" : status === "Active" ? "stamp-active" : "stamp-closed";
  return `<span class="stamp ${cls}">${status}</span>`;
}

function renderRegister() {
  const body = document.getElementById("ledgerBody");
  const countEl = document.getElementById("resultCount");
  body.innerHTML = "";

  if (loadState !== "ready") {
    countEl.textContent = loadState === "loading" ? "Loading…" : "0 records";
    return;
  }

  const rows = filteredRecords();
  countEl.textContent = `${rows.length} of ${RECORDS.length} records shown`;

  if (rows.length === 0) {
    body.innerHTML = `<tr class="empty-row"><td colspan="8">No records match this search / filter. Try a different name, ID, or set the filter back to "All".</td></tr>`;
    return;
  }

  for (const r of rows) {
    const tr = document.createElement("tr");
    tr.dataset.entryId = r.entry_id;
    tr.innerHTML = `
      <td class="mono">${r.entry_id}</td>
      <td><span class="member-name">${r.member_name}</span><span class="member-id">${r.member_id}</span></td>
      <td class="num">${fmtOrDash(r.loan_amount, money)}</td>
      <td class="num">${fmtOrDash(r.repayment, money)}</td>
      <td class="num">${fmtOrDash(r.balance, money)}</td>
      <td class="mono">${fmtOrDash(fmtDate(r.due_date))}</td>
      <td class="num">${r.days_overdue === null || r.days_overdue === undefined ? '<span class="missing">—</span>' : (r.days_overdue > 0 ? r.days_overdue + " days" : "—")}</td>
      <td>${statusStamp(r.status)}</td>
    `;
    tr.addEventListener("click", () => openDetail(r.entry_id));
    body.appendChild(tr);
  }
}

document.getElementById("searchInput").addEventListener("input", renderRegister);
document.getElementById("statusFilter").addEventListener("change", renderRegister);

/* ---------------------------------------------------------
   TASK 3 — Passbook / detail view
   --------------------------------------------------------- */
function riskClass(level) {
  if (level === "High") return "stamp-overdue";
  if (level === "Medium") return "stamp-active";
  if (level === "Low") return "stamp-closed";
  return "";
}

function openDetail(entryId) {
  const r = RECORDS.find(x => x.entry_id === entryId);
  if (!r) return;

  document.getElementById("detailEmpty").hidden = true;
  const content = document.getElementById("detailContent");
  content.hidden = false;

  const balanceKnown = r.balance !== null && r.balance !== undefined;
  const overdueKnown = r.days_overdue !== null && r.days_overdue !== undefined;

  content.innerHTML = `
    <div class="passbook-head">
      <div>
        <h2>${r.member_name}</h2>
        <div class="sub">${r.member_id} · Entry ${r.entry_id}</div>
      </div>
      ${statusStamp(r.status)}
    </div>

    <div class="balance-hero">
      <div class="figure-block primary">
        <div class="label">Outstanding balance</div>
        <div class="value">${balanceKnown ? money(r.balance) : '<span class="missing">cannot be calculated — repayment not recorded</span>'}</div>
      </div>
      <div class="figure-block">
        <div class="label">Days overdue</div>
        <div class="value small">${overdueKnown ? (r.days_overdue > 0 ? r.days_overdue + " days" : "Not overdue") : '<span class="missing">unknown</span>'}</div>
      </div>
      <div class="figure-block">
        <div class="label">Risk level</div>
        <div class="value small"><span class="stamp ${riskClass(r.risk_level)}">${r.risk_level}</span></div>
      </div>
    </div>

    <div class="passbook-grid">
      <div class="cell"><div class="label">Loan amount</div><div class="value">${fmtOrDash(r.loan_amount, money)}</div></div>
      <div class="cell"><div class="label">Repaid so far</div><div class="value">${fmtOrDash(r.repayment, money)}</div></div>
      <div class="cell"><div class="label">Due date</div><div class="value">${fmtOrDash(fmtDate(r.due_date))}</div></div>
      <div class="cell"><div class="label">Status</div><div class="value">${r.status}</div></div>
    </div>
  `;

  // switch to the detail tab
  activateTab("detail");
}

/* ---------------------------------------------------------
   TASK 4 — Assistant (rule-based intent matching)
   --------------------------------------------------------- */
function normalize(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[?!.,'"]/g, "")
    .replace(/\s+/g, " ");
}

// Find member(s) mentioned in the question by name or member_id / entry_id.
function findMemberMatches(normalizedText) {
  const byId = RECORDS.filter(r =>
    normalizedText.includes(r.member_id.toLowerCase()) ||
    normalizedText.includes(r.entry_id.toLowerCase())
  );
  if (byId.length) return dedupeByMember(byId);

  // Match by name: try full name, then each name token (min 3 chars) to catch partial mentions.
  const nameMatches = RECORDS.filter(r => normalizedText.includes(r.member_name.toLowerCase()));
  if (nameMatches.length) return dedupeByMember(nameMatches);

  const tokenMatches = RECORDS.filter(r =>
    r.member_name.toLowerCase().split(" ").some(tok => tok.length >= 3 && normalizedText.includes(tok))
  );
  return dedupeByMember(tokenMatches);
}

function dedupeByMember(list) {
  const seen = new Map();
  for (const r of list) {
    if (!seen.has(r.member_id)) seen.set(r.member_id, r);
  }
  return [...seen.values()];
}

function intentOf(text) {
  if (/\brisk\b/.test(text)) return "risk";
  if (/\bbalance\b|\boutstanding\b|\bowe\b|\bowes\b/.test(text)) return "balance";
  if (/\boverdue accounts\b|\bwhich accounts\b|\bwho is overdue\b|\blist overdue\b|\bshow overdue\b/.test(text)) return "overdue_list";
  if (/\bdays overdue\b|\bhow many days\b|\bhow overdue\b/.test(text)) return "days_overdue";
  if (/\btotal\b.*\brepaid\b|\btotal\b.*\bcollect/.test(text) || /how much.*(collected|repaid)/.test(text)) return "total_repaid";
  return "unknown";
}

function answer(rawText) {
  const text = normalize(rawText);
  if (!text) return { text: "Type a question to ask the register.", unknown: true };

  const intent = intentOf(text);

  if (intent === "overdue_list") {
    const overdue = RECORDS.filter(r => r.status === "Overdue");
    if (overdue.length === 0) return { text: "No accounts are currently overdue." };
    const top = overdue
      .sort((a, b) => (b.days_overdue || 0) - (a.days_overdue || 0))
      .slice(0, 8)
      .map(r => `${r.member_name} (${r.member_id}) — ${r.days_overdue} days, balance ${money(r.balance) ?? "unknown"}`)
      .join("; ");
    return { text: `${overdue.length} account(s) are overdue. Worst first: ${top}${overdue.length > 8 ? ", and more" : ""}.` };
  }

  if (intent === "total_repaid") {
    const total = RECORDS.reduce((sum, r) => sum + (typeof r.repayment === "number" ? r.repayment : 0), 0);
    return { text: `A total of ${money(total)} has been repaid across all recorded loans.` };
  }

  if (intent === "balance" || intent === "days_overdue" || intent === "risk") {
    const matches = findMemberMatches(text);
    if (matches.length === 0) {
      return { text: "I couldn't find a member matching that name or ID in the register. Try their full name or member ID.", unknown: true };
    }
    if (matches.length > 1) {
      const names = matches.map(m => `${m.member_name} (${m.member_id})`).join(", ");
      return { text: `That name matches more than one member: ${names}. Please ask again using the member ID.` };
    }
    const r = matches[0];
    if (intent === "balance") {
      const bal = r.balance;
      return { text: bal === null || bal === undefined
        ? `${r.member_name}'s balance cannot be calculated — the repayment was not recorded for entry ${r.entry_id}.`
        : `${r.member_name} (${r.member_id}) has an outstanding balance of ${money(bal)}.` };
    }
    if (intent === "days_overdue") {
      const d = r.days_overdue;
      return { text: d === null || d === undefined
        ? `Overdue days for ${r.member_name} are unknown — key data is missing for that entry.`
        : d > 0
          ? `${r.member_name} (${r.member_id}) is ${d} days overdue.`
          : `${r.member_name} (${r.member_id}) is not overdue.` };
    }
    if (intent === "risk") {
      return { text: `${r.member_name}'s risk level is ${r.risk_level}.` };
    }
  }

  return { text: "I don't have an answer for that. I can help with balances, overdue accounts, days overdue, risk level, and total amounts repaid.", unknown: true };
}

function appendChat(role, text, unknown) {
  const log = document.getElementById("chatLog");
  const div = document.createElement("div");
  div.className = `chat-msg ${role}${unknown ? " unknown" : ""}`;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

document.getElementById("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  const q = input.value;
  if (!q.trim()) return;
  appendChat("user", q);
  input.value = "";

  if (loadState !== "ready") {
    appendChat("bot", "The register hasn't finished loading, so I can't check the data yet.", true);
    return;
  }
  const { text, unknown } = answer(q);
  appendChat("bot", text, !!unknown);
});

/* ---------------------------------------------------------
   Tab navigation
   --------------------------------------------------------- */
function activateTab(name) {
  document.querySelectorAll(".tab-btn").forEach(b => {
    const active = b.dataset.tab === name;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelectorAll(".tab-panel").forEach(p => {
    p.classList.toggle("active", p.id === "tab-" + name);
  });
}
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => activateTab(btn.dataset.tab));
});

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
loadData();
appendChat("bot", "Hello! Ask me about a member's balance, overdue accounts, days overdue, risk level, or the total repaid.");
