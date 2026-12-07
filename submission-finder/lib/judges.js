// Per-site scanners.
//
//   scan(problems, user, range, ctx, settings) -> { hits, notes }
//     problems: the problem-set entries for this site
//     range:    { from: ms|null, to: ms|null }
//     hits:     { [problem.key]: { state: "ac"|"attempt", url, verdict, time } }
//               "ac" = latest accepted submission in range,
//               "attempt" = no AC in range, latest submission of any verdict
//     notes:    human-readable remarks shown in the UI
//
// settings.cppOnly (default true): only C++ submissions count as accepted,
// matching the homework rules. An AC in another language shows up as an
// attempt with its language as the verdict.
//
// `ctx` supplies I/O so this file runs in the extension and in Node:
//   ctx.getPage(url) -> { text, url, status }, ctx.getJson(url),
//   ctx.sleep(ms), ctx.log(msg), ctx.progress(msg)

import {
  submissionRows, rowProblemId, rowHasUser, guessVerdict, isAcceptedVerdict,
  codebreakerScore, codebreakerAccepted, rowCells, isCpp, linkByText,
  parseTime, parseZonedTime, inRange, textOf,
} from "./parse.js";

const cppOnly = (settings) => settings?.cppOnly !== false;

/** Apply the C++ rule: returns { ac, verdict } for a submission. */
function judge(accepted, language, verdict, settings) {
  if (accepted && cppOnly(settings) && language && !isCpp(language)) {
    return { ac: false, verdict: `AC in ${language}, not C++` };
  }
  return { ac: accepted, verdict };
}

/** Keep the best submission per problem: newest AC, else newest of anything. */
function collect(subs) {
  const hits = {};
  for (const s of subs) {
    const cur = hits[s.key];
    const newer = !cur || (s.time ?? 0) > (cur.time ?? 0) || ((s.time ?? 0) === (cur.time ?? 0) && s.id > cur.id);
    if (!cur || (s.ac && cur.state !== "ac") || (s.ac === (cur.state === "ac") && newer)) {
      hits[s.key] = { state: s.ac ? "ac" : "attempt", url: s.url, verdict: s.verdict, time: s.time, id: s.id };
    }
  }
  return hits;
}

// ---------------------------------------------------------------- Codebreaker
// Walks your public submission list (25 per page, newest first) until it
// passes the start of the time frame. A submission is accepted when its score
// badge is green ("badge-success"); column 6 is the language. Times on the
// site are Singapore time (UTC+8).

async function scanCodebreaker(problems, user, range, ctx, settings) {
  const byId = new Map(problems.map((p) => [p.problemId, p]));
  const subs = [];
  const notes = [];
  let total = 0;
  for (let page = 1; page <= 400; page++) {
    ctx.progress(`page ${page}`);
    const url = `https://codebreaker.xyz/submissions?username=${encodeURIComponent(user)}` + (page > 1 ? `&page=${page}` : "");
    const { text } = await ctx.getPage(url);
    const rows = submissionRows(text, String.raw`href="/submission/(\d+)"`).filter((r) => rowHasUser(r, user, true));
    total += rows.length;
    let passedStart = false;
    for (const r of rows) {
      const time = parseTime(r.text, 8);
      if (range.from != null && time != null && time < range.from) { passedStart = true; continue; }
      if (!inRange(time, range)) continue;
      const p = byId.get(rowProblemId(r.html));
      if (!p) continue;
      const score = codebreakerScore(r.html);
      const language = rowCells(r.html)[5] || null;
      const { ac, verdict } = judge(codebreakerAccepted(r.html), language,
        score == null ? null : `${score}/100`, settings);
      subs.push({ key: p.key, id: r.id, time, ac, verdict, url: `https://codebreaker.xyz/submission/${r.id}` });
    }
    if (!rows.length || passedStart) break;
    if (!new RegExp(`page=${page + 1}(?!\\d)`).test(text)) break;
  }
  ctx.log(`read ${total} of your submissions; ${subs.length} are on problems in the set and inside the time frame`);
  if (!total) notes.push(`No submissions found for "${user}". Codebreaker usernames are case-sensitive.`);
  return { hits: collect(subs), notes };
}

// -------------------------------------------------------------------- AtCoder
// First reads the public AtCoder Problems API (kenkoooo.com), which mirrors
// AtCoder submissions. It's quick, but it picks up submissions to old contests
// late, sometimes days late. So every problem it shows no AC for is then
// checked on AtCoder itself: /contests/<c>/submissions/me?f.Task=<task> lists
// your own submissions to that task. That page needs you logged in to AtCoder
// in this browser; without it the API's answer stands.

const ATCODER = "https://atcoder.jp";

async function scanAtcoderProblems(byId, user, range, ctx, settings) {
  const subs = [];
  let from = range.from == null ? 0 : Math.floor(range.from / 1000);
  let fetched = 0;
  for (let i = 0; i < 400; i++) {
    ctx.progress(`${fetched} submissions read`);
    const batch = await ctx.getJson(
      `https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${encodeURIComponent(user)}&from_second=${from}`);
    if (!Array.isArray(batch) || !batch.length) break;
    fetched += batch.length;
    for (const s of batch) {
      const time = s.epoch_second * 1000;
      const p = byId.get(s.problem_id);
      if (!p || !inRange(time, range)) continue;
      const { ac, verdict } = judge(s.result === "AC", s.language, s.result, settings);
      subs.push({
        key: p.key, id: s.id, time, ac, verdict,
        url: `${ATCODER}/contests/${s.contest_id}/submissions/${s.id}`,
      });
    }
    const last = Math.max(...batch.map((s) => s.epoch_second));
    if (batch.length < 500 || (range.to != null && last * 1000 > range.to)) break;
    from = last + 1;
    await ctx.sleep(1100); // the API asks for >= 1s between requests
  }
  ctx.log(`AtCoder Problems: read ${fetched} submissions; ${subs.length} are on problems in the set and inside the time frame`);
  return { subs, fetched };
}

/** Your submissions to one task, read from AtCoder's own "My submissions" page. */
export function parseAtcoderMine(html, user) {
  let rows = submissionRows(html, String.raw`href=["']/contests/[^/"']+/submissions/(\d+)["']`);
  // The page lists only your own submissions; if usernames show, keep the right account's.
  if (user && rows.some((r) => rowHasUser(r, user))) rows = rows.filter((r) => rowHasUser(r, user));
  return rows.map((r) => {
    const status = r.html.match(/class=["'][^"']*\blabel\b[^"']*["'][^>]*>\s*([^<]+?)\s*</i)?.[1] ?? null;
    const language = textOf(r.html.match(/f\.Language=[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? "") || null;
    const contest = r.html.match(/href=["']\/contests\/([^/"']+)\/submissions\/\d+["']/i)[1];
    return {
      id: r.id, contest, language, status,
      accepted: status === "AC",
      time: parseTime(r.text, 9),
    };
  });
}

async function checkOnAtcoder(problems, user, range, ctx, settings) {
  const subs = [];
  for (const [i, p] of problems.entries()) {
    ctx.progress(`checking ${p.problemId} on AtCoder (${i + 1} of ${problems.length})`);
    const page = await ctx.getPage(
      `${ATCODER}/contests/${encodeURIComponent(p.contestId)}/submissions/me?f.Task=${encodeURIComponent(p.problemId)}`);
    if (/\/login\b/i.test(page.url)) return { subs, loggedOut: true };
    for (const s of parseAtcoderMine(page.text, user)) {
      if (!inRange(s.time, range)) continue;
      const { ac, verdict } = judge(s.accepted, s.language, s.status, settings);
      subs.push({ key: p.key, id: s.id, time: s.time, ac, verdict, url: `${ATCODER}/contests/${s.contest}/submissions/${s.id}` });
    }
  }
  return { subs, loggedOut: false };
}

async function scanAtcoder(problems, user, range, ctx, settings) {
  const byId = new Map(problems.map((p) => [p.problemId, p]));
  const notes = [];
  let subs = [];
  let fetched = 0;
  try {
    ({ subs, fetched } = await scanAtcoderProblems(byId, user, range, ctx, settings));
  } catch (e) {
    ctx.log(`AtCoder Problems didn't answer (${e.message}); checking every problem on AtCoder instead`);
  }

  const solved = new Set(subs.filter((s) => s.ac).map((s) => s.key));
  const unsolved = problems.filter((p) => p.contestId && !solved.has(p.key));
  if (unsolved.length) {
    const direct = await checkOnAtcoder(unsolved, user, range, ctx, settings);
    const known = new Set(subs.map((s) => s.id));
    const extra = direct.subs.filter((s) => !known.has(s.id));
    const found = new Set(extra.filter((s) => s.ac).map((s) => s.key)).size;
    ctx.log(direct.loggedOut
      ? "AtCoder: not logged in, so problems AtCoder Problems hasn't caught up on couldn't be checked"
      : `AtCoder: checked ${unsolved.length} problems on the site; found ${found} more solved`);
    subs = subs.concat(extra);
    if (direct.loggedOut) {
      notes.push("Log in to atcoder.jp in this browser to also catch solves AtCoder Problems hasn't picked up yet.");
    }
    if (!fetched && direct.loggedOut && range.from == null) notes.unshift(`No submissions found for "${user}".`);
  }
  return { hits: collect(subs), notes };
}

// ------------------------------------------------------------------- MarisaOJ
// You must be logged in to MarisaOJ in this Chrome. For each problem it opens
// /view/<id>/1, follows the "Results" tab (your submissions to that problem)
// and reads the rows: an accepted one has a cell with class "AC". MarisaOJ is
// behind Cloudflare, so requests go through a marisaoj.com tab when needed.
// Times assume UTC+7.

const MARISA = "https://marisaoj.com";

async function scanMarisa(problems, user, range, ctx, settings) {
  const subs = [];
  const notes = [];
  let unknownTimes = 0;
  let noResultsTab = 0;

  for (const [i, p] of problems.entries()) {
    ctx.progress(`problem ${i + 1} of ${problems.length}`);
    const view = await ctx.getPage(`${MARISA}/view/${encodeURIComponent(p.problemId)}/1`);
    if (/\/login\b/i.test(view.url)) {
      throw new Error("not logged in. Log in to MarisaOJ in this Chrome, then run Auto-detect again.");
    }
    const href = linkByText(view.text, "Results");
    if (!href) { noResultsTab++; ctx.log(`problem ${p.problemId}: no Results tab found`); continue; }
    const results = await ctx.getPage(new URL(href, view.url).toString());

    // Only the submissions table, if the page marks it.
    const start = results.text.search(/class=["'][^"']*\bsubmissions\b/i);
    let rows = submissionRows(start >= 0 ? results.text.slice(start) : results.text, String.raw`href=["']/submission/(\d+)`);
    // The tab should list only your submissions; if usernames are shown, keep yours.
    if (rows.some((r) => rowHasUser(r, user))) rows = rows.filter((r) => rowHasUser(r, user));

    for (const r of rows) {
      const time = parseTime(r.text, 7);
      if (time == null) unknownTimes++;
      if (!inRange(time, range)) continue;
      const accepted = /<td\b[^>]*class=["'][^"']*\bAC\b/i.test(r.html) || isAcceptedVerdict(guessVerdict(r.text));
      const language = rowCells(r.html).find((c) => /^(C\+\+|C\b|Python|Pypy|Java|Pascal|Rust|Go\b|JavaScript)/i.test(c)) ||
        (/C\+\+/.test(r.text) ? "C++" : null);
      const { ac, verdict } = judge(accepted, language, accepted ? "AC" : guessVerdict(r.text), settings);
      subs.push({ key: p.key, id: r.id, time, ac, verdict, url: `${MARISA}/submission/${r.id}` });
    }
  }
  ctx.log(`${subs.length} submissions on problems in the set and inside the time frame`);
  if (noResultsTab === problems.length && problems.length) {
    notes.push("Couldn't find the Results tab on any problem page. Make sure you're logged in to MarisaOJ.");
  }
  if (unknownTimes) notes.push("Some MarisaOJ submission times couldn't be read, so those weren't filtered by time frame.");
  return { hits: collect(subs), notes };
}

// ----------------------------------------------------------------------- CSES
// You must be logged in to cses.fi in this Chrome. /problemset/view/<id> lists
// your own submissions to that task: a full-score one has a cell with class
// "task-score ... full", and each row links to /problemset/result/<id>/.
// Times on the site are Finnish time (Europe/Helsinki).

const CSES = "https://cses.fi";

async function scanCses(problems, user, range, ctx, settings) {
  const subs = [];
  const notes = [];
  let account = null;
  for (const [i, p] of problems.entries()) {
    ctx.progress(`task ${i + 1} of ${problems.length}`);
    const page = await ctx.getPage(`${CSES}/problemset/view/${encodeURIComponent(p.problemId)}/`);
    account ??= page.text.match(/class=["']account["'][^>]*href=["']\/user\/[^"']*["'][^>]*>\s*([^<]+?)\s*</i)?.[1]
      ?? page.text.match(/href=["']\/user\/[^"']*["'][^>]*class=["']account["'][^>]*>\s*([^<]+?)\s*</i)?.[1] ?? null;
    if (page.status === 404 || /class=["']account["'][^>]*href=["']\/login/i.test(page.text)) {
      throw new Error("not logged in. Log in to cses.fi in this Chrome, then run Auto-detect again.");
    }
    const rows = submissionRows(page.text, String.raw`href=["']/problemset/result/(\d+)/?["']`);
    for (const r of rows) {
      const time = parseZonedTime(r.text, "Europe/Helsinki");
      if (!inRange(time, range)) continue;
      const accepted = /class=["'][^"']*\btask-score\b[^"']*\bfull\b/i.test(r.html);
      const language = rowCells(r.html).find((c) => /^(C\+\+|C$|Python|PyPy|Java|Rust|Pascal|Haskell|Node|Ruby|Scala|Assembly|Go$)/i.test(c)) || null;
      const { ac, verdict } = judge(accepted, language, accepted ? "Full score" : "Not full score", settings);
      subs.push({ key: p.key, id: r.id, time, ac, verdict, url: `${CSES}/problemset/result/${r.id}/` });
    }
  }
  if (account) {
    ctx.log(`logged in to CSES as ${account}`);
    if (user && account.toLowerCase() !== user.toLowerCase()) {
      notes.push(`Chrome is logged in to CSES as "${account}", not "${user}". Results are for ${account}.`);
    }
  }
  ctx.log(`${subs.length} submissions on tasks in the set and inside the time frame`);
  return { hits: collect(subs), notes };
}

export const JUDGES = {
  codebreaker: { label: "Codebreaker", short: "CB", scan: scanCodebreaker },
  marisaoj: { label: "MarisaOJ", short: "MOJ", scan: scanMarisa },
  atcoder: { label: "AtCoder", short: "ATC", scan: scanAtcoder },
  cses: { label: "CSES", short: "CSES", scan: scanCses },
};
