# Submission Finder

A Chrome extension for competitive-programming homework. Pick a time frame and it finds your latest accepted **C++** submission for every problem in the class problem set on **Codebreaker**, **MarisaOJ**, **AtCoder** and **CSES**. It shows how close each topic is to the weekly target and gives you the `Title – Submission URL` lines ready to paste into the homework form.

## Install

1. Download this repo (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `submission-finder` folder.
4. Click the Submission Finder icon in the toolbar. It opens in a tab.

## Use

1. Choose a time frame: Today, This week, Last 7 days, This month, Last 30 days, All time or Custom.
2. Press **Auto-detect** and enter your usernames. They're saved for next time; leave a site blank to skip it.
3. Read the line at the top. Each station is a topic, and it turns green once that topic has the target number of solved problems (5 by default). The first unfinished topic is marked **Next**.
4. Hand in one topic at a time. Pick it in **Hand in a topic**, or click its station on the line:
   - **Codebreaker:** press **Copy lines** and paste the `Title – URL` lines into the form's Codebreaker option.
   - **MarisaOJ, AtCoder and CSES:** press **Make Word document**. A window opens and steps through that topic's accepted submissions, reading your code and screenshotting the AC verdict. It then saves `Topic <n> <name> <date>.docx` to Downloads. Upload that in the form's "other online judges" option.

   Each topic's header also has its own Copy and Word doc buttons.

Results are saved per time frame and per site. If one site fails, the others still count, and you keep what that site found last time.

## The Word document

Each problem gets its own page with:
- its name, plus links to the problem and your submission
- your AC code
- a screenshot of the submission page, scrolled to the AC verdict

The first time you make a document, Chrome asks for permission to capture pages. Chrome only lets extensions take screenshots with access to all sites. The extension uses it only for the submission pages it opens.

Leave the window that opens on screen until it closes by itself. If MarisaOJ shows a Cloudflare check, complete it in that window and the run continues. If the code or screenshot is missing for a problem (for example because you're logged out of CSES), the document says so in red on that page, so you can fix it by hand.

## Sites

| Site | How it reads your submissions | You need to |
|---|---|---|
| Codebreaker | Your public submission list | Type your username exactly. It's case-sensitive. |
| AtCoder | The public [AtCoder Problems](https://kenkoooo.com/atcoder/) API, then AtCoder's own "My submissions" page for any problem it shows no AC for. AtCoder Problems can pick up solves on old contests days late. | Be logged in to atcoder.jp in this Chrome, so those late solves are found. |
| MarisaOJ | Each problem's Results tab | Be logged in to marisaoj.com in this Chrome. If Cloudflare asks for a check, complete it in the tab that opens. |
| CSES | Each task page | Be logged in to cses.fi in this Chrome. |

Codeforces problems in the set are shown but not supported.

## Settings

- **Problems needed per topic**: the weekly target. Default 5.
- **Only count C++ submissions**: on by default, matching the homework rule. An accepted submission in another language shows as an attempt that says which language it was in.
- **Put unaccepted attempts in the answer too**: off by default.
- **Problem set**: edit the built-in list. Put one problem per line as `Title<TAB>URL`. `# Name` starts a topic and `## Name` starts a section inside it.

## Privacy

Everything runs in your browser. The extension talks only to the four judges and the AtCoder Problems API. The Word document is made on your computer. Your cookies are sent only to MarisaOJ, CSES and AtCoder, because those sites show your own submissions only when you're logged in. Usernames and settings are kept in Chrome's extension storage.

## Notes

- MarisaOJ and CSES parsing was built against their page structure and tested on sample pages, not yet on many real accounts. If a site shows nothing, open **Scan log** under Sources and report what it says.
- Fonts: [Barlow](https://github.com/jpt/barlow) by Jeremy Tribby, SIL Open Font License (`submission-finder/fonts/OFL.txt`).
- `PRODUCT.md` and `DESIGN.md` describe who it's for and the visual system.
