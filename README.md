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
4. Press **Copy all**, or a topic's own Copy button, and paste into the form.

Results are saved per time frame and per site. If one site fails, the others still count, and you keep what that site found last time.

## Sites

| Site | How it reads your submissions | You need to |
|---|---|---|
| Codebreaker | Your public submission list | Type your username exactly. It's case-sensitive. |
| AtCoder | The public [AtCoder Problems](https://kenkoooo.com/atcoder/) API | Nothing. The newest few minutes may be missing. |
| MarisaOJ | Each problem's Results tab | Be logged in to marisaoj.com in this Chrome. If Cloudflare asks for a check, complete it in the tab that opens. |
| CSES | Each task page | Be logged in to cses.fi in this Chrome. |

Codeforces problems in the set are shown but not supported.

## Settings

- **Problems needed per topic**: the weekly target. Default 5.
- **Only count C++ submissions**: on by default, matching the homework rule. An accepted submission in another language shows as an attempt that says which language it was in.
- **Put unaccepted attempts in the answer too**: off by default.
- **Problem set**: edit the built-in list. Put one problem per line as `Title<TAB>URL`. `# Name` starts a topic and `## Name` starts a section inside it.

## Privacy

Everything runs in your browser. The extension talks only to the four judges and the AtCoder Problems API. Your cookies are sent only to MarisaOJ and CSES, because those sites show your submissions only when you're logged in. Usernames and settings are kept in Chrome's extension storage.

## Notes

- MarisaOJ and CSES parsing was built against their page structure and tested on sample pages, not yet on many real accounts. If a site shows nothing, open **Scan log** under Sources and report what it says.
- Fonts: [Barlow](https://github.com/jpt/barlow) by Jeremy Tribby, SIL Open Font License (`submission-finder/fonts/OFL.txt`).
- `PRODUCT.md` and `DESIGN.md` describe who it's for and the visual system.
