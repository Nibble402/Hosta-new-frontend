# Hosta student hostel marketplace

A beginner-friendly React + Vite starter for Hosta. The first screen lets students discover sample hostel listings, search by campus or area, set a maximum budget, sort from cheapest to most expensive, and save favourites in the current browser session.

> **Listings:** Sample cards remain for the demo. Firebase listings that pass owner review are loaded alongside them. Confirm price and availability with the property manager before acting.

## Start the app

1. Install the current Node.js LTS release on your computer. It includes `node` and `npm`.
2. Open a terminal in this project folder.
3. Install the project packages once:

   ```bash
   npm install
   ```

4. Start the local development server:

   ```bash
   npm run dev
   ```

5. Open the local address printed in the terminal (Vite usually uses `http://localhost:5173`). Keep the terminal open while you work. Vite refreshes the page when you save a file.

To make a production-ready static build, run `npm run build`. To view that build locally, run `npm run preview`.

## Where to look first

- `src/App.jsx` is the page and its interactive parts. It uses React state for the search fields, sort order, saved hostels, mobile menu, and small status messages. `useMemo` derives the visible results from the selected filters.
- `src/data/hostels.js` holds the clearly labelled mock listings. Edit this file to experiment with names, campuses, prices, room types, and amenities. Prices use Nigerian naira and are ordered low to high by default.
- `src/styles.css` contains the visual design and responsive layouts. The mobile rules are near the bottom of the file.
- `src/main.jsx` starts React and loads the shared styles.
- `src/context/AuthContext.jsx` keeps the current Firebase sign-in and profile state.
- `src/services/auth.js` and `src/services/profile.js` create accounts, sign in, and store private user profiles.
- `src/services/hostels.js` reads published listings and submits owner listings and property photos.
- `firestore.rules` and `storage.rules` protect profiles, pending listings, and property photos.
- `api/assistant.js` is the server-side Hosta AI endpoint. Its OpenAI key must never use a `VITE_` prefix.
- `index.html` is the HTML shell Vite serves. React places the page inside its `#root` element.
- `package.json` lists the app's libraries and the `dev`, `build`, and `preview` commands.

## Firebase setup

1. Copy `.env.example` to `.env` and fill in the Firebase web app values from Firebase Project Settings.
2. In Firebase Authentication, enable Email/Password. Create the Firestore database and enable Cloud Storage.
3. Add the Firebase project to the Firebase CLI from the project root, then deploy the included rules and indexes with `firebase deploy --only firestore,storage`.
4. For Vercel, add the six `VITE_FIREBASE_*` values from `.env.example` to the project Environment Variables and redeploy.

Landlord / agent accounts start with verification pending. Property submissions and their photos are saved in Firestore and Storage, and remain private until an administrator approves the owner/listing. This page does not collect identity documents, and there is no in-app admin review screen yet. Admins must be provisioned through trusted Firebase Admin SDK tooling; never grant admin status from the client app.

The Hosta AI endpoint also needs `OPENAI_API_KEY` configured as a server-only environment variable locally and in Vercel for open-ended AI replies. Without a key, the chat returns safe quick answers based on the sample listings. API usage may incur charges. Do not expose this key through a `VITE_` variable.

## Live chat (autchat)

The site loads the autchat chat widget from `https://autchat.apcodesphere.xyz/widget.js` (see the loader at the end of `index.html`). Set `VITE_AUTCHAT_KEY` to your widget key (it starts with `pk_live_`) in `.env` locally and in the Vercel Environment Variables, then redeploy. If the variable is empty, the widget is not loaded. Ask the autchat admin to allow this site's address in the API's allowed origins, otherwise the browser will block the chat requests.
