// Fetching for the extension page.
//
// First tries a normal fetch with your cookies. If a site answers with a
// Cloudflare challenge (MarisaOJ does), it repeats the request from inside a
// real tab on that site, where your browser has already passed the check.

import { isChallengePage } from "./parse.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lastHit = new Map(); // host -> timestamp, to be polite
const ownedTabs = new Set();

async function throttle(url, gap = 350) {
  const host = new URL(url).host;
  const wait = (lastHit.get(host) || 0) + gap - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(host, Date.now());
}

const isErrorPage = (e) => /error page/i.test(e?.message || "");

/**
 * What the tab is showing: "ready" (the site's own page, so we can run code in
 * it), "check" (a Cloudflare check), "error" (the browser's own error page,
 * e.g. the load failed) or "loading".
 */
async function tabState(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (tab.status !== "complete") return "loading";
  if (/just a moment|attention required/i.test(tab.title || "")) return "check";
  try {
    await chrome.scripting.executeScript({ target: { tabId }, func: () => true });
    return "ready";
  } catch (e) {
    if (isErrorPage(e)) return "error";
    throw e;
  }
}

/** Wait until the tab is ready. Reloads an error page once along the way. */
async function waitForTabReady(tabId, timeoutMs, reloads = { left: 1 }) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const state = await tabState(tabId);
    if (state === "ready") return true;
    if (state === "error" && reloads.left > 0) {
      reloads.left--;
      await chrome.tabs.reload(tabId);
      await sleep(1500);
      continue;
    }
    await sleep(500);
  }
  return false;
}

async function tabFor(origin, onNeedsUser) {
  let [tab] = await chrome.tabs.query({ url: origin + "/*" });
  if (!tab) {
    tab = await chrome.tabs.create({ url: origin + "/", active: false });
    ownedTabs.add(tab.id);
  }
  if (await waitForTabReady(tab.id, 15000)) return tab;

  // The site wants a human (a Cloudflare check), or the page won't load on its
  // own: bring the tab forward and wait for them. The user can reload it too.
  const state = await tabState(tab.id);
  await chrome.tabs.update(tab.id, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
  onNeedsUser?.(state === "error"
    ? `${origin} didn't load in the tab that just opened. Reload that tab, and pass the check or log in if it asks. I'll continue automatically.`
    : `Please complete the check on ${origin} in the tab that just opened. I'll continue automatically.`);
  if (await waitForTabReady(tab.id, 180000, { left: 0 })) return tab;
  throw new Error((await tabState(tab.id)) === "error"
    ? `${origin} wouldn't load in a tab (the browser showed an error page)`
    : `${origin} is still showing a security check`);
}

async function fetchInTab(url, credentials, onNeedsUser) {
  const origin = new URL(url).origin;
  for (let attempt = 0; attempt < 3; attempt++) {
    const tab = await tabFor(origin, onNeedsUser);
    let result;
    try {
      [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        args: [url, credentials],
        func: async (u, creds) => {
          const r = await fetch(u, { credentials: creds });
          return { text: await r.text(), url: r.url, status: r.status };
        },
      });
    } catch (e) {
      // The tab navigated to an error page between the check and the request
      // (e.g. Cloudflare's reload after a check). Go round again.
      if (!isErrorPage(e)) throw e;
      await sleep(1000);
      continue;
    }
    if (!isChallengePage(result.text)) return result;
    // The tab's clearance expired; reload it so the check runs again.
    await chrome.tabs.reload(tab.id);
    await sleep(1500);
  }
  throw new Error(`${origin} keeps failing to load from a tab on that site`);
}

// Only these sites get your cookies (MarisaOJ, CSES and AtCoder's "My
// submissions" show your submissions only when you are logged in; MarisaOJ
// also needs its Cloudflare clearance). Everything else is fetched signed-out,
// so it sees the same public pages whether or not you're logged in there.
const COOKIE_ORIGINS = new Set(["https://marisaoj.com", "https://cses.fi", "https://atcoder.jp"]);

export function makeFetcher({ onNeedsUser, onLog } = {}) {
  const needsTab = new Set(); // origins known to need the in-tab route

  async function getPage(url) {
    await throttle(url);
    const origin = new URL(url).origin;
    const credentials = COOKIE_ORIGINS.has(origin) ? "include" : "omit";
    if (!needsTab.has(origin)) {
      // Retry dropped connections and 5xx answers a few times before giving up.
      for (let attempt = 1; ; attempt++) {
        let failure;
        try {
          const r = await fetch(url, { credentials });
          const text = await r.text();
          if (isChallengePage(text)) {
            onLog?.(`${origin} returned a security check; switching to a tab on that site`);
            needsTab.add(origin);
            break;
          }
          // 403/429 from Cloudflare without a challenge page means "not from here";
          // a real tab on the site usually gets through.
          if (r.status < 500 && r.status !== 403 && r.status !== 429) return { text, url: r.url, status: r.status };
          failure = `HTTP ${r.status}`;
        } catch (e) {
          failure = e.message;
        }
        if (attempt >= 4) {
          onLog?.(`${new URL(url).host}: direct requests keep failing (${failure}); trying from a tab on that site`);
          needsTab.add(origin);
          break;
        }
        onLog?.(`${new URL(url).host}: ${failure}, retrying (${attempt}/3)`);
        await sleep(1000 * 2 ** (attempt - 1));
      }
    }
    // Inside the site's own tab the request is same-origin, so it carries the
    // tab's Cloudflare clearance cookie.
    try {
      return await fetchInTab(url, "include", onNeedsUser);
    } catch (e) {
      throw new Error(`couldn't load ${url} (${e.message})`);
    }
  }

  async function getJson(url) {
    await throttle(url);
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
    return r.json();
  }

  async function cleanup() {
    for (const id of ownedTabs) {
      try { await chrome.tabs.remove(id); } catch { /* already closed */ }
    }
    ownedTabs.clear();
  }

  return { getPage, getJson, sleep, cleanup };
}
