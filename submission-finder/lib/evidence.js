// Collects homework evidence for MarisaOJ / AtCoder / CSES submissions:
// opens each submission page in a window of its own, reads the source code
// and takes a screenshot with the verdict in view.
//
// Taking screenshots needs the optional "<all_urls>" permission (Chrome's rule
// for tabs.captureVisibleTab); app.js asks for it when the button is pressed.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitLoaded(tabId, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const tab = await chrome.tabs.get(tabId);
    if (tab.status === "complete" && !/just a moment|attention required/i.test(tab.title || "")) return true;
    await sleep(400);
  }
  return false;
}

// Runs inside the submission page (MAIN world, so editor objects are visible).
function readSubmission() {
  const cands = [];
  const push = (s) => { if (typeof s === "string" && s.trim().length > 10) cands.push(s); };
  try { if (window.ace) document.querySelectorAll(".ace_editor").forEach((e) => push(window.ace.edit(e).getValue())); } catch { /* not ace */ }
  document.querySelectorAll(".CodeMirror").forEach((e) => { try { push(e.CodeMirror?.getValue()); } catch { /* not CodeMirror */ } });
  try { window.monaco?.editor?.getModels?.().forEach((m) => push(m.getValue())); } catch { /* not monaco */ }
  document.querySelectorAll("textarea").forEach((t) => push(t.value));
  document.querySelectorAll("pre, code").forEach((p) => push(p.innerText));
  const looksLikeCode = (s) => /#include|int\s+main\s*\(|using\s+namespace|cin\s*>>|cout\s*<<|scanf\s*\(|printf\s*\(/.test(s);
  cands.sort((a, b) => (looksLikeCode(b) - looksLikeCode(a)) || b.length - a.length);

  // Bring the verdict into view for the screenshot.
  const VERDICT = /^(AC|Accepted|ACCEPTED|Correct|Full score|100(\.0+)?\s*(\/\s*100)?)$/i;
  let verdict = null;
  for (const el of document.querySelectorAll("span, td, th, b, strong, div, a, p, li, label")) {
    if (el.children.length > 1) continue;
    const t = el.textContent.trim();
    if (t.length <= 24 && VERDICT.test(t) && el.getClientRects().length) { verdict = el; break; }
  }
  if (verdict) verdict.scrollIntoView({ block: "center" });
  else window.scrollTo(0, 0);
  return {
    code: cands[0] || "",
    verdictFound: !!verdict,
    url: location.href,
    // CSES answers 404 for a result page you can't see (for example when logged out)
    loginPage: /\/login\b/i.test(location.pathname) || !!document.querySelector("input[type=password]") ||
      /\b40[134]\b|not found/i.test(document.title),
  };
}

async function decodeShot(dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const bmp = await createImageBitmap(blob);
  const img = { bytes: new Uint8Array(await blob.arrayBuffer()), width: bmp.width, height: bmp.height, type: "png" };
  bmp.close();
  return img;
}

/**
 * items: [{ title, judge, subUrl, problemUrl }]
 * returns the same items with { code, image, imageNote } added.
 */
export async function collectEvidence(items, { onProgress, onNeedsUser, onLog } = {}) {
  if (!items.length) return [];
  const win = await chrome.windows.create({ url: items[0].subUrl, focused: true, width: 1280, height: 900, type: "normal" });
  const tabId = win.tabs[0].id;
  const out = [];
  try {
    for (const [i, it] of items.entries()) {
      onProgress?.(i, it);
      if (i > 0) await chrome.tabs.update(tabId, { url: it.subUrl });
      await sleep(300);
      if (!(await waitLoaded(tabId, 30000))) {
        await chrome.windows.update(win.id, { focused: true });
        onNeedsUser?.("Please complete the security check in the window that opened. I'll continue automatically.");
        if (!(await waitLoaded(tabId, 180000))) throw new Error("the security check wasn't completed");
        onNeedsUser?.("");
      }
      await sleep(700); // let the page finish drawing code and verdicts
      const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: readSubmission });
      const entry = { ...it, code: page.code, image: null, imageNote: "" };
      if (page.loginPage) {
        entry.code = "";
        entry.imageNote = `(${new URL(it.subUrl).host} didn't show this submission. Log in to it in this Chrome, then make the document again.)`;
        onLog?.(`${it.title}: the submission page asked for a login`);
      } else {
        await sleep(350);
        try {
          await chrome.windows.update(win.id, { focused: true });
          entry.image = await decodeShot(await chrome.tabs.captureVisibleTab(win.id, { format: "png" }));
          if (!page.verdictFound) onLog?.(`${it.title}: couldn't find the verdict on the page; the screenshot shows the top of it`);
        } catch (e) {
          entry.imageNote = `(Screenshot failed: ${e.message})`;
          onLog?.(`${it.title}: screenshot failed: ${e.message}`);
        }
        if (!page.code) onLog?.(`${it.title}: couldn't find the code on ${page.url}`);
      }
      out.push(entry);
      await sleep(550); // captureVisibleTab allows about two calls a second
    }
  } finally {
    try { await chrome.windows.remove(win.id); } catch { /* already closed */ }
  }
  return out;
}
