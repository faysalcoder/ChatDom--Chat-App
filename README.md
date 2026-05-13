# 💬 ChatDom — Real-time Chat App

A feature-rich, beautifully designed real-time chat application built with **Next.js 14**, **Firebase Auth**, and **Firestore**. ChatDom supports emoji reactions, sticker packs, image sharing, voice messages, typing indicators, and read receipts — all in a polished, responsive UI.

---

## ✨ Feature Overview

| Feature                | Description                                           |
| ---------------------- | ----------------------------------------------------- |
| 🔐 Google Sign-In      | One-click authentication via Firebase Auth            |
| 💬 Real-time Messaging | Instant delivery using Firestore `onSnapshot`         |
| 😊 Emoji Picker        | 6 categories, 150+ emojis, inserts into message input |
| 🎭 Sticker Packs       | 4 packs (Cats, Bears, Vibes, Love), 6 stickers each   |
| 📷 Image Sending       | Pick any photo, preview before sending                |
| 🎤 Voice Messages      | Hold-to-record up to 60s, playback with progress bar  |
| 😍 Message Reactions   | 8 quick-react emojis, tap to toggle, shows count      |
| ✍️ Typing Indicator    | Live "typing…" in header + animated dot bubble        |
| ✅ Read Receipts       | Single check (sent) → double green check (read)       |
| 👥 User Discovery      | See all registered users with conversation previews   |
| 📅 Date Dividers       | Messages grouped by day with readable date labels     |
| 📞 Call Buttons        | Phone & video call buttons (UI ready for WebRTC)      |
| 📱 Mobile Responsive   | Full mobile layout with slide-in/out navigation       |
| 🎨 Editorial Design    | Playfair Display + DM Sans, warm ink-on-cream palette |

---

## 🛠️ Tech Stack

| Layer          | Technology                                                 |
| -------------- | ---------------------------------------------------------- |
| Framework      | Next.js 14 (App Router)                                    |
| Authentication | Firebase Auth — Google Sign-In                             |
| Database       | Cloud Firestore (real-time)                                |
| File Storage   | Base64 inline (upgrade to Firebase Storage for production) |
| Styling        | Tailwind CSS + CSS custom properties                       |
| Icons          | Lucide React                                               |
| Language       | TypeScript                                                 |
| Fonts          | Google Fonts — Playfair Display + DM Sans                  |

---

## 📁 Project Structure

```
chatdom/
├── .env.local                  ← Your Firebase config (never commit this)
├── .env.local.example          ← Template for environment variables
├── firestore.rules             ← Firestore security rules
├── next.config.js
├── tailwind.config.js
├── package.json
└── src/
    ├── app/
    │   ├── layout.tsx          ← Root layout, wraps app in AuthProvider
    │   ├── page.tsx            ← Root redirect (/ → /login or /chat)
    │   ├── globals.css         ← CSS variables, base styles, animations
    │   ├── login/
    │   │   └── page.tsx        ← Google Sign-In page
    │   └── chat/
    │       └── page.tsx        ← Main chat layout (sidebar + window)
    ├── components/
    │   ├── ChatWindow.tsx      ← Full chat thread with all features ★
    │   ├── UserList.tsx        ← Conversation list with search
    │   ├── ProfileSidebar.tsx  ← Left icon rail with avatar + sign out
    │   └── EmptyState.tsx      ← Shown when no conversation selected
    └── lib/
        ├── firebase.ts         ← Firebase app initialization
        ├── auth-context.tsx    ← Auth state, sign-in/out, Firestore upsert
        └── chat-utils.ts       ← getConversationId(), formatTime()
```

---

## 🗄️ Firestore Data Model

```
users/
  {uid}/
    uid:           string
    displayName:   string
    email:         string
    photoURL:      string
    lastSeen:      Timestamp

conversations/
  {uid1__uid2}/                     ← IDs are sorted and joined with "__"
    participants:      [uid1, uid2]
    lastMessage:       string
    lastMessageTime:   Timestamp
    lastSenderId:      string

    messages/
      {messageId}/
        senderId:      string
        timestamp:     Timestamp
        type:          "text" | "image" | "sticker" | "voice"
        text:          string          (type = text)
        imageUrl:      string          (type = image)
        stickerCode:   string          (type = sticker)
        voiceDuration: number          (type = voice, seconds)
        status:        "sent" | "delivered" | "read"
        reactions:     {
          "❤️": { emoji: "❤️", uids: [uid1, uid2] },
          "😂": { emoji: "😂", uids: [uid3] },
          ...
        }

    typing/
      {uid}/
        at:  Timestamp                ← Updated while user is typing
```

---

## 🚀 Getting Started

### 1. Clone or unzip the project

```bash
unzip chatdom_enhanced.zip
cd chatdom
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/) and **create a new project**
2. Enable **Authentication** → Sign-in method → **Google** → Enable → Save
3. Enable **Firestore Database** → Create database → Start in **production mode** → choose region → Done
4. Go to **Project Settings** (gear icon) → **Your apps** → click **</>** (Web)
5. Register the app, then copy the `firebaseConfig` values

### 3. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in your values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

### 4. Deploy Firestore Security Rules

**Option A — Firebase Console (easiest):**

1. Open Firebase Console → **Firestore Database** → **Rules** tab
2. Replace all content with the contents of `firestore.rules`
3. Click **Publish**

**Option B — Firebase CLI:**

```bash
npm install -g firebase-tools
firebase login
firebase use --add          # select your project
firebase deploy --only firestore:rules
```

### 5. Add Authorized Domains

In Firebase Console → **Authentication** → **Settings** → **Authorized domains**:

- `localhost` is already there by default (for local dev)
- Add your production domain when you deploy (e.g. `chatdom.vercel.app`)

### 6. Install Dependencies & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

---

## 🔒 Security Rules Explained

The `firestore.rules` file enforces:

| Rule              | Detail                                                                   |
| ----------------- | ------------------------------------------------------------------------ |
| Users             | Any authenticated user can read profiles; only owner can write their own |
| Conversations     | Read/write only if `request.auth.uid` is in `participants`               |
| Messages — create | Only if `senderId == request.auth.uid`                                   |
| Messages — update | Only the `reactions` field can be updated, by any participant            |
| Messages — delete | Never allowed                                                            |
| Typing indicators | Any authenticated user can read; only the matching user can write        |

---

## 🎨 Design System

All colors are CSS custom properties defined in `globals.css`:

```css
--cream: #faf8f2 /* page background */ --paper: #f2efe8 /* sidebar, cards */
  --ink-950: #1e1c17 /* primary text, sent bubbles */ --ink-800: #433e36
  --ink-600: #625d4f --ink-400: #938d78 /* muted text, placeholders */
  --ink-200: #d1cec2 --ink-100: #e8e6de /* borders */ --accent: #c8522a
  /* active states, logo shadow */ --gold: #c9a84c /* decorative highlights */;
```

Fonts loaded from Google Fonts:

- **Playfair Display** — headings, logo, display text
- **DM Sans** — body, messages, UI

---

## 📱 Responsive Behaviour

| Breakpoint       | Layout                                                                   |
| ---------------- | ------------------------------------------------------------------------ |
| Mobile (`< md`)  | Full-screen user list OR full-screen chat, toggled with Back button      |
| Desktop (`≥ md`) | Icon rail (72px) + user list (300px) + chat window (flex-1) side by side |

---

## 🚢 Deployment

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

Then in the Vercel dashboard:

1. Go to your project → **Settings** → **Environment Variables**
2. Add all six `NEXT_PUBLIC_FIREBASE_*` variables
3. Redeploy

### Other platforms

Any platform that supports Node.js works. Build with:

```bash
npm run build
npm start
```

---

## 🔧 Customisation Guide

### Add a new sticker pack

In `ChatWindow.tsx`, find `STICKER_SETS` and add a new key:

```ts
'🦊 Foxes': [
  { code: 'fox_wave', emoji: '🦊👋', label: 'Wave' },
  { code: 'fox_love', emoji: '🦊❤️', label: 'Love' },
  // ...
],
```

### Add more emoji categories

Find `EMOJI_CATEGORIES` in `ChatWindow.tsx` and add a new key with an array of emoji strings.

### Enable real image uploads (Firebase Storage)

Replace the FileReader base64 logic in `sendImage()` with:

```ts
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

const storage = getStorage();
const storageRef = ref(storage, `images/${convId}/${Date.now()}`);
await uploadBytes(storageRef, imageFile);
const imageUrl = await getDownloadURL(storageRef);
```

Then add `firebase/storage` imports to `firebase.ts` and enable **Storage** in your Firebase project.

### Wire up real voice recording

Replace the mock timer in `startRecording()` with the [MediaRecorder API](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder):

```ts
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const mediaRecorder = new MediaRecorder(stream);
const chunks: BlobPart[] = [];
mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
mediaRecorder.onstop = () => {
  const blob = new Blob(chunks, { type: "audio/webm" });
  // upload to Firebase Storage, store URL in message
};
mediaRecorder.start();
```

### Add read receipts (mark as read)

When the chat window mounts or the user scrolls to the bottom, update unread messages:

```ts
await updateDoc(msgRef, { status: "read" });
```

---

## 🐛 Troubleshooting

**"Firebase: Error (auth/unauthorized-domain)"**
Add your domain to Firebase Console → Authentication → Settings → Authorized domains.

**Messages not appearing**
Check Firestore rules are published and the conversation document exists with correct `participants`.

**Emoji / Sticker panel not closing**
Click anywhere on the message area — the `onClick` handler on the messages div closes all panels.

**Voice button doesn't record**
The current implementation is a UI mock (timer only). See the section above to wire up real `MediaRecorder` audio.

**Images too large**
Base64 encoding inflates file size ~33%. Firestore documents have a 1MB limit. Move to Firebase Storage for any production use.

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 🙏 Credits

Built with [Next.js](https://nextjs.org), [Firebase](https://firebase.google.com), [Tailwind CSS](https://tailwindcss.com), [Lucide Icons](https://lucide.dev), and [Google Fonts](https://fonts.google.com).
