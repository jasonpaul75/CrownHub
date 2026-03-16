# Where to paste your Firebase config

1. Open this file in VS Code: **`C:\Users\jason\CrownHub\app\src\firebase.js`**
2. In the Firebase Console you have a config that looks like:
   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "your-project-id.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project-id.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   };
   ```
3. In `firebase.js`, **replace** the placeholder values so they match yours:
   - `YOUR_API_KEY` → your real `apiKey` (keep the quotes)
   - `YOUR_PROJECT_ID` → your real `projectId` (use it for authDomain and storageBucket too)
   - `YOUR_MESSAGING_SENDER_ID` → your real `messagingSenderId`
   - `YOUR_APP_ID` → your real `appId`
4. Save the file (Ctrl+S).

Example after you paste (your values will be different):

```js
const firebaseConfig = {
  apiKey: 'AIzaSyBxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  authDomain: 'crown-hub-xxxxx.firebaseapp.com',
  projectId: 'crown-hub-xxxxx',
  storageBucket: 'crown-hub-xxxxx.appspot.com',
  messagingSenderId: '123456789012',
  appId: '1:123456789012:web:abcdef123456',
}
```

Do not share this file or commit it to a public place. For now it’s fine in your own project.
