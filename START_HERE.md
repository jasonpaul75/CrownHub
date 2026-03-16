# Crown Hub — Start Here (Step-by-Step for Non-Coders)

Do these steps in order. If something doesn’t work, copy the **exact** error message and tell me; I’ll tell you what to change.

---

## Step 1: Install Node.js (if you don’t have it)

1. Go to: **https://nodejs.org**
2. Download the **LTS** version (left button).
3. Run the installer. Accept the defaults (keep clicking Next).
4. **Check it worked:**  
   - Open **PowerShell** (search “PowerShell” in Windows).  
   - Type: `node -v` and press Enter.  
   - You should see something like `v20.x.x`.  
   - Type: `npm -v` and press Enter.  
   - You should see a number like `10.x.x`.

If you see version numbers, you’re done with Step 1. If you get “not recognized,” Node isn’t installed or not in your PATH; tell me what you see.

---

## Step 2: Install the app (copy-paste in PowerShell)

1. Open **PowerShell**.
2. Go to the CrownHub app folder:
   ```powershell
   cd C:\Users\jason\CrownHub\app
   ```
3. Install the app packages (the Crown Hub app is already in this folder; Firebase and React Router are included):
   ```powershell
   npm install
   ```
If every command finishes without a big red error, Step 2 is done. If there’s an error, copy the **entire** message and send it to me.

---

## Step 3: Get your Firebase config (from Firebase Console)

1. Go to **https://console.firebase.google.com**
2. Open your **existing** Firebase project (or create one and name it something like “Crown Hub”).
3. Click the **gear** next to “Project Overview” → **Project settings**.
4. Scroll to “Your apps.” If there’s no web app yet:
   - Click **</>** (Web).
   - Register app nickname: **Crown Hub Web**.
   - Don’t check Firebase Hosting yet; click **Register app**.
   - You’ll see a code block with `firebaseConfig` (apiKey, authDomain, projectId, etc.). **Leave this page open** — we’ll use it in Step 4.

---

## Step 4: Add Firebase config to the app (I’ll give you the file)

I will create a file in your project that holds your Firebase settings.  
**You will need to paste your real values** from the Firebase Console (Step 3) into that file when I tell you to.

- The file will be: `C:\Users\jason\CrownHub\app\src\firebase.js`  
- It will look like this (with placeholders):
  - `apiKey: "YOUR_API_KEY"`
  - `authDomain: "YOUR_PROJECT_ID.firebaseapp.com"`
  - `projectId: "YOUR_PROJECT_ID"`
  - etc.

**Your job:** Replace `YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc. with the values from the Firebase Console, then save the file. Do **not** share this file publicly (e.g. don’t post it on social media); it’s safe in your project for development.

---

## Step 5: Run the app in the browser

1. In PowerShell, make sure you’re in the app folder:
   ```powershell
   cd C:\Users\jason\CrownHub\app
   ```
2. Start the app:
   ```powershell
   npm run dev
   ```
3. You should see a line like: `Local: http://localhost:5173/`
4. Open your browser and go to: **http://localhost:5173/**
5. You should see the **Crown Hub** login page.

If you see the Crown Hub login page, **Phase 1 is working.** You can sign up (choose a role: Admin, Director, Judge, or User) and you will be taken to that role's dashboard. Tell me “Step 5 done” and we’ll add login and roles next (with exact file names and copy-paste code).

---

## Quick reference

| Step | What you do |
|------|-------------|
| 1    | Install Node.js (nodejs.org), check with `node -v` and `npm -v` |
| 2    | In PowerShell: `cd C:\Users\jason\CrownHub\app` then `npm install` |
| 3    | Firebase Console → your project → Project settings → get web app `firebaseConfig` |
| 4    | Paste your Firebase config into `app/src/firebase.js` when I give you that file |
| 5    | In PowerShell: `cd app` then `npm run dev`, open http://localhost:5173/ |

When you’re ready, start with **Step 1**. After you finish each step (or if you get stuck), tell me where you are and what you see.
