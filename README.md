# Utkarsh Sharma — Portfolio

Built with **Next.js (React + Node.js API routes)**, **Tailwind CSS**, **Framer Motion**, and **Three.js**. Dark theme with pine-green and amber accents throughout.
Contact form sends email via **Resend** and also logs every submission to `data/messages.json`.

## Colors

All colors live as design tokens in `tailwind.config.ts` — change them there and the whole site updates:
- `bg` `#0B0F0D` — page background
- `panel` `#131813` — card/panel background
- `ink` / `ink-dim` — primary / secondary text
- `rule` — borders
- `pine` / `pine-bright` — primary accent (buttons, links)
- `amber` — secondary accent (highlights, tags)

The hero is also `min-h-screen` so it always fills the viewport on load, regardless of content length.

## Visual effects

All five are Originkit components, wired in as provided:

- **Globe** (`components/effects/Globe.tsx`) — in the Location section, starts facing Chandigarh and keeps rotating even on hover (drag still works)
- **Vortex / Tornado** (`components/effects/Vortex.tsx`) — the hero background, retuned to pine/amber via props. **One disclosed fix**: removed the `renderer.forceContextLoss()` call from cleanup. In Next.js dev mode, React 18 Strict Mode double-invokes effects (mount → cleanup → mount again) to surface bugs; `forceContextLoss()` permanently killed the WebGL context, and the immediate remount then failed to get a fresh one on the same canvas — this is what made the Vortex intermittently fail to appear. `renderer.dispose()` alone already frees GPU resources correctly, so dropping that one call fixes it without touching anything else.
- **Chromatic Waves** (`components/effects/ChromaticWaves.tsx`, exports as `DottedBg2`) — the halftone background behind the contact section, toned down with low-alpha colors, with the actual contact content sitting in a solid backdrop panel on top for guaranteed legibility
- **ASCII Reveal** (`components/effects/AsciiReveal.tsx`, exports as `AsciiImage`) — in the About section, filling what used to be dead space. Uses a placeholder image until you set `profile.photoUrl` in `lib/data.ts`; hover it to see the reveal effect
- **Appear Text** (`components/effects/AppearText.tsx`, exports as `KineticTextGrid`) — the kinetic "OPEN TO WORK" banner between Skills and Contact
- **User Cursor** (`components/effects/UserCursor.tsx`) — wraps the *entire page* via the `fullScreen` prop, so the custom cursor shows everywhere. **Three small, disclosed changes from your pasted source** (everything else — springs, timing, rendering — is untouched):
  1. Added an optional `children` prop so it can wrap real page content — the original renders nothing but the cursor layer itself, since it's built as a standalone demo box
  2. Promoted the hardcoded `fullScreen = false` to an optional prop
  3. **Bug fix**: in `fullScreen` mode, the cursor layer was `position: absolute` inside the host div — which for a page-wrapping host means its coordinates are relative to the *top of the whole page*, not the viewport. Since the pointer math already used viewport-relative `clientX/clientY`, this lined up perfectly at scroll position zero (in the hero) but drifted off-screen the moment you scrolled past it — that's why the cursor "disappeared" after the hero. Fixed by portaling the cursor layer to `document.body` with `position: fixed`, which the source's own comment said it should do but the code never actually implemented.
  (Also added a `"use client"` directive, missing from the pasted source but required since it uses hooks.)

Plus a few original, non-Originkit micro-interactions:
- **TextReveal** — scroll-triggered word-by-word reveal, used on the hero tagline and about summary
- **TiltCard** — 3D tilt-on-hover for project cards
- **MagneticButton** — buttons that pull slightly toward the cursor
- **ScrollProgress** — a thin progress bar fixed to the top of the page

**Performance:** Vortex, Chromatic Waves, and Globe are three separate WebGL contexts. To keep the site smooth:
- Globe and Chromatic Waves are wrapped in `LazyMount` (`components/effects/LazyMount.tsx`) — they don't initialize at all until scrolled near, so only the hero's Vortex is running on initial load instead of all three fighting for the GPU at once.
- Vortex's particle/strand/comet counts were trimmed roughly in half from the defaults (`Hero.tsx`) — the strand count in particular matters a lot, since each one redraws 400 segments ~30x/second.
- Removed `backdrop-blur` from the two panels that sit directly on top of animated canvases (Hero's terminal card, Contact's form panel) — a blur filter over constantly-repainting content forces the browser to resample every single frame, which was a real, measurable jank source. Swapped for solid panel backgrounds instead.

If it's still heavy on lower-end devices, the next cuts to make (in order of impact): drop `comets={false}` on Vortex, lower `lineOptions.count` further, or lower Globe's `detail`/`dots.density`.

## Latest additions

- **Light Cables** (`components/effects/LightCables.tsx`) — the About section background, lazy-mounted, pine/amber retuned, with a readability scrim. One disclosed addition: a `trackSection` prop so the cables react to the pointer anywhere over the section (the canvas sits *behind* the content, so it could never receive the pointer itself).
- **Cobalt Sprite** (`components/effects/CobaltSprite.tsx`) — the floating chat launcher; its eyes follow the cursor across the page. Disclosed changes: removed the `framer` import and Framer property controls (not available in Next.js), typed two default literals so `next build` type-checks, and dropped `loseContext()` from cleanup (same Strict Mode issue as Vortex).
- **AI chat widget** (`components/ChatWidget.tsx`, `lib/chat.ts`) — bottom-right launcher, panel, suggested prompts, typing indicator, Esc to close, accessible dialog. **Preview only**: `getReply()` in `lib/chat.ts` answers from `lib/data.ts` with keyword matching. To go live, add `app/api/chat/route.ts` and swap the body of `getReply()` (instructions are in the comment there).
- **SEO / sharing**: Open Graph + Twitter metadata, generated share image (`app/opengraph-image.tsx`), favicon (`app/icon.svg`), `robots.ts`, `sitemap.ts`, Person JSON-LD.
- **Contact form**: input length limits, honeypot field, and on Vercel it now returns a clear error if `RESEND_API_KEY` is missing (instead of silently "succeeding" and losing the message).

## Deploying to Vercel

1. Push this folder to a GitHub repo (`node_modules`, `.env*`, `.next` are already ignored).
2. vercel.com → Add New → Project → import the repo. Framework preset: Next.js (auto-detected). No build settings to change.
3. Add Environment Variables: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, and optionally `NEXT_PUBLIC_SITE_URL` (your custom domain, used for share links and sitemap).
4. Deploy. Before sharing the link, set `profile.photoUrl` in `lib/data.ts` and add project `link`s.

## Performance notes

- **Off-screen pausing** (`lib/onscreen.ts`): Vortex, Globe, Chromatic Waves, ASCII panel and Light Cables skip rendering while scrolled out of view (the sprite already did).
- **Light Cables** renders at 1x pixel ratio with adaptive resolution (drops to as low as 0.5x if frames run long) and 36 cables in About. Its shader loops over every cable per pixel, so this was the most expensive effect.
- **Lazy code loading**: three.js / d3-geo / ogl chunks load via `next/dynamic` only when their section is about to appear.
- **Lite mode** (`lib/useLite.ts`): reduced-motion, Data Saver and small touch screens skip Vortex, Light Cables and Chromatic Waves.
- Removed `backdrop-blur` from the sticky nav (it re-blurred the animated canvases behind it every frame); trimmed Vortex to 56 strands / 1100 dots.

## Adding features later

The codebase is set up to make this easy to extend:
- All content lives in `lib/data.ts` — new projects, skills, etc. just need a new entry there
- Each section is its own component in `components/`, so a new section is: add a component, import it in `app/page.tsx`
- Reusable visual effects live in `components/effects/` — new ones can follow the same pattern (a self-contained client component with its own props)
- Design tokens are centralized in `tailwind.config.ts`, so a rebrand or new accent color is a one-file change

## 1. Install

```bash
npm install
```

## 2. Set up the contact form (Resend)

1. Create a free account at https://resend.com
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Get an API key from the Resend dashboard and paste it into `.env.local` as `RESEND_API_KEY`.
4. For real production email, verify your own domain in Resend and set `CONTACT_FROM_EMAIL`
   to an address on that domain (e.g. `hello@yourdomain.com`). Until then, `onboarding@resend.dev`
   works for testing but only delivers to the email you signed up with.
5. `CONTACT_TO_EMAIL` is already set to your email — change it if needed.

If you skip this step entirely, the form still works: it saves every message to
`data/messages.json` on the server, it just won't email you.

## 3. Run locally

```bash
npm run dev
```

Visit http://localhost:3000

## 4. Deploy (recommended: Vercel)

```bash
npm install -g vercel
vercel
```

Then add your `.env.local` variables as Environment Variables in the Vercel project settings
(Settings → Environment Variables) so the deployed contact form can send email.

**Note on the local JSON store:** `data/messages.json` works fine locally, but most serverless
hosts (including Vercel) have a read-only filesystem in production, so writes there will
silently fail and only the email send will work. If you want submissions properly persisted
in production, swap the `saveMessage()` function in `app/api/contact/route.ts` for a real
database (Postgres via Supabase/Neon, or MongoDB Atlas are both easy free-tier options).

## Editing content

Everything text-based (bio, projects, skills, certifications, contact info) lives in one place:

```
lib/data.ts
```

Edit that file and the whole site updates — no need to touch any component.

## Structure

```
app/
  layout.tsx          → fonts + global metadata
  page.tsx             → assembles all sections
  globals.css           → base styles, design tokens
  api/contact/route.ts   → Node backend: validates, emails via Resend, saves to JSON
components/
  Nav.tsx               → sticky breadcrumb-style nav
  Hero.tsx              → typed terminal intro + Vortex background + User Cursor
  About.tsx             → bio, education, certifications, achievements
  Projects.tsx           → project timeline with tilt cards
  Skills.tsx             → grouped skill tags
  AvailabilityBanner.tsx  → Appear Text kinetic banner
  Contact.tsx            → working contact form + Chromatic Waves background
  Location.tsx           → Globe + footer
  effects/
    Globe.tsx             → Originkit Globe (as provided)
    Vortex.tsx            → Originkit Tornado (as provided)
    ChromaticWaves.tsx     → Originkit Chromatic Waves (as provided)
    AsciiReveal.tsx         → Originkit ASCII Reveal (as provided)
    UserCursor.tsx           → Originkit User Cursor (2 disclosed changes, see above)
    AppearText.tsx            → Originkit Appear Text (as provided)
    TextReveal.tsx              → original, word-by-word scroll reveal
    TiltCard.tsx                  → original, 3D hover tilt
    MagneticButton.tsx             → original, magnetic hover pull
    ScrollProgress.tsx              → original, top progress bar
lib/data.ts             → ALL editable content lives here
```
