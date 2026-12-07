import { parseProblemSet } from "./lib/parse.js";
import { JUDGES } from "./lib/judges.js";
import { makeFetcher } from "./lib/fetcher.js";
import { buildDocx } from "./lib/docx.js";
import { collectEvidence } from "./lib/evidence.js";
import { DEFAULT_PROBLEM_SET, FIRST_TOPIC_NAME } from "./problems.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.includes("-") ? n.setAttribute(k, v) : (n[k] = v);
  n.append(...kids.filter((k) => k != null && k !== false));
  return n;
};

// ------------------------------------------------------------------ state

const state = {
  usernames: { codebreaker: "", marisaoj: "", atcoder: "", cses: "" },
  settings: { threshold: 5, includeAttempts: false, cppOnly: true },
  customSet: null,          // problem set text overriding the built-in one
  rangeChoice: { preset: "week", from: "", to: "" },
  results: {},              // rangeKey -> { savedAt, sites: { judge -> siteResult } }
  live: {},                 // judge -> { busy, msg } while scanning
  running: false,
};

let topics = [];

async function load() {
  const sync = await chrome.storage.sync.get(["usernames", "settings"]);
  const local = await chrome.storage.local.get(["customSet", "rangeChoice", "results", "pickTopic"]);
  state.pick = Number.isInteger(local.pickTopic) ? local.pickTopic : null;
  Object.assign(state.usernames, sync.usernames);
  Object.assign(state.settings, sync.settings);
  state.customSet = local.customSet || null;
  Object.assign(state.rangeChoice, local.rangeChoice);
  state.results = local.results || {};
  topics = parseProblemSet(state.customSet || DEFAULT_PROBLEM_SET, FIRST_TOPIC_NAME);
}

const saveSync = () => chrome.storage.sync.set({ usernames: state.usernames, settings: state.settings });

function saveResults() {
  // Keep the 12 most recently used time frames.
  const keys = Object.keys(state.results).sort((a, b) => state.results[b].savedAt - state.results[a].savedAt);
  for (const k of keys.slice(12)) delete state.results[k];
  return chrome.storage.local.set({ results: state.results });
}

// ------------------------------------------------------------------ time frame

const DAY = 864e5;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const fmtWhen = (t) => new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const PRESETS = [
  ["today", "Today"],
  ["week", "This week"],
  ["7d", "Last 7 days"],
  ["month", "This month"],
  ["30d", "Last 30 days"],
  ["all", "All time"],
  ["custom", "Custom"],
];

function currentRange() {
  const now = new Date();
  const { preset, from, to } = state.rangeChoice;
  switch (preset) {
    case "today": return { from: +startOfDay(now), to: +endOfDay(now) };
    case "week": {
      const monday = startOfDay(new Date(now - ((now.getDay() + 6) % 7) * DAY));
      return { from: +monday, to: +endOfDay(new Date(+monday + 6 * DAY)) };
    }
    case "7d": return { from: +startOfDay(new Date(now - 6 * DAY)), to: +endOfDay(now) };
    case "30d": return { from: +startOfDay(new Date(now - 29 * DAY)), to: +endOfDay(now) };
    case "month": return {
      from: +new Date(now.getFullYear(), now.getMonth(), 1),
      to: +endOfDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    };
    case "custom": {
      const f = from ? +new Date(from + "T00:00:00") : null;
      const t = to ? +endOfDay(new Date(to + "T00:00:00")) : null;
      return { from: f, to: t };
    }
    default: return { from: null, to: null };
  }
}

const rangeKey = (r) => `${r.from ?? ""}_${r.to ?? ""}`;

function rangeLabel(r) {
  if (r.from == null && r.to == null) return "All submissions ever";
  if (r.from == null) return `Up to ${fmtDate(r.to)}`;
  if (r.to == null) return `From ${fmtDate(r.from)}`;
  return `${fmtDate(r.from)} – ${fmtDate(r.to)}`;
}

function renderPresets() {
  const seg = $("presets");
  seg.replaceChildren(...PRESETS.map(([key, label]) => {
    const b = el("button", { type: "button", textContent: label });
    b.setAttribute("role", "radio");
    const on = state.rangeChoice.preset === key;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
    b.onkeydown = (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const i = (PRESETS.findIndex(([k]) => k === key) + step + PRESETS.length) % PRESETS.length;
      seg.children[i].click();
      seg.children[i].focus();
    };
    b.onclick = () => {
      state.rangeChoice.preset = key;
      if (key === "custom" && !state.rangeChoice.from) {
        state.rangeChoice.from = isoDate(new Date(Date.now() - 6 * DAY));
        state.rangeChoice.to = isoDate(new Date());
      }
      chrome.storage.local.set({ rangeChoice: state.rangeChoice });
      renderAll();
    };
    return b;
  }));
  $("customRange").hidden = state.rangeChoice.preset !== "custom";
  $("fromDate").value = state.rangeChoice.from;
  $("toDate").value = state.rangeChoice.to;
}

for (const id of ["fromDate", "toDate"]) {
  $(id).addEventListener("change", () => {
    state.rangeChoice[id === "fromDate" ? "from" : "to"] = $(id).value;
    chrome.storage.local.set({ rangeChoice: state.rangeChoice });
    renderAll();
  });
}

// ------------------------------------------------------------------ derived data

const judgesInSet = () => Object.keys(JUDGES).filter((j) => topics.some((t) => t.problems.some((p) => p.judge === j)));

function currentHits() {
  const saved = state.results[rangeKey(currentRange())];
  const hits = {};
  for (const site of Object.values(saved?.sites || {})) Object.assign(hits, site.hits);
  return hits;
}

// The homework form takes Codebreaker problems as "Title – URL" lines and
// every other judge as a Word document (name, AC code, AC screenshot).
function answerLines(problems, hits) {
  const seen = new Set();
  const lines = [];
  for (const p of problems) {
    const h = hits[p.key];
    if (!h || seen.has(p.key) || p.judge !== "codebreaker") continue;
    if (h.state === "ac" || (state.settings.includeAttempts && h.state === "attempt")) {
      seen.add(p.key);
      lines.push(`${p.title} – ${h.url}`);
    }
  }
  return lines;
}

/** Accepted non-Codebreaker problems, in problem-set order, for the Word document. */
function docItems(problems, hits = currentHits()) {
  const seen = new Set();
  const items = [];
  for (const p of problems) {
    const h = hits[p.key];
    if (!h || h.state !== "ac" || !p.judge || p.judge === "codebreaker" || seen.has(p.key)) continue;
    seen.add(p.key);
    items.push({ title: p.title, judge: p.judge, problemUrl: p.url, subUrl: h.url });
  }
  return items;
}

// ------------------------------------------------------------------ rendering

const SVG_NS = "http://www.w3.org/2000/svg";
const ICONS = {
  out: ["M8 4.5h7.5V12", "M15.5 4.5 5 15"],
  check: ["M4 10.5 8.3 14.8 16 6"],
};
function icon(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("class", "ico");
  svg.setAttribute("aria-hidden", "true");
  for (const d of ICONS[name]) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    svg.append(p);
  }
  return svg;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The coloured line code for a judge (CB, MOJ, ATC, CSES). */
function codeChip(judge, url = "") {
  const known = JUDGES[judge];
  const chip = el("span", {
    className: `code ${known ? judge : "none"}`,
    textContent: known?.short || (/codeforces/i.test(url) ? "CF" : "?"),
  });
  chip.title = known?.label || "This site isn't supported";
  return chip;
}

/** "3. DS1 (Basics…)" -> { num: "3", label: "DS1 (Basics…)" } */
function splitName(name, i) {
  const m = name.match(/^(\d+)[.)]\s*(.+)$/);
  return m ? { num: m[1], label: m[2] } : { num: String(i + 1), label: name };
}

function renderSites() {
  const saved = state.results[rangeKey(currentRange())]?.sites || {};
  $("sites").replaceChildren(...judgesInSet().map((j) => {
    const live = state.live[j];
    const res = saved[j];
    let cls = "";
    let msg = "Not checked for this time frame yet";
    if (live?.busy) { cls = "busy"; msg = `Scanning${live.msg ? `: ${live.msg}` : "…"}`; }
    else if (res?.error) {
      cls = "err";
      msg = `Failed: ${res.error}` + (res.stale ? ` Still showing the results from ${fmtWhen(res.scannedAt)}.` : "");
    }
    else if (res) {
      const vals = Object.values(res.hits);
      const ac = vals.filter((h) => h.state === "ac").length;
      const tried = vals.length - ac;
      cls = "ok";
      msg = `${ac} solved${tried ? `, ${tried} tried` : ""} · checked ${fmtWhen(res.scannedAt)}`;
    }
    const user = res?.user || state.usernames[j];
    return el("li", { className: "site" },
      codeChip(j),
      el("span", { className: "site-name" }, JUDGES[j].label,
        el("span", { className: "site-user", textContent: user ? `@${user}` : "no username yet" })),
      el("span", { className: `site-status ${cls}`, textContent: msg }),
      !live?.busy && res?.notes?.length
        ? el("ul", { className: "site-notes" }, ...res.notes.map((n) => el("li", { textContent: n })))
        : null);
  }));
}

// The line is only redrawn when it changes, so a station's fill animation
// isn't cut short by the next judge starting.
let line = { sig: "", key: null, done: new Set() };

function renderLine(rows, need, key) {
  const sig = JSON.stringify([key, need, rows.map((r) => [r.num, r.label, r.ac])]);
  if (sig === line.sig) return;
  const arriving = key === line.key ? rows.filter((r) => r.done && !line.done.has(r.i)) : [];
  const next = rows.find((r) => !r.done);
  line = { sig, key, done: new Set(rows.filter((r) => r.done).map((r) => r.i)) };

  const ol = $("line");
  ol.style.setProperty("--n", rows.length);
  ol.replaceChildren(...rows.map((r) => {
    const k = arriving.indexOf(r);
    const li = el("li", { className: `stop${r.done ? " done" : r.ac ? " started" : ""}${r === next ? " next" : ""}${k >= 0 ? " arrive" : ""}` });
    if (k >= 0) li.style.setProperty("--k", k);
    const a = el("a", { href: `#topic-${r.i}` },
      el("span", { className: "roundel" }, el("span", { textContent: r.num })),
      el("span", { className: "stop-name", textContent: r.label }),
      need <= 10 ? el("span", { className: "tally" },
        ...Array.from({ length: need }, (_, n) => el("i", { className: n < r.ac ? "on" : "" }))) : null,
      el("span", { className: "stop-count" }, `${r.ac}/${need}`, r === next ? el("span", { className: "next-tag", textContent: "Next" }) : null));
    a.setAttribute("aria-label", `Topic ${r.num}, ${r.label}: ${r.ac} of ${need} solved${r.done ? ", complete" : r === next ? ", next to do" : ""}`);
    a.title = r.label;
    a.addEventListener("click", () => pickTopic(r.i));
    li.append(a);
    return li;
  }));
}

function checkedText(saved) {
  if (!saved) return "not checked yet, press Auto-detect";
  const judges = judgesInSet();
  const ok = judges.filter((j) => saved.sites[j] && !saved.sites[j].error);
  const failed = judges.filter((j) => saved.sites[j]?.error).length;
  let text = `${ok.length} of ${judges.length} sites checked`;
  if (failed) text += `, ${failed} failed`;
  if (ok.length) text += ` (oldest ${fmtWhen(Math.min(...ok.map((j) => saved.sites[j].scannedAt)))})`;
  return text;
}

function renderTopics() {
  const range = currentRange();
  const key = rangeKey(range);
  const saved = state.results[key];
  const hits = currentHits();
  const need = state.settings.threshold;

  const rows = topics.map((t, i) => {
    const ac = new Set(t.problems.filter((p) => hits[p.key]?.state === "ac").map((p) => p.key)).size;
    return { i, ...splitName(t.name, i), ac, done: ac >= need, topic: t };
  });
  const complete = rows.filter((r) => r.done).length;
  const next = rows.find((r) => !r.done);

  // Headline + the line
  $("routeTitle").replaceChildren(
    el("span", { textContent: String(complete) }),
    el("span", { className: "of", textContent: ` of ${topics.length}` }),
    ` ${topics.length === 1 ? "topic" : "topics"} complete`);
  const preset = PRESETS.find(([k]) => k === state.rangeChoice.preset)?.[1];
  $("rangeText").replaceChildren(
    el("b", { textContent: preset === "Custom" ? "Custom range" : preset || "" }),
    ` · ${rangeLabel(range)} · `,
    checkedText(saved),
    ...(next && saved ? [" · ", el("b", { textContent: `Next: ${next.num} ${next.label}` }), `, ${need - next.ac} to go`] : []));
  renderLine(rows, need, key);

  // Topic sections
  const sections = rows.map(({ i, num, label, ac, done, topic: t }) => {
    const lines = answerLines(t.problems, hits);
    const copyBtn = el("button", { className: "btn small", type: "button",
      textContent: lines.length ? `Copy ${plural(lines.length, "line")}` : "Nothing to copy", disabled: !lines.length });
    copyBtn.onclick = () => copy(lines.join("\n"), copyBtn);
    const docN = docItems(t.problems, hits).length;
    const docBtn = el("button", { className: "btn small", type: "button", textContent: docN ? `Word doc (${docN})` : "No Word doc",
      disabled: !docN || doc.busy || state.running });
    docBtn.title = "Word document for this topic's MarisaOJ, AtCoder and CSES problems";
    docBtn.onclick = () => { pickTopic(i); makeDoc(i); };

    let lastSection = null;
    const items = t.problems.flatMap((p) => {
      const out = [];
      if (p.section && p.section !== lastSection) out.push(el("li", { className: "psec", textContent: p.section }));
      lastSection = p.section;
      const h = hits[p.key];
      const site = saved?.sites?.[p.judge];
      const st = !p.judge ? "unsupported" : h ? h.state : !site ? "unchecked" : site.error ? "failed" : "none";
      const judgeName = JUDGES[p.judge]?.label;
      const status = {
        ac: "Accepted", attempt: "Tried, not accepted", none: "No submission in this time frame",
        unchecked: `${judgeName} not checked for this time frame`, failed: `${judgeName} scan failed`, unsupported: "Site not supported",
      }[st];
      out.push(el("li", { className: `prow ${st}` },
        el("span", { className: "pm", title: status }, el("span", { className: "sr", textContent: status })),
        el("span", { className: "ptitle" },
          el("a", { href: p.url, target: "_blank", rel: "noopener", textContent: p.title }),
          codeChip(p.judge, p.url)),
        h
          ? el("span", { className: "psub" },
              h.state !== "ac" && h.verdict ? el("span", { className: "verdict", textContent: h.verdict }) : null,
              el("a", { className: "sublink", href: h.url, target: "_blank", rel: "noopener", title: "Open this submission" },
                `#${h.id}`, icon("out")),
              h.time ? el("span", { className: "when", textContent: fmtWhen(h.time) }) : null)
          : el("span", { className: "psub", textContent:
              { unsupported: "Not supported", unchecked: `${judgeName} not checked`, failed: `${judgeName} failed` }[st] || "" })));
      return out;
    });

    return el("section", { className: `topic${done ? " done" : ""}`, id: `topic-${i}` },
      el("header", { className: "topic-head" },
        el("span", { className: "roundel", "aria-hidden": "true" }, el("span", { textContent: num })),
        el("h2", { className: "topic-name", textContent: label }),
        el("span", { className: "topic-progress" },
          done ? icon("check") : null,
          el("b", { textContent: `${ac}/${need}` }),
          done ? "Complete" : "solved"),
        el("span", { className: "topic-actions" }, copyBtn, docBtn)),
      el("ul", { className: "plist" }, ...items));
  });

  $("topics").replaceChildren(...(sections.length ? sections
    : [el("p", { className: "empty", textContent: "The problem set is empty. Add problems in Settings." })]));

  renderHandIn(rows, hits);
}

function renderAll() {
  const n = topics.reduce((a, t) => a + t.problems.length, 0);
  $("setName").textContent = `${plural(topics.length, "topic")} · ${plural(n, "problem")}${state.customSet ? " · custom list" : ""} · v${chrome.runtime.getManifest().version}`;
  renderPresets();
  renderSites();
  renderTopics();
  $("detect").disabled = state.running;
  $("detect").textContent = state.running ? "Scanning…" : "Auto-detect";
}

const doc = { busy: false, status: "", cls: "" };

function pickTopic(i) {
  state.pick = i;
  chrome.storage.local.set({ pickTopic: i });
  renderHandIn();
}

/** The aside: one topic's Codebreaker lines and Word document. */
function renderHandIn(rows, hits = currentHits()) {
  if (!topics.length) return;
  if (state.pick == null || state.pick >= topics.length) {
    const firstWithWork = topics.findIndex((t) => t.problems.some((p) => hits[p.key]?.state === "ac"));
    state.pick = Math.max(0, firstWithWork);
  }
  const sel = $("topicPick");
  sel.replaceChildren(...topics.map((t, i) => {
    const { num, label } = splitName(t.name, i);
    return el("option", { value: String(i), textContent: `${num}. ${label}`, selected: i === state.pick });
  }));
  const t = topics[state.pick];
  const lines = answerLines(t.problems, hits);
  $("output").value = lines.join("\n");
  $("lineCount").textContent = lines.length ? plural(lines.length, "line") : "";
  $("copyAll").disabled = !lines.length;
  renderDocPanel();
}

function renderDocPanel() {
  const items = docItems(topics[state.pick ?? 0]?.problems || []);
  const byJudge = Object.keys(JUDGES).filter((j) => j !== "codebreaker")
    .map((j) => [JUDGES[j].label, items.filter((i) => i.judge === j).length]).filter(([, n]) => n);
  $("docCount").textContent = items.length ? plural(items.length, "problem") : "";
  $("docSummary").textContent = items.length
    ? `Accepted: ${byJudge.map(([l, n]) => `${n} on ${l}`).join(", ")}.`
    : "No accepted MarisaOJ, AtCoder or CSES problems in this topic for this time frame.";
  $("makeDoc").disabled = doc.busy || state.running || !items.length;
  $("makeDoc").textContent = doc.busy ? "Making document…" : "Make Word document";
  $("docStatus").textContent = doc.status;
  $("docStatus").className = `doc-status ${doc.cls}`;
  $("docStatus").hidden = !doc.status;
}

function setDocStatus(status, cls = "") {
  Object.assign(doc, { status, cls });
  renderDocPanel();
}

function download(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
  const a = el("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function makeDoc(topicIndex = state.pick ?? 0) {
  const topic = topics[topicIndex];
  const items = docItems(topic?.problems || []);
  if (!items.length || doc.busy) return;
  const { num, label } = splitName(topic.name, topicIndex);
  // Screenshots of other sites' pages need this permission (asked only once).
  const granted = await chrome.permissions.request({ origins: ["<all_urls>"] });
  if (!granted) {
    setDocStatus("Screenshots need permission to capture the submission pages. Press the button again and choose Allow.", "err");
    return;
  }
  doc.busy = true;
  renderTopics();
  setDocStatus("A window opens and steps through your submissions. Leave it on screen until it closes.");
  try {
    const done = await collectEvidence(items, {
      onProgress: (i, it) => setDocStatus(`Reading ${i + 1} of ${items.length}: ${it.title}. Leave the new window on screen.`),
      onNeedsUser: showAlert,
      onLog: (m) => log(`Word document: ${m}`),
    });
    const range = currentRange();
    const preset = PRESETS.find(([k]) => k === state.rangeChoice.preset)?.[1] || "";
    const judges = [...new Set(done.map((d) => JUDGES[d.judge].label))].join(", ");
    const bytes = buildDocx({
      title: `Topic ${num}: ${label}`,
      subtitle: `${preset === "Custom" ? "" : `${preset} · `}${rangeLabel(range)} · ${plural(done.length, "problem")} from ${judges}`,
      items: done.map((d, i) => ({
        heading: `${i + 1}. ${d.title}`,
        links: [{ label: "Problem", url: d.problemUrl }, { label: "Submission", url: d.subUrl }],
        code: d.code, image: d.image, imageNote: d.imageNote,
      })),
    });
    const name = `Topic ${num} ${label} ${isoDate(new Date())}.docx`.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ");
    download(bytes, name);
    const gaps = done.filter((d) => !d.code || !d.image).length;
    setDocStatus(gaps
      ? `Saved "${name}" to Downloads. ${plural(gaps, "problem")} still need${gaps === 1 ? "s" : ""} code or a screenshot added by hand; look for the red notes.`
      : `Saved "${name}" to Downloads. Upload it in the form's "other online judges" option.`, gaps ? "warn" : "ok");
  } catch (e) {
    log(`Word document failed: ${e.stack || e.message}`);
    setDocStatus(`Couldn't make the document: ${e.message}`, "err");
  } finally {
    doc.busy = false;
    showAlert("");
    renderTopics();
  }
}

function showAlert(msg) {
  $("alert").textContent = msg || "";
  $("alert").hidden = !msg;
}

function log(msg) {
  $("log").textContent += `[${new Date().toLocaleTimeString()}] ${msg}\n`;
}

async function copy(text, btn) {
  await navigator.clipboard.writeText(text);
  const old = btn.textContent;
  btn.textContent = "Copied";
  btn.classList.add("copied");
  setTimeout(() => { btn.textContent = old; btn.classList.remove("copied"); }, 1400);
}

// ------------------------------------------------------------------ detection

function askUsernames() {
  const judges = judgesInSet();
  $("userFields").replaceChildren(...judges.map((j) =>
    el("label", { className: "ufield" },
      codeChip(j),
      el("span", { textContent: JUDGES[j].label }),
      el("input", { id: `u_${j}`, value: state.usernames[j] || "", autocomplete: "off", spellcheck: false,
        placeholder: "username" }))));
  const dlg = $("userDialog");
  dlg.returnValue = "";
  dlg.showModal();
  dlg.querySelector("input")?.focus();
  return new Promise((resolve) => {
    dlg.addEventListener("close", () => {
      if (dlg.returnValue !== "ok") return resolve(null);
      for (const j of judges) state.usernames[j] = $(`u_${j}`).value.trim();
      saveSync();
      resolve(judges.filter((j) => state.usernames[j]));
    }, { once: true });
  });
}

async function detect() {
  const judges = await askUsernames();
  if (!judges?.length) return;

  const range = currentRange();
  const key = rangeKey(range);
  const problems = [...new Map(topics.flatMap((t) => t.problems).map((p) => [p.key, p])).values()];

  state.running = true;
  showAlert("");
  $("log").textContent = "";
  log(`Time frame: ${rangeLabel(range)}`);
  const fetcher = makeFetcher({ onNeedsUser: showAlert, onLog: log });

  for (const j of judges) {
    const user = state.usernames[j];
    state.live[j] = { busy: true, msg: "" };
    renderAll();
    const ctx = {
      ...fetcher,
      log: (m) => log(`${JUDGES[j].label}: ${m}`),
      progress: (m) => { state.live[j].msg = m; renderSites(); },
    };
    let siteResult;
    try {
      const { hits, notes } = await JUDGES[j].scan(problems.filter((p) => p.judge === j), user, range, ctx, state.settings);
      siteResult = { user, scannedAt: Date.now(), hits, notes };
      log(`${JUDGES[j].label}: ${Object.keys(hits).length} problems from the set found`);
    } catch (e) {
      const prev = state.results[key]?.sites?.[j];
      const keep = prev?.user === user && Object.keys(prev.hits || {}).length ? prev : null;
      siteResult = keep
        ? { ...keep, error: e.message, stale: true }
        : { user, scannedAt: Date.now(), hits: {}, notes: [], error: e.message };
      log(`${JUDGES[j].label} failed: ${e.stack || e.message}`);
    }
    showAlert("");
    state.results[key] ??= { savedAt: 0, sites: {} };
    state.results[key].savedAt = Date.now();
    state.results[key].sites[j] = siteResult;
    delete state.live[j];
    await saveResults();
    renderAll();
  }

  await fetcher.cleanup();
  state.running = false;
  renderAll();
}

$("detect").addEventListener("click", detect);
$("copyAll").addEventListener("click", (e) => copy($("output").value, e.currentTarget));
$("makeDoc").addEventListener("click", () => makeDoc(state.pick ?? 0));
$("topicPick").addEventListener("change", (e) => { setDocStatus(""); pickTopic(Number(e.target.value)); });

// ------------------------------------------------------------------ settings

$("openSettings").addEventListener("click", () => {
  $("threshold").value = state.settings.threshold;
  $("includeAttempts").checked = state.settings.includeAttempts;
  $("cppOnly").checked = state.settings.cppOnly !== false;
  $("problemSet").value = (state.customSet || DEFAULT_PROBLEM_SET).trim();
  $("settingsDialog").returnValue = "";
  $("settingsDialog").showModal();
});

$("resetSet").addEventListener("click", () => { $("problemSet").value = DEFAULT_PROBLEM_SET.trim(); });

$("clearResults").addEventListener("click", async () => {
  if (!confirm("Forget all saved results for every time frame?")) return;
  state.results = {};
  await chrome.storage.local.set({ results: {} });
  renderAll();
});

$("settingsDialog").addEventListener("close", async () => {
  if ($("settingsDialog").returnValue !== "ok") return;
  state.settings.threshold = Math.max(1, Number($("threshold").value) || 5);
  state.settings.includeAttempts = $("includeAttempts").checked;
  state.settings.cppOnly = $("cppOnly").checked;
  const text = $("problemSet").value.trim();
  state.customSet = text && text !== DEFAULT_PROBLEM_SET.trim() ? text : null;
  await chrome.storage.local.set({ customSet: state.customSet });
  await saveSync();
  topics = parseProblemSet(state.customSet || DEFAULT_PROBLEM_SET, FIRST_TOPIC_NAME);
  renderAll();
});

// Results saved from another open copy of this page.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.results && !state.running) {
    state.results = changes.results.newValue || {};
    renderAll();
  }
});

await load();
renderAll();
