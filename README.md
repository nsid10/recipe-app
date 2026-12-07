# Recipe App

Copyright (c) 2026 Nahian Siddique. Licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE): free for personal and other noncommercial use, not for commercial use.

The license covers the app's code and design only. The recipes in `src/recipes/` are sample content, not part of the software, and are not licensed under these terms; any rights in them stay with their respective owners.

A phone-first recipe book. Each recipe can be read in full, or as short-hand cards for prepping and cooking. It is built with Svelte and Vite; recipe storage in a database is planned for later.

## Modes

Open a recipe from the contents page, then use the bar at the bottom.

- **Recipe**: the full recipe and instructions, as written.
- **Cook**: the Prep and Cook cards for every page, one after the other. Each step shows its ingredients at the upper left and the action at the lower right. A 1/2×, 1×, 2× or 3× selector scales every ingredient amount; timers stay as written and each card runs its own.
- **Shop**: a shopping list that adds up ingredients used in more than one place (for example garlic in a marinade and a sauce). Ticks are remembered on the device.
- **Edit**: tables for the ingredients, card steps, full instructions and notes. Changes save on the device as you type.

A recipe can have several pages (Butter Chicken has Marinade and Final cook). Pages show as headings, never as tabs.

## Layout

- `index.html`, `src/`, `public/`: the Svelte + Vite app
- `src/recipes/`: sample recipes as JSON, one file per recipe (tracked by git)
- `recipes/`: recipe source files such as markdown (not tracked by git)
- `.idea/`: planning notes (not tracked by git)

A recipe file holds the full instructions (`instructions`) and the short-hand card rows (`pages[].rows`) separately. The shape is described at the top of `src/lib/logic/recipes.js`.

## Running the app

```sh
npm install
npm run dev
```

`npm run build` makes a production build in `dist/`. `npm test` runs the unit tests for the shopping list logic.

## Status

Prototype using three sample recipes. Edits and new recipes are stored in this browser's localStorage. Other recipes will be stored in the database later.
