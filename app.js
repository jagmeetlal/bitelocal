"use strict";

/* ============================================================
   BiteLocal — dish-first food discovery for Toronto
   Vanilla JavaScript, no build step, no external APIs.
   State persists in localStorage; Customer, Partner and Admin
   roles all read and write the same shared data.
   ============================================================ */

const STORAGE_KEY = "bitelocal_state_v1";

/* ---------- Demo seed data (sample listings, not real businesses) ---------- */
const SEED = {
  restaurants: [
    { id: "r1", name: "Shawarma Palace", cuisine: "Middle Eastern", area: "Downtown", address: "Sample address, Downtown Toronto", halal: true, rating: 4.6, hours: "11 AM – 11 PM" },
    { id: "r2", name: "Nonna's Table", cuisine: "Italian", area: "Little Italy", address: "Sample address, Little Italy, Toronto", halal: false, rating: 4.8, hours: "12 PM – 10 PM" },
    { id: "r3", name: "Sakura Ramen Bar", cuisine: "Japanese", area: "Queen West", address: "Sample address, Queen West, Toronto", halal: false, rating: 4.7, hours: "12 PM – 11 PM" },
    { id: "r4", name: "Casa Verde Tacos", cuisine: "Mexican", area: "Kensington Market", address: "Sample address, Kensington Market, Toronto", halal: false, rating: 4.5, hours: "11 AM – 10 PM" },
    { id: "r5", name: "Spice Route Kitchen", cuisine: "Indian", area: "Gerrard East", address: "Sample address, Gerrard East, Toronto", halal: true, rating: 4.6, hours: "12 PM – 10 PM" },
    { id: "r6", name: "Burger Barn TO", cuisine: "Burgers", area: "Liberty Village", address: "Sample address, Liberty Village, Toronto", halal: false, rating: 4.4, hours: "11 AM – 12 AM" }
  ],
  dishes: [
    { id: "d1", restaurantId: "r1", name: "Chicken Shawarma Wrap", emoji: "🌯", price: 11.99, description: "Garlic sauce, pickles, fries inside, toasted wrap.", tags: ["Halal", "Popular"], halal: true, taste: 9.1, portion: 8.8, value: 9.3, status: "live", featured: true, views: 1240, saves: 186 },
    { id: "d2", restaurantId: "r2", name: "Handmade Tagliatelle", emoji: "🍝", price: 19.50, description: "Slow ragù, parmigiano, fresh pasta made daily.", tags: ["Vegetarian option"], halal: false, taste: 9.4, portion: 8.2, value: 8.4, status: "live", featured: true, views: 980, saves: 142 },
    { id: "d3", restaurantId: "r3", name: "Tonkotsu Ramen", emoji: "🍜", price: 17.00, description: "Rich broth, chashu, ajitama egg, spring onion.", tags: ["Spicy option"], halal: false, taste: 9.2, portion: 8.9, value: 8.7, status: "live", featured: false, views: 1115, saves: 158 },
    { id: "d4", restaurantId: "r4", name: "Baja Fish Tacos (2 pc)", emoji: "🌮", price: 13.75, description: "Crispy fish, chipotle crema, cabbage slaw, lime.", tags: ["Seafood"], halal: false, taste: 8.9, portion: 8.4, value: 8.8, status: "live", featured: false, views: 760, saves: 97 },
    { id: "d5", restaurantId: "r5", name: "Butter Chicken + Naan", emoji: "🍛", price: 16.99, description: "Creamy tomato curry, tandoori chicken, butter naan.", tags: ["Halal", "Comfort"], halal: true, taste: 9.3, portion: 9.0, value: 9.0, status: "live", featured: true, views: 1325, saves: 201 },
    { id: "d6", restaurantId: "r6", name: "Smash Burger + Fries", emoji: "🍔", price: 14.49, description: "Double smashed patty, aged cheddar, house sauce.", tags: ["Popular"], halal: false, taste: 8.7, portion: 9.1, value: 8.9, status: "live", featured: false, views: 890, saves: 121 }
  ],
  reviews: [
    { id: "rev1", dishId: "d1", author: "Demo Reviewer A", taste: 5, portion: 4, value: 5, pricePaid: 11.99, comment: "Sauce and portion size were excellent for the price. Sample review.", reply: "Thanks for the kind words — sample partner reply." },
    { id: "rev2", dishId: "d5", author: "Demo Reviewer B", taste: 5, portion: 5, value: 4, pricePaid: 16.99, comment: "Rich, filling and the naan was fresh. Sample review.", reply: "" }
  ],
  saved: ["d1"],
  profile: { name: "Guest Foodie", city: "Toronto" }
};

/* ---------- State ---------- */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.dishes) && Array.isArray(parsed.restaurants)) return parsed;
    }
  } catch (err) { /* fall through to seed */ }
  return structuredClone(SEED);
}

let state = loadState();
let role = "customer";           // customer | partner | admin
let view = "explore";            // current screen name
let selectedDishId = null;
let selectedRestaurantId = null;
let activeFilter = "all";        // all | near | under15 | halal
let searchTerm = "";
const PARTNER_RESTAURANT_ID = "r1"; // demo partner manages Shawarma Palace

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* ---------- Helpers ---------- */
const $app = document.getElementById("app");
const $toast = document.getElementById("toast");

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function money(n) { return "$" + Number(n || 0).toFixed(2); }
function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function restaurantById(id) { return state.restaurants.find((r) => r.id === id); }
function dishById(id) { return state.dishes.find((d) => d.id === id); }
function liveDishes() { return state.dishes.filter((d) => d.status === "live"); }
function isSaved(id) { return state.saved.includes(id); }

function toast(message) {
  $toast.textContent = message;
  $toast.classList.add("show");
  window.clearTimeout(toast._timer);
  toast._timer = window.setTimeout(() => $toast.classList.remove("show"), 2600);
}

function stars(n) {
  const full = Math.max(0, Math.min(5, Math.round(n)));
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function scoreBox(dish) {
  return `<div class="scores" aria-label="Dish scores out of 10">
    <div class="score"><strong>${Number(dish.taste).toFixed(1)}</strong><span>Taste</span></div>
    <div class="score"><strong>${Number(dish.portion).toFixed(1)}</strong><span>Portion</span></div>
    <div class="score"><strong>${Number(dish.value).toFixed(1)}</strong><span>Value</span></div>
  </div>`;
}

function dishCard(dish) {
  const r = restaurantById(dish.restaurantId);
  const saved = isSaved(dish.id);
  return `<article class="card">
    <div class="card-media">
      <span class="emoji" aria-hidden="true">${esc(dish.emoji || "🍽️")}</span>
      ${dish.featured ? '<span class="badge">Featured</span>' : ""}
    </div>
    <div class="card-body">
      <h3>${esc(dish.name)}</h3>
      <p class="meta">${esc(r ? r.name : "Unknown restaurant")} · ${esc(r ? r.area : "")}</p>
      <p class="meta">${esc(dish.description)}</p>
      <div class="tags">
        ${(dish.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
        ${dish.halal ? '<span class="tag tag-gold">Halal</span>' : ""}
      </div>
      ${scoreBox(dish)}
      <div class="price-row"><span class="price">${money(dish.price)}</span><span class="meta">CAD</span></div>
      <div class="card-actions">
        <button class="btn btn-small" data-action="open-dish" data-id="${dish.id}">View dish</button>
        <button class="btn btn-ghost btn-small heart ${saved ? "is-saved" : ""}" data-action="toggle-save" data-id="${dish.id}" aria-pressed="${saved}">
          ${saved ? "♥ Saved" : "♡ Save"}
        </button>
      </div>
    </div>
  </article>`;
}

function filteredDishes() {
  let list = liveDishes();
  if (activeFilter === "under15") list = list.filter((d) => d.price < 15);
  if (activeFilter === "halal") list = list.filter((d) => d.halal);
  if (activeFilter === "near") list = list.filter((d) => {
    const r = restaurantById(d.restaurantId);
    return r && ["Downtown", "Queen West", "Kensington Market", "Liberty Village"].includes(r.area);
  });
  if (searchTerm.trim()) {
    const q = searchTerm.trim().toLowerCase();
    list = list.filter((d) => {
      const r = restaurantById(d.restaurantId);
      return [d.name, d.description, r?.name, r?.cuisine, r?.area, ...(d.tags || [])]
        .join(" ").toLowerCase().includes(q);
    });
  }
  return list;
}

function filterChips() {
  const chips = [
    ["all", "All dishes"], ["near", "Near me"], ["under15", "Under $15"], ["halal", "Halal"]
  ];
  return `<div class="chips" role="group" aria-label="Dish filters">
    ${chips.map(([key, label]) =>
      `<button class="chip ${activeFilter === key ? "is-active" : ""}" data-action="filter" data-filter="${key}">${label}</button>`
    ).join("")}
  </div>`;
}

/* ---------- Customer views ---------- */
function viewExplore() {
  const featured = liveDishes().filter((d) => d.featured);
  const list = filteredDishes();
  return `
  <section class="hero">
    <p class="eyebrow">Toronto · Dish-first discovery</p>
    <h1>Good food is <em>closer</em> than you think.</h1>
    <p>Search the craving, not the restaurant. Compare the dish, the CAD price and the value score before you go.</p>
    <form class="searchbar" data-form="search">
      <input type="search" name="q" value="${esc(searchTerm)}" placeholder="Try “shawarma”, “ramen”, “under $15”…" aria-label="Search dishes" />
      <button class="btn btn-gold" type="submit">Search dishes</button>
    </form>
  </section>

  ${filterChips()}

  <div class="section-head">
    <div><h2>${searchTerm ? `Results for “${esc(searchTerm)}”` : "Explore dishes"}</h2>
    <p>${list.length} dish${list.length === 1 ? "" : "es"} · prices in CAD · demo seed data</p></div>
    <button class="btn btn-ghost" data-action="go" data-view="add-dish">+ Add a dish</button>
  </div>
  ${list.length ? `<div class="grid">${list.map(dishCard).join("")}</div>`
    : `<div class="empty"><strong>No dishes match</strong>Try another search or clear the filter.</div>`}

  <div class="section-head"><div><h2>Featured this week</h2><p>Hand-picked by the BiteLocal admin.</p></div></div>
  <div class="grid">${featured.map(dishCard).join("")}</div>`;
}

function viewDishDetail() {
  const dish = dishById(selectedDishId);
  if (!dish) return `<div class="empty"><strong>Dish not found</strong><button class="btn" data-action="go" data-view="explore">Back to Explore</button></div>`;
  const r = restaurantById(dish.restaurantId);
  const reviews = state.reviews.filter((rev) => rev.dishId === dish.id);
  const saved = isSaved(dish.id);
  const mapsUrl = "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(`${r ? r.name : ""} ${r ? r.area : ""} Toronto`);

  return `<div class="two-col">
    <section class="panel">
      <p class="eyebrow" style="color:var(--green-600)">${esc(r ? r.cuisine : "")} · ${esc(r ? r.area : "")}</p>
      <h1>${esc(dish.emoji || "🍽️")} ${esc(dish.name)}</h1>
      <p class="meta">at <button class="btn btn-ghost btn-small" data-action="open-restaurant" data-id="${r ? r.id : ""}">${esc(r ? r.name : "")}</button>
        · ${esc(r ? r.hours : "")}</p>
      <p>${esc(dish.description)}</p>
      <div class="tags">${(dish.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
        ${dish.halal ? '<span class="tag tag-gold">Halal</span>' : ""}</div>
      <p class="price" style="margin:18px 0 4px">${money(dish.price)} <span class="meta">CAD</span></p>
      ${scoreBox(dish)}
      <div class="card-actions">
        <button class="btn heart ${saved ? "is-saved" : ""}" data-action="toggle-save" data-id="${dish.id}">${saved ? "♥ Saved" : "♡ Save dish"}</button>
        <a class="btn btn-ghost" href="${mapsUrl}" target="_blank" rel="noopener">Get directions</a>
        <button class="btn btn-ghost" data-action="go" data-view="explore">Back</button>
      </div>

      <h2 style="margin-top:32px">Reviews (${reviews.length})</h2>
      ${reviews.length ? reviews.map((rev) => `
        <article class="review">
          <div class="review-head"><strong>${esc(rev.author)}</strong>
            <span class="stars" aria-label="Taste ${rev.taste} of 5">${stars(rev.taste)}</span></div>
          <p class="meta">Taste ${rev.taste}/5 · Portion ${rev.portion}/5 · Value ${rev.value}/5 · Paid ${money(rev.pricePaid)}</p>
          <p>${esc(rev.comment)}</p>
          ${rev.reply ? `<div class="reply"><strong>Restaurant reply:</strong> ${esc(rev.reply)}</div>` : ""}
        </article>`).join("")
        : `<p class="meta">No reviews yet. Be the first to rate taste, portion and value.</p>`}
    </section>

    <aside class="panel">
      <h2>Add a review</h2>
      <form data-form="review" data-dish="${dish.id}">
        <div class="field"><label for="revName">Your name</label>
          <input id="revName" name="author" type="text" required maxlength="60" placeholder="e.g. Alex from Toronto" /></div>
        <div class="form-row">
          <div class="field"><label for="revTaste">Taste (1–5)</label>
            <select id="revTaste" name="taste">${[5,4,3,2,1].map((n) => `<option>${n}</option>`).join("")}</select></div>
          <div class="field"><label for="revPortion">Portion (1–5)</label>
            <select id="revPortion" name="portion">${[5,4,3,2,1].map((n) => `<option>${n}</option>`).join("")}</select></div>
        </div>
        <div class="form-row">
          <div class="field"><label for="revValue">Value (1–5)</label>
            <select id="revValue" name="value">${[5,4,3,2,1].map((n) => `<option>${n}</option>`).join("")}</select></div>
          <div class="field"><label for="revPrice">Price paid (CAD)</label>
            <input id="revPrice" name="pricePaid" type="number" min="0" step="0.01" value="${dish.price}" required /></div>
        </div>
        <div class="field"><label for="revComment">Comment</label>
          <textarea id="revComment" name="comment" rows="4" required maxlength="500" placeholder="How was it?"></textarea></div>
        <button class="btn btn-gold" type="submit">Submit review</button>
      </form>
    </aside>
  </div>`;
}

function viewRestaurant() {
  const r = restaurantById(selectedRestaurantId);
  if (!r) return `<div class="empty"><strong>Restaurant not found</strong></div>`;
  const dishes = liveDishes().filter((d) => d.restaurantId === r.id);
  const mapsUrl = "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(`${r.name} ${r.area} Toronto`);
  return `<section class="panel" style="margin-bottom:22px">
      <p class="eyebrow" style="color:var(--green-600)">${esc(r.cuisine)} · ${esc(r.area)}</p>
      <h1>${esc(r.name)}</h1>
      <p class="meta">★ ${Number(r.rating).toFixed(1)} · ${esc(r.hours)} · ${esc(r.address)} ${r.halal ? "· Halal" : ""}</p>
      <div class="card-actions">
        <a class="btn" href="${mapsUrl}" target="_blank" rel="noopener">View on map</a>
        <button class="btn btn-ghost" data-action="go" data-view="explore">Back to Explore</button>
      </div>
    </section>
    <div class="section-head"><div><h2>Popular dishes</h2><p>${dishes.length} live dish${dishes.length === 1 ? "" : "es"}</p></div></div>
    ${dishes.length ? `<div class="grid">${dishes.map(dishCard).join("")}</div>`
      : `<div class="empty"><strong>No live dishes yet</strong></div>`}`;
}

function viewSearch() {
  const list = filteredDishes();
  return `<section class="panel" style="margin-bottom:8px">
      <h1>Search dishes</h1>
      <form class="searchbar" data-form="search">
        <input type="search" name="q" value="${esc(searchTerm)}" placeholder="Dish, cuisine, area or restaurant…" aria-label="Search dishes" />
        <button class="btn btn-gold" type="submit">Search</button>
      </form>
      ${filterChips()}
    </section>
    <div class="section-head"><div><h2>${list.length} result${list.length === 1 ? "" : "s"}</h2></div></div>
    ${list.length ? `<div class="grid">${list.map(dishCard).join("")}</div>`
      : `<div class="empty"><strong>Nothing found</strong>Try “tacos”, “halal” or clear the filter.</div>`}`;
}

function viewSaved() {
  const list = liveDishes().filter((d) => isSaved(d.id));
  return `<div class="section-head"><div><h2>Saved dishes</h2>
    <p>Saved on this device with localStorage.</p></div></div>
    ${list.length ? `<div class="grid">${list.map(dishCard).join("")}</div>`
      : `<div class="empty"><strong>No saved dishes yet</strong>Tap ♡ Save on any dish and it will show up here.</div>`}`;
}

function viewProfile() {
  const myReviews = state.reviews.length;
  return `<div class="two-col">
    <section class="panel">
      <p class="eyebrow" style="color:var(--green-600)">Profile</p>
      <h1>${esc(state.profile.name)}</h1>
      <p class="meta">${esc(state.profile.city)}, Canada · Demo profile (no account or sign-in)</p>
      <div class="stats" style="margin-top:20px">
        <div class="stat"><strong>${state.saved.length}</strong><span>Saved dishes</span></div>
        <div class="stat"><strong>${myReviews}</strong><span>Reviews in app</span></div>
      </div>
      <div class="card-actions">
        <button class="btn" data-action="go" data-view="saved">View saved</button>
        <button class="btn btn-ghost" data-action="go" data-view="add-dish">Add a dish</button>
        <button class="btn btn-danger" data-action="reset-demo">Reset demo data</button>
      </div>
    </section>
    <aside class="panel">
      <h2>Edit profile</h2>
      <form data-form="profile">
        <div class="field"><label for="profileName">Display name</label>
          <input id="profileName" name="name" type="text" value="${esc(state.profile.name)}" required maxlength="60" /></div>
        <div class="field"><label for="profileCity">City</label>
          <input id="profileCity" name="city" type="text" value="${esc(state.profile.city)}" required maxlength="60" /></div>
        <button class="btn btn-gold" type="submit">Save profile</button>
      </form>
    </aside>
  </div>`;
}

function dishFormFields(dish = {}) {
  return `
    <div class="field"><label>Dish name</label>
      <input name="name" type="text" required maxlength="80" value="${esc(dish.name || "")}" placeholder="e.g. Chicken Shawarma Wrap" /></div>
    <div class="form-row">
      <div class="field"><label>Price (CAD)</label>
        <input name="price" type="number" min="0" step="0.01" required value="${dish.price ?? ""}" placeholder="12.99" /></div>
      <div class="field"><label>Emoji</label>
        <input name="emoji" type="text" maxlength="4" value="${esc(dish.emoji || "🍽️")}" /></div>
    </div>
    <div class="field"><label>Description</label>
      <textarea name="description" rows="3" maxlength="300" placeholder="What makes it worth it?">${esc(dish.description || "")}</textarea></div>
    <div class="field"><label>Tags (comma separated)</label>
      <input name="tags" type="text" maxlength="120" value="${esc((dish.tags || []).join(", "))}" placeholder="Popular, Spicy option" /></div>
    <label class="checkline"><input name="halal" type="checkbox" ${dish.halal ? "checked" : ""} /> Halal</label>`;
}

function viewAddDish() {
  return `<section class="panel" style="max-width:760px;margin-inline:auto">
    <p class="eyebrow" style="color:var(--green-600)">Community</p>
    <h1>Add a dish</h1>
    <p class="meta">New dishes go to the admin moderation queue first. Approve them in the Admin role to make them live.</p>
    <form data-form="add-dish">
      <div class="field"><label for="addRestaurant">Restaurant</label>
        <select id="addRestaurant" name="restaurantId">
          ${state.restaurants.map((r) => `<option value="${r.id}">${esc(r.name)} — ${esc(r.area)}</option>`).join("")}
        </select></div>
      ${dishFormFields()}
      <div class="card-actions" style="margin-top:18px">
        <button class="btn btn-gold" type="submit">Submit for review</button>
        <button class="btn btn-ghost" type="button" data-action="go" data-view="explore">Cancel</button>
      </div>
    </form>
  </section>`;
}

/* ---------- Partner view ---------- */
function viewPartner() {
  const r = restaurantById(PARTNER_RESTAURANT_ID);
  const dishes = state.dishes.filter((d) => d.restaurantId === r.id);
  const dishIds = dishes.map((d) => d.id);
  const reviews = state.reviews.filter((rev) => dishIds.includes(rev.dishId));
  const views = dishes.reduce((sum, d) => sum + (d.views || 0), 0);
  const saves = dishes.reduce((sum, d) => sum + (d.saves || 0), 0);

  return `
  <div class="section-head"><div>
    <h2>Partner dashboard — ${esc(r.name)}</h2>
    <p>Demo partner account. Changes appear on the customer side immediately.</p></div></div>

  <div class="stats">
    <div class="stat"><strong>${views.toLocaleString("en-CA")}</strong><span>Dish views</span></div>
    <div class="stat"><strong>${saves.toLocaleString("en-CA")}</strong><span>Saves</span></div>
    <div class="stat"><strong>${reviews.length}</strong><span>Reviews</span></div>
    <div class="stat"><strong>${dishes.filter((d) => d.status === "live").length}</strong><span>Live dishes</span></div>
  </div>

  <div class="two-col">
    <section class="panel">
      <h2>Your dishes</h2>
      ${dishes.length ? dishes.map((d) => `
        <article class="review">
          <div class="review-head"><strong>${esc(d.emoji || "🍽️")} ${esc(d.name)}</strong>
            <span class="status ${d.status === "live" ? "status-live" : "status-pending"}">${esc(d.status)}</span></div>
          <p class="meta">${money(d.price)} CAD · Taste ${Number(d.taste).toFixed(1)} · Value ${Number(d.value).toFixed(1)} · ${d.views || 0} views</p>
          <form data-form="partner-price" data-id="${d.id}" class="searchbar">
            <input name="price" type="number" min="0" step="0.01" value="${d.price}" aria-label="Price for ${esc(d.name)}" />
            <button class="btn btn-small" type="submit">Update price</button>
            <button class="btn btn-danger btn-small" type="button" data-action="partner-delete" data-id="${d.id}">Delete</button>
          </form>
        </article>`).join("") : `<p class="meta">No dishes yet.</p>`}

      <h2 style="margin-top:30px">Customer reviews</h2>
      ${reviews.length ? reviews.map((rev) => {
        const dish = dishById(rev.dishId);
        return `<article class="review">
          <div class="review-head"><strong>${esc(rev.author)}</strong><span class="meta">${esc(dish ? dish.name : "")}</span></div>
          <p>${esc(rev.comment)}</p>
          ${rev.reply ? `<div class="reply"><strong>Your reply:</strong> ${esc(rev.reply)}</div>` : `
          <form data-form="partner-reply" data-id="${rev.id}" class="searchbar">
            <input name="reply" type="text" required maxlength="300" placeholder="Reply to this review…" aria-label="Reply" />
            <button class="btn btn-small" type="submit">Reply</button>
          </form>`}
        </article>`;
      }).join("") : `<p class="meta">No reviews yet.</p>`}
    </section>

    <aside>
      <section class="panel" style="margin-bottom:22px">
        <h2>Add a dish</h2>
        <p class="meta">Partner dishes go live right away in this demo.</p>
        <form data-form="partner-add-dish">${dishFormFields()}
          <button class="btn btn-gold" type="submit" style="margin-top:16px">Publish dish</button>
        </form>
      </section>
      <section class="panel">
        <h2>Restaurant profile</h2>
        <form data-form="partner-profile">
          <div class="field"><label>Name</label><input name="name" type="text" value="${esc(r.name)}" required maxlength="80" /></div>
          <div class="field"><label>Cuisine</label><input name="cuisine" type="text" value="${esc(r.cuisine)}" required maxlength="60" /></div>
          <div class="field"><label>Area</label><input name="area" type="text" value="${esc(r.area)}" required maxlength="60" /></div>
          <div class="field"><label>Hours</label><input name="hours" type="text" value="${esc(r.hours)}" required maxlength="60" /></div>
          <label class="checkline"><input name="halal" type="checkbox" ${r.halal ? "checked" : ""} /> Halal restaurant</label>
          <button class="btn" type="submit" style="margin-top:16px">Save profile</button>
        </form>
      </section>
    </aside>
  </div>`;
}

/* ---------- Admin view ---------- */
function viewAdmin() {
  const pending = state.dishes.filter((d) => d.status === "pending");
  const totalViews = state.dishes.reduce((sum, d) => sum + (d.views || 0), 0);

  return `
  <div class="section-head"><div>
    <h2>Admin dashboard</h2>
    <p>Moderate submissions, feature dishes and watch platform totals.</p></div></div>

  <div class="stats">
    <div class="stat"><strong>${state.restaurants.length}</strong><span>Restaurants</span></div>
    <div class="stat"><strong>${liveDishes().length}</strong><span>Live dishes</span></div>
    <div class="stat"><strong>${pending.length}</strong><span>Pending review</span></div>
    <div class="stat"><strong>${state.reviews.length}</strong><span>Reviews</span></div>
    <div class="stat"><strong>${totalViews.toLocaleString("en-CA")}</strong><span>Total dish views</span></div>
  </div>

  <section style="margin-bottom:28px">
    <div class="section-head"><div><h2>Moderation queue</h2><p>Approve to publish instantly, or reject to remove.</p></div></div>
    ${pending.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Dish</th><th>Restaurant</th><th>Price</th><th>Actions</th></tr></thead>
      <tbody>${pending.map((d) => { const r = restaurantById(d.restaurantId); return `<tr>
        <td><strong>${esc(d.emoji || "🍽️")} ${esc(d.name)}</strong><br><span class="meta">${esc(d.description)}</span></td>
        <td>${esc(r ? r.name : "")}</td><td>${money(d.price)}</td>
        <td><div class="row-actions">
          <button class="btn btn-small" data-action="admin-approve" data-id="${d.id}">Approve</button>
          <button class="btn btn-danger btn-small" data-action="admin-reject" data-id="${d.id}">Reject</button>
        </div></td></tr>`; }).join("")}</tbody></table></div>`
      : `<div class="empty"><strong>Queue is clear</strong>Customer-submitted dishes will appear here.</div>`}
  </section>

  <section>
    <div class="section-head"><div><h2>All dishes</h2><p>Feature dishes on Explore, or remove listings and reviews.</p></div></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Dish</th><th>Restaurant</th><th>Price</th><th>Status</th><th>Featured</th><th>Actions</th></tr></thead>
      <tbody>${state.dishes.map((d) => { const r = restaurantById(d.restaurantId); return `<tr>
        <td><strong>${esc(d.emoji || "🍽️")} ${esc(d.name)}</strong></td>
        <td>${esc(r ? r.name : "")}</td><td>${money(d.price)}</td>
        <td><span class="status ${d.status === "live" ? "status-live" : "status-pending"}">${esc(d.status)}</span></td>
        <td>${d.featured ? "Yes" : "No"}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-small" data-action="admin-feature" data-id="${d.id}">${d.featured ? "Unfeature" : "Feature"}</button>
          <button class="btn btn-danger btn-small" data-action="admin-delete-dish" data-id="${d.id}">Delete</button>
        </div></td></tr>`; }).join("")}</tbody></table></div>
  </section>

  <section style="margin-top:28px">
    <div class="section-head"><div><h2>Reviews</h2></div></div>
    ${state.reviews.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Author</th><th>Dish</th><th>Comment</th><th>Actions</th></tr></thead>
      <tbody>${state.reviews.map((rev) => { const d = dishById(rev.dishId); return `<tr>
        <td>${esc(rev.author)}</td><td>${esc(d ? d.name : "")}</td><td>${esc(rev.comment)}</td>
        <td><button class="btn btn-danger btn-small" data-action="admin-delete-review" data-id="${rev.id}">Remove</button></td>
      </tr>`; }).join("")}</tbody></table></div>`
      : `<div class="empty"><strong>No reviews</strong></div>`}
  </section>`;
}

/* ---------- Render ---------- */
function render() {
  document.getElementById("savedCount").textContent = state.saved.length;
  document.querySelectorAll(".role-btn").forEach((btn) =>
    btn.classList.toggle("is-active", btn.dataset.role === role));
  document.querySelectorAll(".main-nav button").forEach((btn) =>
    btn.classList.toggle("is-active", role === "customer" && btn.dataset.nav === view));

  if (role === "partner") { $app.innerHTML = viewPartner(); return; }
  if (role === "admin") { $app.innerHTML = viewAdmin(); return; }

  const views = {
    explore: viewExplore, search: viewSearch, saved: viewSaved,
    profile: viewProfile, "dish-detail": viewDishDetail,
    restaurant: viewRestaurant, "add-dish": viewAddDish
  };
  $app.innerHTML = (views[view] || viewExplore)();
}

function go(nextView) {
  role = "customer";
  view = nextView;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Events ---------- */
document.addEventListener("click", (event) => {
  const nav = event.target.closest("[data-nav]");
  if (nav) { event.preventDefault(); go(nav.dataset.nav); return; }

  const roleBtn = event.target.closest("[data-role]");
  if (roleBtn) { role = roleBtn.dataset.role; render(); window.scrollTo({ top: 0 }); return; }

  const el = event.target.closest("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;

  if (action === "go") go(el.dataset.view);
  if (action === "filter") { activeFilter = el.dataset.filter; render(); }

  if (action === "open-dish") {
    const dish = dishById(id);
    if (dish) { dish.views = (dish.views || 0) + 1; saveState(); }
    selectedDishId = id; go("dish-detail");
  }
  if (action === "open-restaurant") { selectedRestaurantId = id; go("restaurant"); }

  if (action === "toggle-save") {
    if (isSaved(id)) { state.saved = state.saved.filter((s) => s !== id); toast("Removed from Saved"); }
    else { state.saved.push(id); toast("Saved — find it under Saved ♥"); }
    saveState(); render();
  }

  if (action === "reset-demo") {
    if (window.confirm("Reset BiteLocal demo data on this device?")) {
      state = structuredClone(SEED); saveState(); searchTerm = ""; activeFilter = "all";
      go("explore"); toast("Demo data reset");
    }
  }

  if (action === "partner-delete" || action === "admin-delete-dish" || action === "admin-reject") {
    state.dishes = state.dishes.filter((d) => d.id !== id);
    state.saved = state.saved.filter((s) => s !== id);
    state.reviews = state.reviews.filter((rev) => rev.dishId !== id);
    saveState(); render(); toast("Dish removed");
  }
  if (action === "admin-approve") {
    const dish = dishById(id);
    if (dish) { dish.status = "live"; saveState(); render(); toast("Dish approved and live"); }
  }
  if (action === "admin-feature") {
    const dish = dishById(id);
    if (dish) { dish.featured = !dish.featured; saveState(); render(); }
  }
  if (action === "admin-delete-review") {
    state.reviews = state.reviews.filter((rev) => rev.id !== id);
    saveState(); render(); toast("Review removed");
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-form]");
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  const kind = form.dataset.form;

  if (kind === "search") {
    searchTerm = String(data.get("q") || "");
    if (/under\s*\$?15/i.test(searchTerm)) { activeFilter = "under15"; searchTerm = ""; }
    go(view === "search" ? "search" : "explore");
  }

  if (kind === "review") {
    const dish = dishById(form.dataset.dish);
    const taste = Number(data.get("taste")), portion = Number(data.get("portion")), value = Number(data.get("value"));
    state.reviews.unshift({
      id: uid("rev"), dishId: dish.id,
      author: String(data.get("author") || "Guest").trim(),
      taste, portion, value,
      pricePaid: Number(data.get("pricePaid") || dish.price),
      comment: String(data.get("comment") || "").trim(), reply: ""
    });
    // Fold the review into the dish scores (simple running blend).
    const blend = (score, rating) => Math.round(((score * 4 + rating * 2) / 5) * 10) / 10;
    dish.taste = blend(dish.taste, taste);
    dish.portion = blend(dish.portion, portion);
    dish.value = blend(dish.value, value);
    saveState(); render(); toast("Review submitted — thank you!");
  }

  if (kind === "add-dish" || kind === "partner-add-dish") {
    const isPartner = kind === "partner-add-dish";
    state.dishes.unshift({
      id: uid("d"),
      restaurantId: isPartner ? PARTNER_RESTAURANT_ID : String(data.get("restaurantId")),
      name: String(data.get("name") || "").trim(),
      emoji: String(data.get("emoji") || "🍽️").trim() || "🍽️",
      price: Number(data.get("price") || 0),
      description: String(data.get("description") || "").trim(),
      tags: String(data.get("tags") || "").split(",").map((t) => t.trim()).filter(Boolean),
      halal: data.get("halal") === "on",
      taste: 8.5, portion: 8.5, value: 8.5,
      status: isPartner ? "live" : "pending",
      featured: false, views: 0, saves: 0
    });
    saveState();
    if (isPartner) { render(); toast("Dish published"); }
    else { go("explore"); toast("Submitted — an admin can approve it in the Admin role"); }
  }

  if (kind === "profile") {
    state.profile = {
      name: String(data.get("name") || "Guest Foodie").trim(),
      city: String(data.get("city") || "Toronto").trim()
    };
    saveState(); render(); toast("Profile saved");
  }

  if (kind === "partner-price") {
    const dish = dishById(form.dataset.id);
    if (dish) { dish.price = Number(data.get("price") || dish.price); saveState(); render(); toast("Price updated"); }
  }

  if (kind === "partner-reply") {
    const review = state.reviews.find((rev) => rev.id === form.dataset.id);
    if (review) { review.reply = String(data.get("reply") || "").trim(); saveState(); render(); toast("Reply posted"); }
  }

  if (kind === "partner-profile") {
    const r = restaurantById(PARTNER_RESTAURANT_ID);
    Object.assign(r, {
      name: String(data.get("name") || r.name).trim(),
      cuisine: String(data.get("cuisine") || r.cuisine).trim(),
      area: String(data.get("area") || r.area).trim(),
      hours: String(data.get("hours") || r.hours).trim(),
      halal: data.get("halal") === "on"
    });
    saveState(); render(); toast("Restaurant profile saved");
  }
});

render();
