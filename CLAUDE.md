# CLAUDE.md

Working rules for this repository.

## What this is

- A Vite + React single-page app (SPA), written in JavaScript. No backend.
- Pokémon data comes from the public PokéAPI at https://pokeapi.co.
- The site is deployed to GitHub Pages and served at `/pokedex-sf/`
  (the base path in `vite.config.js` must match the repository name).

## Running locally

Node 24 is used in CI; a recent Node LTS works locally.

```sh
npm install      # install dependencies first
npm run dev      # start the dev server
npm run build    # produce a production build in dist/
```

## Definition of done

A change is done when all of the following hold:

- Dependencies install cleanly (`npm install`).
- `npm run build` passes from a clean checkout.
- The live page renders visible content (not a blank screen).
- There are no console errors.

## Contributing

All future changes go through a branch and a pull request — do not commit
directly to `main`. The CI runs `npm run build` on every pull request, and a
push to `main` builds and deploys `dist/` to GitHub Pages.
