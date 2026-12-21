# BiteLocal 🍽️

**Find the dish. Know the value.**

**Live demo:** https://jagmeetlal.github.io/bitelocal/

BiteLocal is a dish-first food discovery web app for Toronto. Instead of starting from a restaurant, you start from the craving — the best shawarma, ramen or tacos near you — and compare the dish, its CAD price and its Taste / Portion / Value scores before you go.

> 📸 **Screenshot:** add a screenshot of the Explore screen here after publishing (for example `docs/screenshot.png`). No screenshot is included yet.

## Features

One app, three roles sharing the same live data — switch roles in the header.

### Customer
- **Explore** dishes with search and filters: Near me, Under $15, Halal
- **Dish Detail** with CAD price, Taste / Portion / Value scores (out of 10), tags and directions link
- **Add a Review** — rate taste, portion and value, record the price paid; reviews fold into the dish scores
- **Restaurant** pages with rating, hours, area and popular dishes
- **Search** across dish, cuisine, area, restaurant and tags
- **Saved** dishes, persisted on the device
- **Profile** with saved/review counts and editable display name and city
- **Add a Dish** — community submissions go to the admin moderation queue

### Restaurant Partner
- Dashboard with dish views, saves, review count and live dish count
- Add dishes (published immediately in this demo), update prices, delete dishes
- Read customer reviews and reply to them — replies show under the customer's review
- Edit the restaurant profile (name, cuisine, area, hours, halal)

### Admin
- Platform totals: restaurants, live/pending dishes, reviews, total dish views
- Moderation queue — approve a submitted dish to publish it instantly, or reject it
- Feature / unfeature dishes on the Explore screen
- Remove dishes and reviews

## Tech stack

- **HTML5** — semantic markup, no framework
- **CSS3** — custom properties, responsive grid, deep green + gold design
- **Vanilla JavaScript** — no build step, no dependencies
- **localStorage** — saves, reviews, added dishes and edits persist on the device

No backend, no external APIs and no API keys are required.

## How to run

Option 1 — just open the file:

```text
Open index.html in your browser.
```

Option 2 — serve it locally (recommended):

```bash
# Python 3
python3 -m http.server 8000

# or Node.js
npx serve .
```

Then visit `http://localhost:8000`.

Use the **Customer / Partner / Admin** switcher in the header to try all three sides. To start over, use **Profile → Reset demo data**.

## Project structure

```text
bitelocal/
├── index.html    # App shell: header, role switcher, footer
├── styles.css    # Deep green + gold design system, responsive layout
├── app.js        # Seed data, state, rendering and all role logic
├── README.md
├── LICENSE
└── .gitignore
```

## Demo seed data

The starter catalog (6 dishes, 6 Toronto restaurants, 2 reviews) is **demo seed data** created for this project. Restaurant names, addresses, prices and reviews are sample listings, not real businesses or real customer reviews. Analytics numbers (views, saves) are also seeded demo values.

## Roadmap

- [ ] Real backend with accounts and a shared database
- [ ] Photo uploads for dishes and reviews
- [ ] Map view with distance-based “Near me”
- [ ] Price verification history
- [ ] Restaurant partner onboarding and claim flow
- [ ] Mobile app (iOS / Android) — not built yet; this repo is the web app

## Author

**Jagmeet Lal** — Software Developer, Toronto, Canada

- GitHub: https://github.com/jagmeetlal
- LinkedIn: https://www.linkedin.com/in/imjagmeetlal/

## License

MIT — see [LICENSE](LICENSE).
