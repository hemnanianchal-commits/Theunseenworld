# THE UNSEEN WORLD

An interactive, frontend-only web experience built with React, TypeScript, Tailwind CSS, Motion, HTML5 Canvas, and the Web Audio API.

Visitors explore five imaginary miniature universes hidden inside ordinary everyday objects (**The Raindrop**, **The Leaf**, **The Stone**, **The Flower**, and **The Key**), uncover 25 landmarks and hidden sanctuaries, unlock 3 cross-world connections, and track everything locally in a persistent Discovery Journal.

## Architecture

- **100% Frontend-Only**: No backend server, database, authentication, or external API keys required.
- **Persistent Progress**: Discoveries, visited worlds, timestamps, and cross-world connections are stored in `localStorage` under `the_unseen_world_progress_v1` with graceful fallback and inline reset confirmation.
- **Generative Soundscapes**: Ambient drones and discovery chimes are synthesized client-side using the Web Audio API (`src/utils/ambientAudio.ts`), with a mute/unmute toggle in the navigation bar and world explorer.
- **Accessibility & Motion**: Respects `prefers-reduced-motion`, supports keyboard navigation (`Escape`, `Tab` focus trapping in modals), and uses semantic landmarks and ARIA live announcements.

## Local Development

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the Vite development server on port 3000
- `npm run lint` — Run TypeScript typechecking (`tsc --noEmit`)
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
