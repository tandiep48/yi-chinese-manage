# Project Overview

E-learning platform for Chinese language education. This repo (`yi-chinese-manage`) is the Next.js frontend that is replacing the Flask/Jinja frontend in `Learning/web_app/templates` and `Learning/web_app/static`. The Flask app in `Learning/` stays as the API backend.

The app has two halves that never share theme or data code:

| Half | Route | Audience | Styling |
| --- | --- | --- | --- |
| **Learner** | `/learner/*` (`app/learner/`) | Students | Scoped plain-CSS files + `--learner-*` tokens, sage/teal palette, Roboto |
| **Manage** | `/manage/*` (`app/manage/`) | Admins, editors and analysts (needs `manage:access`; each page also needs its `<resource>:read`) | Tailwind utilities, slate/indigo palette, Geist |

# Tech Stack

- **Backend:** Python (Flask) + PostgreSQL via SQLAlchemy, at `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`).
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, zod, Font Awesome, hanzi-writer, socket.io-client.
- **Next.js 16 has breaking changes vs. training data** — read the relevant guide in `node_modules/next/dist/docs/` before writing Next-specific code (see `AGENTS.md`).
- **Tests:** Vitest + Testing Library (`npm test`), Playwright responsive guard (`npm run test:e2e`).

# Global Execution Rules

## 0. Clarify Intent Before Any Plan (mandatory gate)

Before writing a plan, editing files, or running anything that changes state, confirm the request has a **clear intent**: you can state in one sentence _what_ changes, _where_ (route/page/component), _for whom_ (learner or admin), and _how we'll know it's done_.

- If any of those four is missing or has more than one reasonable reading, **ask the user first** — short, numbered questions, each offering the options you see and your recommended default. Then wait for the answer.
- Ask in particular when the request: names a screen loosely ("the dashboard", "the card"), could touch both `/learner` and `/manage`, changes a color/layout without a reference (screenshot, Flask page, or token name), needs backend/API changes, or overlaps something that already exists.
- Once intent is clear, restate it in one line ("Goal: …") at the top of the plan, then proceed.
- Small, unambiguous requests (a typo, a named one-line fix) pass the gate immediately.

## 1. Pre-Execution & Strategy (Think Before Doing)

Analyze the request and ask for clarification if you are unsure about:

- **1.1 Feature Intent:** What exactly the requested feature is supposed to achieve.
- **1.2 Implementation:** The technical strategy for executing the feature.
- **1.3 Duplication/Conflicts:** If the new feature seems to already exist or conflicts with existing functionality in the codebase. Search `components/`, `hooks/` and `lib/` before building something new.
- **1.4 Dependencies:** If the implementation requires third-party services, manual human setup, or paid subscriptions.

## 2. Coding Standards & Output

- **2.1 No Conversational Filler:** Output only the code. Do not explain every action, provide summaries for each item, or narrate your thought process. Only provide explanations if explicitly asked to do so. (Clarifying questions from rule 0 are always allowed.)
- **2.2 Performance & Readability:** Ensure the code is highly performant and readable for human review. Keep files under ~300 lines; split large components instead of growing them.
- **2.3 Automated Testing:** Always write test cases for new features (see _Testing_ below).
- **2.4 Housekeeping:** Clean up unneeded items, dead code, and unused imports within the specific folder you are working on.

## 3. Git & Version Control Constraints

- **3.1 Backend Branch:** All work in the `Learning/` folder must be done on the `dev_version_2.0` branch.
- **3.2 Frontend Branch:** All work in the `yi-chinese-manage/` folder must be done on the `dev` branch. Pushing `master` auto-deploys (`.github/workflows/deploy.yml`).
- **3.3 Pull Requests:** Only pull the latest code on these branches when explicitly instructed by the user.
- **3.4 Commit on Completion:** Commit code once a task item is finished. Keep each commit small and focused on a single item, using conventional prefixes (`feat(area):`, `fix(area):`, `style(area):`, `chore(area):`, `docs(area):`).
- **3.5 Commit Attribution:** End each commit message created by Claude with a co-author trailer naming the model you are running as, e.g. `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **3.6 Assets:** Only stage files under `public/gcs/` when the task is about those images; they often show as modified from unrelated work.

## 4. Color Theme

Tailwind v4 is configured in CSS — **there is no `tailwind.config.ts`**. All colors live as CSS custom properties; hex values belong only in these token files:

| File | Holds | Used by |
| --- | --- | --- |
| `app/styles/tokens.css` | Admin tokens (`--bg-*`, `--text-*`, `--accent*`, `--success/--error/--warning`, shadows, `--sidebar-w`) **and** brand tokens (`--brand-*`, `--space-*`, `--font-size-*`, `--page-gutter`, `--hamburger-safe`) | Whole app |
| `app/styles/learner-theme.css` | `.learner-theme` scope: `--learner-*` palette (bg `#cbe2d4` mint, text/primary `#576856` sage, nav `#007a61` teal, jade/emerald/gold/ruby accents, card shadows) | `/learner` only |
| `app/styles/base.css`, `base-chrome.css` | Element defaults, scrollbar, focus ring, selection, loaders | Whole app |
| `app/globals.css` | Only `@import`s the four files above | Root layout |

- **4.1 Learner color:** use `var(--learner-*)` (inside `.learner-theme`) or `var(--brand-*)` (outside it). Need a new color? Add a named token to `learner-theme.css` first, then reference it.
- **4.2 Manage color:** use Tailwind's slate/indigo utilities (`bg-indigo-500`, `text-slate-600`, `border-slate-200`), which match the admin tokens in `tokens.css`. Status: emerald/green = success, red/rose = error, amber = warning.
- **4.3** Keep arbitrary hex values (`bg-[#1a2b3c]`, `color: #abc`) inside the token files only. `text-[var(--learner-text)]` style token references are fine.
- **4.4** The app is light-only (`color-scheme: light`); skip dark-mode variants.
- **4.5** Hanzi font: `--han-font-family` is set at runtime by `HanziSettingsProvider` from the user's setting — use it for Chinese characters rather than hard-coding a font.

## 5. Layout & Responsive

- **5.1 Shells:** `app/learner/layout.tsx` wraps pages in `.learner-theme` → `AuthProvider` → `I18nProvider` → `HanziSettingsProvider` → `LearnerSessionProvider` → `SupportProvider` → `LearnerSidebar` (its Help entry opens the support panel) + `main.learner-main` with `VerifyEmailBanner` (shown while `user.verification_required`), the page inside `LearnerGate` (what a signed-out visitor may open) and `SupportWidget`. Fixed learner bars and panels start at `left: var(--learner-rail-w)` so they sit beside the sidebar. `app/manage/layout.tsx` wraps pages in `AuthProvider` → `ManageShell` (`Sidebar` + `TopBar`). New pages inherit these; avoid re-adding providers. While a session runs (`setActive` from `useLearnerSession()`), `LearnerSessionProvider` makes every in-app link ask with `QuitSessionDialog` first; wrap a button that leaves the session in `guard(action)`.
- **5.2 Mobile-first:** base styles target phones; enhance upward with `min-width` at **sm 480 · md 768 · lg 1024 · xl 1280** (learner CSS) or Tailwind `sm:/md:/lg:/xl:` (manage). Full rules: `docs/responsive-conventions.md` — read it before any learner layout work.
- **5.3 Key responsive rules:** no horizontal overflow at 393/768/1280px (enforced by e2e); fluid widths (`min(<px>, 100%)`, `minmax(0, …)`, `flex-wrap`); grids start at one column; wide tables stack into cards on phones, or tag a deliberate scroll wrapper `data-overflow-ok`; learner page shells add `padding-top: var(--hamburger-safe)` below md.
- **5.4 Structure:** CSS Grid for page-level layout, Flexbox for component alignment, Tailwind spacing scale (`p-4`, `gap-4`) or `--space-*` in plain CSS.
- **5.5 Learner page CSS:** each page has a root class (`.lesson-study`, `.vocab-select`, …) with its styles in a `.css` file next to the component that renders it, imported by that component. Page styles stay out of `app/globals.css` so each route ships only its own CSS. Flask originals for reference: `docs/flask-reference-css/`.

## 6. Code Organization & Functions

```text
app/learner/<route>/page.tsx      thin page → renders a client component
app/manage/<entity>/page.tsx      thin page → renders a client component
components/page/learner/<area>/   learner UI + its scoped .css
components/page/<entity>/         manage UI (book, passage, vocab, question, user, student_progress, grammar_*, support, bulk_import)
components/layout/                LearnerSidebar, LearnerSettingsModal, LearnerSessionContext, QuitSessionDialog, ManageShell, Sidebar, TopBar
components/shared/manager_ui/     Badge, Modal, Pagination, SearchBox, SkeletonRow, Toast (+ ToastProvider)
components/shared/customer_ui/    Button, GcsImage, Loading, MultiSelect
components/{auth,i18n,han}/       AuthProvider, I18nProvider/LanguageSwitcher, HanziSettings*
hooks/<domain>/                   one hook per page/feature holds state + fetching; components stay presentational
lib/api/client.ts                 apiFetch (enveloped {success,data}) · legacyApiFetch (raw JSON, throws UnauthenticatedError)
lib/api/{learner,manage}/         endpoint wrappers per domain
lib/api/schemas/                  zod schemas for API responses
lib/api/readCache.ts              5-min TTL cache for re-mounted reads (invalidate on writes)
lib/types/                        shared TypeScript types
lib/i18n/{en,vi}.json + index.ts  translations; default language is vi
lib/auth/permissions.ts           hasPermission / canAccessManage / manageHome; PAGE_PERMISSIONS maps each manage page to its permission (add new pages here)
lib/auth/credentials.ts           sign-in / sign-up field checks (mirror Flask entity/user/service.py)
lib/auth/openFresh.ts             full page load that drops all client state — use after logout
lib/lessons/exam.ts               examHref(): link to a whole-lesson exam, run inside the lesson page (LessonFlow)
lib/lessons/freeLessons.ts        free lessons for visitors (lessons 1-2 of each HSK level) + guestAccess(path); new public learner pages go here
lib/lessons/guestProgress.ts      a visitor's lesson steps, kept in localStorage
lib/sfx.ts                        playSfx(name) — learner interface sounds in public/sfx; honours the settings-modal toggle
lib/clock.ts                      now() — use instead of Date.now() in render
```

- **6.1 Import boundary (lint-enforced):** manage code cannot import learner modules and vice versa (`eslint.config.mjs` `LEARNER_ONLY` / `MANAGER_ONLY`, guarded by `tests/config/importBoundaries.test.ts`). A new hooks/api domain folder must be added to the right list.
- **6.2 Reuse UI:** pick from `components/shared/manager_ui/` (manage) or `components/shared/customer_ui/` (learner) before building a native element. Loading in tables → `SkeletonRow`; notifications → `useToast` from `Toast`; every list needs a clear empty state.
- **6.3 Data:** call Flask through `lib/api/*` wrappers only. Use `apiFetch` for enveloped endpoints, `legacyApiFetch` for older raw-JSON ones (keep their response shape — Jinja pages still read it). Validate new responses with a zod schema in `lib/api/schemas/`.
- **6.4 i18n:** every learner-visible string goes through `useT()` with keys added to **both** `en.json` and `vi.json`. Server-built content follows the account's `ui_language` (`/api/user/ui-language`).
- **6.5 Images:** GCS assets go through `GcsImage` / `lib/gcs.ts`; local copies live under `public/gcs/`.

## 7. Testing

- Unit/component tests live in `tests/` mirroring source (`tests/components/<area>`, `tests/hooks/<domain>`, `tests/lib/<area>`, `tests/css` for CSS invariants). Run `npm test` (or `npx vitest run <path>`).
- Learner layout changes: run `npm run test:e2e` (see `e2e/README.md`); add new routes to `e2e/helpers/routes.ts`.
- Before committing: `npx tsc --noEmit`, `npx eslint <changed files>`, and the relevant Vitest files pass.

## 8. Known Gotchas

- Lint: `react-hooks/set-state-in-effect` on fetch-in-effect is tolerated; `react-hooks/purity` (use `now()` from `lib/clock.ts`) and `react-hooks/refs` (never read `ref.current` in render) must pass.
- StrictMode double-runs effects in dev: read sessionStorage hand-off data without removing it, and remove it only after the fetch succeeds.
- Google sign-in needs no frontend env var: `GoogleSignIn` reads the client id from `GET /api/auth/config` and hides itself when it is unset.
- The free-lesson rule lives in two places that must match: `lib/lessons/freeLessons.ts` and Flask `routes/auth/lesson_access.py`. Use `useIsGuest()` for signed-out behaviour.
- Trainer answers marked `is_old_data` must not count for learners: Flask queries on `vocab_trainer_record` / `lesson_records` filter through `live_records()` (`entity/record/entity.py`). Admins mark an HSK level at the bottom of `/manage/student_progress`.
- Never use `/api/vocab/review` as a count query — use `/review/count`.
- In the Bash tool on Windows, redirect to `/dev/null`, never `>NUL` (it creates a file that breaks Turbopack).
- Run the dev server with the `next-dev` preview config (`.claude/launch.json`, port 3000); Flask must be on :5000 for data.

## 9. Keeping This File Current

When a task adds or changes a token file, a shared component, a provider in a layout, a route group, a lint boundary, or a convention listed above, update the matching section of this file in the same commit.
