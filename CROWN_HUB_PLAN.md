# Crown Hub — Master Plan for Pageant Expressions

This document is your high-level roadmap. You don’t need to code; use it to see where we are and what comes next.

---

## What Crown Hub Is

- **One app**: Web first, then Android and iOS (same project, different “wrappers”).
- **Four roles**: Admin (you), Directors, Judges, Users.
- **Main pieces**: Scoring system (director + judge), user voting + live leaderboard, social feed, marketplace, ads, and your Pageant Expressions page.

---

## The Four Roles (Plain English)

| Role      | Who                    | What they can do |
|----------|------------------------|-------------------|
| **Admin** | You (Pageant Expressions) | Full control: manage app, directors, billing, and your Pageant Expressions content. |
| **Director** | Pageant organizers who pay for the system | Create events (name, date, location, schedule), add contestants & judges, set areas of competition and criteria, set scoring (e.g. 0.1–10.0), see official results (print/PDF). |
| **Judge** | Official judges for an event | Only the scoring screens the director assigns. No social, no marketplace, no other app areas. |
| **User** | Audience (email login) | Score contestants for fun (separate from official scores), see live leaderboard by category and overall. One score per contestant per area. Can use social feed, marketplace, and ads. |

---

## Phases (We Build in Order)

### Phase 1 — Foundation (we start here)
- Set up the project (React + Vite + Firebase).
- You get the app running in the browser.
- Firebase Auth: sign up / login with email.
- Roles: Admin, Director, Judge, User (stored in Firebase).
- Simple “role-based” pages: after login, redirect to the right place (Admin / Director / Judge / User).
- No real features yet—just “you’re logged in as X.”

**Your action:** Follow **START_HERE.md** step by step (install Node, Firebase, run the app).

---

### Phase 2 — Director & Events
- Director dashboard.
- Create an **Event**: name, date, location, schedule.
- For an event: add **contestants** (and optional contestant numbers).
- Add **judges** and **contestant/judge headshot photos** (Firebase Storage).
- Add **areas of competition** (e.g. Evening Gown, Interview).
- For each area: add up to **5 scoring criteria** (e.g. Poise, Stage presence).
- Set **scoring range** (e.g. 0.1–10.0).
- Directors see **final results** (view, print, PDF).

**Your action:** I’ll give you copy-paste code and tell you exactly which file and where to put it.

---

### Phase 3 — Judge Portal
- Judge login → only scoring modules.
- Judges see only events/contestants/areas they’re assigned to.
- Submit scores per criterion; system stores and aggregates.
- No access to social, marketplace, or director tools.

**Your action:** Same as above—specific instructions and code blocks.

---

### Phase 4 — User Voting & Live Leaderboard
- User login (email).
- Users can “vote” (score) each contestant once per area of competition.
- Scores are separate from official judging.
- **Live leaderboard**: per category and overall, for user scores only.
- Users do **not** see official judge scores.

**Your action:** Copy-paste and file placement as we go.

---

### Phase 5 — Social, Marketplace, Ads, Pageant Expressions
- **Feed:** Posts with photo, video, text, emoji, .gif (Firebase Storage + Firestore).
- **Marketplace:** User-to-user listings (e.g. dresses, pageant attire).
- **Ads:** Upcoming pageants by city / region / national (directors or you create).
- **Pageant Expressions page:** Your stage shots and photography business ads (you upload as Admin).

**Your action:** Again, guided copy-paste and where to put each piece.

---

## Tech We’re Using (You Don’t Have to Code It)

- **Web app:** React + Vite (runs in browser).
- **Database & auth:** Firebase (Auth, Firestore, Storage).
- **Later (mobile):** Capacitor — we’ll “wrap” the same web app for Android and iOS so you maintain one codebase.

---

## What You Need Installed

1. **Node.js** (includes npm) — so we can run the project and install packages.
2. **VS Code** — you have this.
3. **Firebase project** — you have this; we’ll connect it in Phase 1.
4. **Git** (optional but helpful) — for saving versions of your project.

---

## How We’ll Work From Here

- Each phase will have its own steps.
- I’ll say things like: “Open the file `src/App.jsx`. Scroll to line 20. Paste the code below **after** that line.”
- You copy, paste, and save. If something breaks, you send the error message and we fix it.
- We’ll do Phase 1 first until the app runs and you can log in with a role.

---

## Next Step

Open **START_HERE.md** in the CrownHub folder and follow Step 1. When you’ve done it (or if you get stuck), tell me what you see or what error you get, and we’ll do the next step together.
