# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Secondary-school students in a competitive-programming training class (the author and classmates). Once a week they have to hand in homework: a list of problems they solved, as "Title – Submission URL" lines in a Microsoft Form. They solve on four judges (Codebreaker, MarisaOJ, AtCoder, CSES) and lose time hunting for each submission link by hand. Classmates will install it from a shared folder, so a first-time user with no context must be able to get a result.

## Product Purpose

A Chrome extension page that, for a chosen time frame, finds each user's latest accepted C++ submission for every problem in the class problem set, shows per-topic progress toward the weekly target (5 solved per topic), and produces the "Title – URL" lines ready to paste. Success: open it, see which topics are done, copy the answer, done in under a minute.

## Positioning

It reads the student's own judge history directly in their browser (using their existing logins where a judge requires one) and maps it onto the class's own topic list, so the result is the homework answer, not a generic stats page.

## Operating Context

- Used about once a week, before the homework deadline, usually on a laptop.
- Order of attention (confirmed): 1. check topic progress, 2. get the "Title – Submission URL" lines.
- MarisaOJ and CSES only show submissions when the user is logged in to them in the same Chrome; MarisaOJ is behind a Cloudflare check.
- AtCoder data comes from the public AtCoder Problems API and can lag a few minutes.

## Capabilities and Constraints

- Problem set: built in, generated from the class spreadsheet "Problem Sets.xlsx" (11 topics, 133 problems; topic 0 has sections 0.0/0.1/0.2). Editable in Settings.
- Judges: Codebreaker, MarisaOJ, AtCoder, CSES. Two Codeforces problems are not supported.
- Only C++ submissions count by default (homework rule); a non-C++ AC is shown as an attempt.
- Weekly target: 5 accepted problems per topic (configurable).
- Results are saved per time frame and per judge, so one judge failing doesn't lose the others.
- Plain HTML/CSS/JS, Manifest V3, no build step, no external network assets (extension pages can't load remote fonts/scripts without CSP changes).

## Evidence on Hand

No screenshots, logos or brand assets. No usage numbers or testimonials; none should be invented.

## Product Principles

1. Progress first: the weekly status must be readable at a glance before anything else.
2. The answer is the deliverable: copying the Form text is always one click away.
3. Never silently wrong: say why something is missing (not logged in, not C++, wrong username) rather than showing nothing.
4. Works for a classmate on first open, without explanation from the author.
