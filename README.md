# Recipe App

Copyright (c) 2026 Nahian Siddique. All rights reserved. This project is proprietary; see [LICENSE](LICENSE).

A phone-first recipe app. Recipes show as cards, one per step, with Prep and Cook views. The app is being rebuilt with Svelte and Vite, with recipe storage planned for a database later.

## Layout

- `index.html`, `src/`, `public/`: the Svelte + Vite app
- `src/samples/`: sample recipes as JSON, one file per recipe (tracked by git)
- `recipes/`: recipe source files such as markdown (not tracked by git)
- `.idea/`: planning notes (not tracked by git)

## Running the app

```sh
npm install
npm run dev
```

`npm run build` makes a production build in `dist/`.

## Status

Prototype: card layout only, using three sample recipes. Other recipes will be stored in the database later.
