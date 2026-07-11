# Little Bites (ביסים קטנים) 🍼

A shared baby-food recipe book, meal planner, and grocery list for co-parents. Both partners stay in sync in real time — changes made on one device (laptop or phone) instantly appear on the other.

The UI is in Hebrew with a full right-to-left (RTL) layout, and the weekly meal planner starts the week on Sunday (Israeli convention).

## Features

- **Co-Parent Syncing** — Express + WebSocket backend persists every change server-side and pushes it live to all connected devices.
- **Active Profile Swapper** — tag who's cooking: אמא (Mom), אבא (Dad), or מטפלת (Nanny).
- **Custom Baby Name** — personalizes the app header (saved locally per device).
- **Recipe Directory** — browse by developmental stage:
  - שלב 1 · 4-6 Months (thin purées)
  - שלב 2 · 6-8 Months (thicker mashes)
  - שלב 3 · 8-10 Months (finger foods)
  - שלב 4 · 10-12+ Months (toddler bites)
- **Pre-populated library** of 5 starter recipes, written in Hebrew.
- **Gemini Co-Cooker** — enter fridge ingredients + baby's stage, and Gemini invents a safe, age-appropriate recipe (in Hebrew) you can save straight to your catalog.
- **Weekly Meal Planner** — assign a saved recipe or custom text to breakfast/lunch/dinner/snacks for each day.
- **Automated Grocery Sync** — tap the 🛒 on a planned recipe to push its ingredients into the shared shopping list.

## Running locally

```bash
npm install
npm start
```

The app runs at http://localhost:3000.

To enable the Gemini Co-Cooker, set an API key before starting the server:

```bash
export GEMINI_API_KEY="your-key-here"
npm start
```

(Get a key from [Google AI Studio](https://aistudio.google.com/apikey).) Without a key, the rest of the app works normally — only the Co-Cooker tab is disabled.

## Data storage

All shared data (recipes, meal plan, grocery list, active profile) lives in `server/data.json`, created automatically on first run and seeded with 5 starter recipes. The baby's name is stored only in each device's browser `localStorage`, as it's a personalization setting rather than shared data.
