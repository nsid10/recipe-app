# Recipe App

Copyright (c) 2026 Nahian Siddique. All rights reserved. This project is proprietary; see [LICENSE](LICENSE).

A phone-first recipe book. Each recipe can be read in full, or as short-hand cards for prepping and cooking. It is built with Svelte and Vite; recipe storage in a database is planned for later.

## Modes

Open a recipe from the contents page, then use the bar at the bottom.

- **View**: the full recipe and instructions, as written. Switch to **Card view** for the short-hand version.
- **Prep**: the prep card only. Each step shows its ingredients at the upper left and the action at the lower right.
- **Cook**: the cook card, with a timer on every step that has a time.
- **Shop**: a shopping list that adds up ingredients used in more than one place (for example garlic in a marinade and a sauce). Ticks are remembered on the device.
- **Edit**: tables for the ingredients, card steps, full instructions and notes. Changes save on the device as you type.

A recipe can have several pages (Butter Chicken has Marinade and Final cook). Page tabs appear in the card, Prep and Cook views.

## Layout

- `index.html`, `src/`, `public/`: the Svelte + Vite app
- `src/recipes/`: sample recipes as JSON, one file per recipe (tracked by git)
- `recipes/`: recipe source files such as markdown (not tracked by git)
- `.idea/`: planning notes (not tracked by git)

A recipe file holds the full instructions (`instructions`) and the short-hand card rows (`pages[].rows`) separately. The shape is described at the top of `src/lib/recipes.js`.

## Running the app

```sh
npm install
npm run dev
```

`npm run build` makes a production build in `dist/`. `npm test` runs the unit tests for the shopping list logic.

## Status

Prototype using three sample recipes. Edits and new recipes are stored in this browser's localStorage. Other recipes will be stored in the database later.
