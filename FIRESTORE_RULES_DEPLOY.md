# Deploy Firestore Security Rules

The `firestore.rules` file in this folder contains security rules for Crown Hub. Deploy them to your Firebase project.

## Option 1: Firebase Console (manual)

1. Go to [Firebase Console](https://console.firebase.google.com) → your project
2. **Build** → **Firestore Database** → **Rules** tab
3. Copy the contents of `firestore.rules` and paste into the editor
4. Click **Publish**

## Option 2: Firebase CLI

1. Install Firebase CLI (if needed):
   ```powershell
   npm install -g firebase-tools
   ```

2. Log in and initialize:
   ```powershell
   firebase login
   cd C:\Users\jason\CrownHub
   firebase use crown-hub-586a9
   ```

3. Deploy rules:
   ```powershell
   firebase deploy --only firestore:rules
   ```

## What the rules do

| Collection | Read | Write |
|------------|------|-------|
| **users** | All authenticated | Own document; admins can update any (e.g. directorAccess, suspended) |
| **usernames** | Anyone (for signup username check) | Create/update only when claiming for self |
| **events** | All authenticated | Directors create; director or admin can update/delete |
| **events/.../contestants, judges, areas, divisions, deductions** | All authenticated | Event director only |
| **events/.../posts** | All authenticated | Director create/update; director or admin can delete |
| **events/.../areaResults, scores** | All authenticated | Judges only (judgeId in doc must match) |
| **events/.../userScores** | All authenticated | Users only (userId in doc must match) |

## Note

If your Firestore is in **test mode**, these rules will replace the permissive test rules. Deploy when you're ready to lock down access.
