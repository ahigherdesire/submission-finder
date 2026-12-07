// Pure parsing helpers (no DOM, no chrome.* APIs) so they also run in Node tests.

// ------------------------------------------------------------ problem set

/**
 * Parse the problem set text into topics.
 * - "Title<TAB>URL" lines are problems.
 * - "## Name" starts a section inside the current topic.
 * - "# Name", or any other line without a URL, starts a new topic.
 * - Problems before the first heading go into a topic called `firstTopicName`.
 */
export function parseProblemSet(text, firstTopicName = "Untitled") {
  const topics = [];
  let current = null;
  let section = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(.*?)\s*(https?:\/\/\S+)\s*$/);
    if (!m) {
      const h = line.match(/^(#+)\s*(.*)$/);
      const name = (h ? h[2] : line).replace(/\s+/g, " ");
      if (h && h[1].length >= 2) {
        if (!current) topics.push((current = { name: firstTopicName, problems: [] }));
        section = name;
      } else {
        topics.push((current = { name, problems: [] }));
        section = null;
      }
      continue;
    }
    if (!current) {
      current = { name: firstTopicName, problems: [] };
      topics.push(current);
    }
    const title = m[1].replace(/[\s\-–—:|]+$/, "").trim() || m[2];
    const id = identifyProblem(m[2]);
    current.problems.push({
      title,
      section,
      url: m[2],
      ...id,
      key: id.judge ? `${id.judge}:${id.problemId}` : `unknown:${m[2]}`,
    });
  }
  return topics.filter((t) => t.problems.length);
}

/** Work out which judge a problem URL belongs to and its id there. */
export function identifyProblem(url) {
  let u;
  try { u = new URL(url); } catch { return { judge: null }; }
  const host = u.hostname.replace(/^www\./, "");
  const path = u.pathname.replace(/\/+$/, "");
  let m;
  if (host === "codebreaker.xyz" && (m = path.match(/^\/problem\/([^/]+)$/)))
    return { judge: "codebreaker", problemId: decodeURIComponent(m[1]) };
  if (host === "marisaoj.com" && (m = path.match(/^\/problem\/([^/]+)$/)))
    return { judge: "marisaoj", problemId: decodeURIComponent(m[1]) };
  if (host === "atcoder.jp" && (m = path.match(/^\/contests\/([^/]+)\/tasks\/([^/]+)$/)))
    return { judge: "atcoder", contestId: m[1], problemId: m[2] };
  if (host === "cses.fi" && (m = path.match(/^\/problemset\/(?:task|view)\/(\d+)$/)))
    return { judge: "cses", problemId: m[1] };
  return { judge: null };
}

// ------------------------------------------------------------ html helpers

export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", plus: "+" };

/** Decode HTML entities, e.g. AtCoder's "C&#43;&#43;23" -> "C++23". */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED_ENTITIES[e.toLowerCase()] ?? whole;
  });
}

/** Strip tags, decode entities and collapse whitespace. */
export function textOf(html) {
  return decodeEntities(html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Split an HTML page into table rows that link to a submission.
 * `idPattern` is a regex source whose first group is the submission id.
 * Returns [{ id, html, text }] in page order.
 */
export function submissionRows(html, idPattern) {
  const idRe = new RegExp(idPattern);
  const rows = [];
  for (let chunk of html.split(/<tr[\s>]/i).slice(1)) {
    const end = chunk.search(/<\/tr>/i);
    if (end >= 0) chunk = chunk.slice(0, end);
    const m = chunk.match(idRe);
    if (!m) continue;
    rows.push({ id: Number(m[1]), html: chunk, text: textOf("<x " + chunk) });
  }
  return rows;
}

/** Problem id linked from a row, e.g. "/problem/helloworld" -> "helloworld". */
export function rowProblemId(rowHtml) {
  const m = rowHtml.match(/href=["'](?:https?:\/\/[^/"']+)?\/problems?\/([^"'/?#]+)/i);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Does this row link to the given problem id (exact id, not a prefix)? */
export function rowHasProblem(row, problemId) {
  return new RegExp(`/problems?/${escapeRe(problemId)}(?![\\w-])`, "i").test(row.html);
}

/** Does this row mention the username as a whole word? */
export function rowHasUser(row, user, caseSensitive = false) {
  const re = new RegExp(`(^|[^\\w])${escapeRe(user)}($|[^\\w])`, caseSensitive ? "" : "i");
  return re.test(row.text) || re.test(row.html);
}

const VERDICTS = [
  ["Accepted", /\baccepted\b/i],
  ["AC", /(^|[^\w])AC([^\w]|$)/],
  ["Wrong Answer", /\bwrong answer\b|(^|[^\w])WA([^\w]|$)/i],
  ["Time Limit Exceeded", /\btime limit\b|(^|[^\w])TLE([^\w]|$)/i],
  ["Memory Limit Exceeded", /\bmemory limit\b|(^|[^\w])MLE([^\w]|$)/i],
  ["Runtime Error", /\bruntime error\b|(^|[^\w])RTE?([^\w]|$)/i],
  ["Compile Error", /\bcompil\w* error\b|(^|[^\w])CE([^\w]|$)/i],
  ["Pending", /\b(pending|judging|queued|waiting)\b|(^|[^\w])WJ([^\w]|$)/i],
];

/** Best-effort verdict from a row's text. Returns null when unknown. */
export function guessVerdict(text) {
  for (const [name, re] of VERDICTS) if (re.test(text)) return name;
  return null;
}

export const isAcceptedVerdict = (v) => v === "Accepted" || v === "AC";

/** Codebreaker shows a score badge; 100 means full marks. */
export function codebreakerScore(rowHtml) {
  const m = rowHtml.match(/class="[^"]*badge[^"]*"[^>]*>\s*([\d.]+)\s*</i);
  return m ? Number(m[1]) : null;
}

/** Codebreaker marks a full-score submission with a green "badge-success". */
export const codebreakerAccepted = (rowHtml) =>
  /class="[^"]*\bbadge-success\b/i.test(rowHtml) || codebreakerScore(rowHtml) === 100;

/** Text of each <td> in a table row. */
export function rowCells(rowHtml) {
  return [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => textOf(m[1]));
}

export const isCpp = (language) => /^\s*C\+\+/i.test(language || "");

/** Href of the first link whose text is `label` (e.g. MarisaOJ's "Results" tab). */
export function linkByText(html, label) {
  const re = new RegExp(`<a\\b[^>]*href=["']([^"']+)["'][^>]*>\\s*(?:<[^>]+>\\s*)*${escapeRe(label)}\\s*<`, "i");
  const m = html.match(re);
  return m ? m[1].replace(/&amp;/g, "&") : null;
}

/** Looks like a Cloudflare interstitial / challenge page. */
export function isChallengePage(html) {
  if (/<title>\s*Just a moment\.\.\.\s*<\/title>/i.test(html)) return true;
  const head = html.slice(0, 20000);
  return /challenges\.cloudflare\.com|__cf_chl_/i.test(head) &&
    /Performing security verification|Checking your browser/i.test(head);
}

// ------------------------------------------------------------ time

const UNIT_MS = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 };

/**
 * Find a timestamp in a row's text and return epoch ms (or null).
 * `tzHours` is the site's timezone when the text has no offset.
 */
export function parseTime(text, tzHours, now = Date.now()) {
  const at = (y, mo, d, h, mi, s, offMin) =>
    Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s || 0)) - offMin * 6e4;
  const tz = tzHours * 60;
  let m;
  // 2026-11-29 18:24:31(+0900)
  if ((m = text.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(Z|[+-]\d{2}:?\d{2})?/))) {
    let off = tz;
    if (m[7] === "Z") off = 0;
    else if (m[7]) {
      const sign = m[7][0] === "-" ? -1 : 1;
      const digits = m[7].replace(/[^\d]/g, "");
      off = sign * (+digits.slice(0, 2) * 60 + +digits.slice(2, 4));
    }
    return at(m[1], m[2], m[3], m[4], m[5], m[6], off);
  }
  // 18:24:31 29/11/2026
  if ((m = text.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?,?\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/)))
    return at(m[6], m[5], m[4], m[1], m[2], m[3], tz);
  // 29/11/2026 18:24(:31)
  if ((m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/)))
    return at(m[3], m[2], m[1], m[4], m[5], m[6], tz);
  // 29/11/2026
  if ((m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)))
    return at(m[3], m[2], m[1], 12, 0, 0, tz);
  // "3 hours ago"
  if ((m = text.match(/\b(\d+|an?)\s+(second|minute|hour|day|week|month|year)s?\s+ago\b/i))) {
    const n = /^an?$/i.test(m[1]) ? 1 : +m[1];
    return now - n * UNIT_MS[m[2].toLowerCase()];
  }
  return null;
}

/** Hours ahead of UTC in a time zone at a given instant, e.g. 2 or 3 for Europe/Helsinki. */
export function zoneOffsetHours(ms, timeZone) {
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" })
      .formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName")?.value || "";
    const m = name.match(/GMT([+-]\d+)(?::(\d+))?/);
    return m ? Number(m[1]) + Math.sign(Number(m[1])) * Number(m[2] || 0) / 60 : 0;
  } catch {
    return null;
  }
}

/** Like parseTime, but for a site that shows local time in a named zone (handles DST). */
export function parseZonedTime(text, timeZone, now = Date.now()) {
  const guess = parseTime(text, 0, now);
  if (guess == null) return null;
  const off = zoneOffsetHours(guess, timeZone);
  return off == null ? guess : guess - off * 36e5;
}

export const inRange = (t, range) =>
  t == null || ((range.from == null || t >= range.from) && (range.to == null || t <= range.to));
