# Judge Stations Setup

Directors can set up judge scoring stations on separate devices (tablets, laptops) without judges logging in. Each device is assigned to a specific judge via a one-time link.

## Requirements

1. **Enable Anonymous Authentication** in Firebase Console:
   - Go to **Authentication** → **Sign-in method**
   - Enable **Anonymous**
   - Save

2. **Deploy Cloud Functions** (if not already):
   ```bash
   cd functions
   npm install
   firebase deploy --only functions
   ```

3. **Deploy Firestore Rules** (if not already):
   ```bash
   firebase deploy --only firestore:rules
   ```

## How it works

1. Director goes to **Event detail** → **Judges** section
2. Clicks **"Copy station link"** for a judge
3. Opens the link on the judge's device (paste in browser, or type the URL)
4. The device signs in anonymously and registers as that judge's station
5. The judge uses the scoring UI — no login required
6. Scores are saved with the judge's identity (event judge doc id)

Links are reusable. Judges can close the tab, take a break, and reopen the same link anytime — no need to generate a new one.
