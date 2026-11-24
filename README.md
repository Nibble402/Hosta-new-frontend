# Hosta student hostel marketplace

A beginner-friendly React + Vite starter for Hosta. The first screen lets students discover sample hostel listings, search by campus or area, set a maximum budget, sort from cheapest to most expensive, and save favourites in the current browser session.

> **Demo data:** Every hostel, price, rating, amenity, and availability count in this first version is illustrative sample data. It is not a live listing or a confirmed offer. The cards and search experience are ready to connect once the backend API contract is agreed.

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
- `index.html` is the HTML shell Vite serves. React places the page inside its `#root` element.
- `package.json` lists the app's libraries and the `dev`, `build`, and `preview` commands.

## How this first slice is designed

The homepage leads with campus discovery and affordability. Students can search hostel names, areas, and universities, choose a campus, set a maximum price per session, choose the price order, filter common room types, and save favourites. Each listing card shows the key comparison details at a glance. The page also introduces the intended student journey without pretending that enquiries, booking, payments, identity checks, or hostel verification are already connected.

When the backend team is ready, agree on the listing fields and verification states first, then replace the local array in `src/data/hostels.js` with an API request. Keep mock values visibly marked until real listings and their status are supplied by the service. Saved favourites currently live only in React state and clear when the page reloads.

## Current environment note

The dependencies are installed in this workspace and `npm` is available. Use the commands above to start or build the app.
