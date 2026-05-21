# R3F Particle Portfolio

A personal-website template built around a **single persistent R3F canvas**: visitors land on a three-panel entry, click an animal, and watch its particles explode-and-reform into the hub silhouette — all in the same WebGL context, no page-load flash.

This repo is the visual / architectural skeleton, with personal content stripped out. Fork it, swap in your own art and copy, and ship.

## What's here

```
/                Three-panel entry (only cat is wired in this template)
/cat             The hub — particle character + decorations + UI overlay
/cat/essays      MDX-driven essay list + detail
/cat/toys        Card grid sourced from content/cat/toys.json
/cat/photos      Image grid sourced from content/cat/photos/index.json
/api/leave-message  POST endpoint — Vercel KV + optional Resend notification
```

## Why one canvas

Spec calls for "无白屏 / 无 page reload" between entry and hub. Two separate
`<Canvas>` instances (one per route) would tear down + reinit the WebGL
context on `router.push`, producing a 100–400ms blank frame. So:

- `SiteCanvas` lives in `app/layout.tsx` and never unmounts.
- `SceneSwitcher` inside it reads a Zustand `sceneState` and swaps R3F children:
  `'entry'`, `'transitioning_to_cat'`, `'cat'`.
- Page components are HTML only (bg layers, decorations, UI overlay). They
  set `sceneState` on mount.
- Click handler runs the in-canvas morph for 2s, then `router.push` swaps
  HTML beneath an unchanging canvas.

The handoff itself: during `'transitioning_to_cat'`, `HubScene` is mounted
**invisibly** (cat α=0, decorations α=0) so its particles are pre-sampled
before the route fires. On `'cat'`, cat snaps to α=1 (continuous from the
EntryAnimal's converged position) and decorations fade in over 600ms.

## Particle morph

`EntryAnimal` runs per-particle trajectories during the click animation:

1. **Scatter phase (0 → 1.0s)** — smoothstep ease. Each particle picks a random
   direction and a long-tail distance from its own silhouette source. 92% drift
   short, 8% fly far. Result: chaotic puff around the source, not a uniform
   viewport fill.
2. **Reform phase (1.0 → 2.0s)** — ease-out cubic. Particles converge from their
   scatter point to the hub silhouette position.

Per-particle delays (0–20% of duration) stagger the motion so the cloud
breathes apart rather than moving in lockstep.

## Tech stack

- **Next.js 14** (App Router, RSC where it makes sense)
- **React Three Fiber 8** + **Three.js 0.171** + custom GLSL shaders
- **Zustand** (with persist middleware) for global state
- **Tailwind CSS** + per-animal font tokens
- **MDX** via `@next/mdx` + `next-mdx-remote/rsc` for essay rendering
- **Vercel KV** (Upstash Redis) for leave-message storage
- **Resend** (optional) for email notifications
- **Vitest** + Testing Library + Playwright for tests

## Quick start

```sh
git clone https://github.com/llr-selfgit/r3f-particle-portfolio.git
cd r3f-particle-portfolio
bun install        # or npm / pnpm / yarn
bun run dev        # http://localhost:3000
```

The dev server runs without any env vars — leave-message will 500 on submit
until you wire up Vercel KV.

## Where to put your own content

| Slot               | File                                              |
|--------------------|---------------------------------------------------|
| Name / bio         | `content/cat/bio.ts`                              |
| UI copy / voice    | `content/cat/voice.json`                          |
| Quotes (random)    | `content/cat/quotes.json`                         |
| Essays             | `content/cat/essays/*.mdx`                        |
| Toys / projects    | `content/cat/toys.json`                           |
| Photos             | `content/cat/photos/index.json` + `public/cat/photos/` |
| Background art     | `public/assets/cat/bg-hub.png`                    |
| Character silhouette | `public/assets/cat/char-sketch.png`             |

Essays use frontmatter (`title`, `date`, `summary`, `tags`). Sort is by `date`
descending. Photos JSON: `{ src, caption?, date?, alt? }`.

## Enabling wolf / deer hubs

This template ships only cat assets. To add the wolf or deer panel:

1. Drop `public/assets/<animal>/{bg-hub,char-sketch}.png` + any decorations.
2. Add to `EntryScene`'s `animals` array (`components/canvas/scenes/EntryScene.tsx`).
3. Set `enabled: true` on the panel in `app/page.tsx`'s `PANELS`.
4. Create `app/<animal>/page.tsx` mirroring `app/cat/page.tsx` and a
   `content/<animal>/` directory.
5. `HubScene` already accepts `animal` — pass `'wolf'` or `'deer'`.

The `useIntroAnimation` durations differ per animal (`lib/intro-animation.ts`).

## Leave-message backend

`POST /api/leave-message` validates payload, applies a 60s per-IP rate limit,
pushes to `messages:<animal>` list in Vercel KV, and (optionally) emails the
configured recipient via Resend. Copy `.env.example` → `.env.local` and fill in
real values.

## Deploy

Push to a Vercel project. Add KV via the Vercel dashboard → it injects the
`KV_*` env vars automatically. Set `RESEND_API_KEY` + `RECIPIENT_EMAIL` if you
want email notifications.

## Notes

- The `app/[animal]/layout.tsx` route is a placeholder for future wolf / deer hubs.
- The `Animal` type still includes `'wolf' | 'deer'` so the scaffolding is
  ready when you add their assets — but the entry triptych in this template
  only routes cat.
- `BooksDecoration.tsx` is the older sprite-driven prototype; the active
  hub uses `BooksFrames.tsx` (particle-ized 4-frame page-flip).

## License

MIT — see [LICENSE](LICENSE).
