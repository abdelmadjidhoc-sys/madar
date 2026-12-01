# Progress

## 2026-09-22 — Initial build

Built the bilingual (Arabic/English) one-page site from scratch: plain HTML/CSS/vanilla JS,
no build step, no framework. `index.html` + `css/styles.css` + `js/content.js` (all copy,
per language) + `js/main.js` (language/RTL toggle, mobile nav, scroll reveal).

**Sections:** sticky header w/ language toggle, Hero, About, Activities (4 cards), Podcast,
Contact (social links + embedded Google Form), Footer.

**Brand system applied:** the six pinned colors as CSS custom properties (`--color-teal`,
`--color-maroon`, `--color-amber`, `--color-sand`, `--color-cream`, `--color-ink`), IBM Plex
Sans Arabic (Arabic) paired with IBM Plex Sans (Latin) from Google Fonts, loaded via `<link>`.
`--font-display` is a single variable so swapping in Baloo Bhaijaan 2 / Space Grotesk later
(if approved) is a one-line change.

**RTL/i18n approach:** CSS logical properties throughout (`margin-inline`, `text-align:
start/end`, `inset-inline-*`) so the layout mirrors automatically from `<html dir>` — no
duplicated `[dir="rtl"]` ruleset. Arabic is the default language (confirmed copy, primary
market); English is a first-pass draft translation, flagged inline in `content.js`.

**Visual direction:** "orbit" motif (thin arcing rings + nodes) as the page's signature
motion element, referencing Madar's name (مدار = orbit/circuit). Petrol Teal carries the
dominant field (header, hero, podcast, footer); Cream/Sand alternate for content sections;
Amber is reserved for CTAs and one accent line; Maroon is a single deliberate highlight (the
Volunteering activity icon), not spread across the page.

**Ran the design-quality detector** (`impeccable detect`) and fixed: low-contrast amber text
on teal (added a lightened `--color-amber-on-teal` tint, ~4.6:1), the "icon tile stacked
above heading" template on activity cards (later removed the tiles entirely per feedback —
see below), a side-border accent on the About disclaimer (replaced with italic type instead),
zero-inset padding on the Google Form embed (now framed in a visible sand mat), and a
`max-height` transition on the mobile nav (replaced with `grid-template-rows`, which doesn't
trigger layout thrash). Cream backgrounds and the About-section grid inset were reviewed and
kept — cream is an explicitly pinned brand color, and the padding flag was a false positive
(verified visually; the nested `.container` already insets the content).

## 2026-09-22 — Real assets and live feedback round

- **Connected the project to git**, remote `github.com/abdelmadjidhoc-sys/madar.git` (was
  empty; not yet pushed — pending your go-ahead).
- **Wired in the real logo** (`assets/images/logo-on-dark.svg` / `logo-on-light.svg`, from the
  two Artboard files you added) in the header, hero, and footer, replacing the placeholder
  orbit mark. Cropped a favicon (`assets/images/favicon.svg`) directly from the logo's icon
  mark (the radiating-arc glyph) rather than shrinking the full wordmark.
- **Used the two wallpapers you added** (`hero-bg.png`, `pattern-light.png`): the teal one is
  now the real hero background (replacing the CSS-only placeholder); the light one is a faint
  texture behind the Contact section. Both mirror between languages so the dense dot-pattern
  side always sits opposite the reading text, never under it.
- **Extracted real social links** from linktr.ee/madar.qa: Instagram, TikTok, YouTube, and
  Threads now point to Madar's actual profiles (`js/content.js` → `MADAR_LINKS`); the
  Instagram/TikTok/YouTube/Threads icons and the Google Form embed were also confirmed live
  (the Form's real ID was resolved from the `forms.gle` short link).
- **Added the real featured podcast episode** you sent ("من لاعب كرة إلى أفضل مخترع - محمد
  القصابي"): the thumbnail is a genuine YouTube frame (`maxresdefault.jpg`, true 16:9 — the
  smaller `hqdefault.jpg` had baked-in black letterboxing, which is why it looked cropped at
  first), and the play button swaps in a real embedded YouTube iframe on click (lite-embed
  pattern, so the section stays fast until someone actually presses play). Fixed a bug where
  the swapped-in iframe lost its sizing and rendered small.
- **Added `bootstrap-icons` as a dev-time icon source** (`npm i bootstrap-icons`) and replaced
  every hand-drawn icon (4 activity icons, social icons, play button, CTA arrow) with the
  real Bootstrap Icons SVGs, inlined directly into `index.html` — no runtime dependency,
  `node_modules` is gitignored and not shipped.
- **Removed the background tile from the 4 activity icons** per feedback — icons now sit
  directly inline next to their heading in brand color (teal, maroon for Volunteering), no
  container box.
- **Fixed the hero text alignment**: it was drifting out of alignment with the header logo
  and the About heading below it, because the hero's own width cap (46rem) was being
  re-centered by the shared `.container` class's auto-margins instead of sitting flush. The
  cap now lives on the individual text elements instead, so the whole column reads as one
  aligned edge top to bottom.
- **Fixed the language-toggle button's font**: it always shows the *other* language's name
  (e.g. "English" while the page itself is Arabic), so it needs its own script's font
  regardless of the page's overall language — it was inheriting the wrong one.
- Confirmed `--font-body-en` (IBM Plex Sans) is already the live English font site-wide, per
  your note.

### Still open / for you to confirm
- English copy throughout is still a draft translation pending your sign-off (marked in
  `js/content.js`).
- Whether the shared Google Form should handle all contact, or a dedicated one is needed
  later.
- Headline font: IBM Plex Sans Arabic only (current) vs. adding Baloo Bhaijaan 2 / Space
  Grotesk.
- Domain name — not registered yet, so `og:url` isn't set.
- Repo is connected to GitHub and has since been pushed (see the 2026-09-27 entries below).

## 2026-09-27 — Local dev server, Activities restructure, Founders section

- **Got the site running locally**: Node.js wasn't installed on this machine, so installed
  it (via winget) and ran the existing `npm run dev` script (`scripts/dev-server.js`), which
  serves the static site plus the `/api/contact` and `/api/admin/*` routes at
  `http://localhost:3000`.
- **Activities section**: background changed from sand to a teal/petrol gradient (matching
  Hero/Podcast/Footer), with cards flipped to cream so they still read as distinct boxes.
  Established a page-wide rhythm of alternating teal and cream section backgrounds — see the
  new bullet under Capabilities and Constraints in `PRODUCT.md`.
  - Added two new activity cards under a "Media" idea: **التغطيات** (Coverage) and
    **البودكاست** (Podcast), each with a 3-sentence description — splitting what was
    initially a single combined "الإعلام" card, per feedback.
  - Reworded the Activities heading from "أربعة مسارات..." (four tracks) to "مسارات
    متعددة..." (multiple tracks) since the card count is no longer four and may change again.
  - Grid moved from a hardcoded 4-column desktop layout to a fixed 3-column layout (2 even
    rows of 3) to fit the new 6-card count.
  - Fixed a contrast bug: card headings (`h3`) had no explicit text color, so they inherited
    the section's light `--color-ink-on-teal` and were nearly invisible against the cream
    card background — now explicitly `--color-ink`.
- **New Founders (المؤسسين) section**, added between Activities and Podcast:
  - Started with 4 placeholder cards (generic avatar icon, `TODO` name/bio) since no real
    founder info was in the project yet.
  - You supplied 8 real photos (4 raw + 4 teal-branded versions) in a top-level `images/`
    folder, plus name/title reference cards. Matched each branded photo to a name by face,
    resized/recompressed them (multi-MB PNGs → ~30KB JPEGs) into
    `assets/images/founders/`, and wired in the real names and official titles:
    السيد/ سعود عبدالعزيز الهيدوس (الرئيس التنفيذي)، الأستاذ/ صالح محمد العبيدلي (رئيس
    الفعاليات والبرامج)، الأستاذة/ خلود فضل البوعينين (رئيس التطوير والابتكار)، السيد/ ظاهر
    ناصر الناصر (رئيس فريق مدار الإعلامي).
  - Restyled the cards from small circular avatars to full-bleed portrait photo cards (name
    in white, title in amber, positioned at the bottom-start) after you shared a reference
    design; dropped an initial dark gradient scrim behind the text per your feedback, using
    a text-shadow instead so the photo isn't darkened.
  - **Caught and fixed a photo-mapping bug**: when you replaced the images with
    re-numbered versions, the card scripting re-used the old filename-number → founder
    mapping instead of re-matching by face, silently swapping three of the four photos.
    Re-verified each photo against your reference screenshots and corrected the mapping.
  - Added each founder's real achievements (transcribed from your reference cards) as a
    bulleted list in `js/content.js`, and a hover/focus interaction: the photo fades to the
    card's dark teal fill, the name/title stay pinned at the bottom, and the achievement
    bullets fade in above them — keyboard-reachable too (`tabindex` + `:focus-within`, not
    just `:hover`).
- Moved the "ننقل الأخبار التي تهم الشباب..." sentence out of the About heading (where it
  had first been added) and into the About body paragraph, per feedback — the heading is
  back to its original short form in both languages.
- **Added a tap-to-toggle for the Founders hover reveal on touch devices**: hover/`:focus-within`
  don't fire reliably on mobile taps, so `initFounderCards()` in `js/main.js` now toggles an
  `.is-active` class on click (closing any other open card, and closing on an outside tap),
  reusing the same CSS as the hover/focus state.
- **Hero section**: swapped which side gets the dot-pattern wallpaper vs. the orbit-ring
  animation — the dots now sit on the same side as the reading text (both languages), and the
  orbit rings take the empty side (previously the reverse). Also replaced the headline
  "فرصتك تبدأ من هنا" with "المرجع الأول للشباب في دولة قطر" (pulled directly from Madar's
  Linktree bio), and added a second CTA button ("أرسل طلبك", outline style, → `contact.html`)
  next to the existing "استكشف الأنشطة" button — needed a light-on-teal `.btn--outline`
  override (`.hero-actions`/`.podcast` scoped) since the default teal-on-teal outline is
  invisible on a teal section; applied the same fix to the Podcast section's existing button.
- **New Partnerships (الشراكات) section** (between Founders and Stats): a row of placeholder
  circular logo slots (generic building icon, no real partner logos supplied) — explicitly
  not to be confused with the Stats section's "media outlets" count below.
- **New Stats ("مدار بالأرقام") section** (between Partnerships and Podcast): three counters
  that animate from 0 on scroll-into-view (`initStatsCounters()`, `IntersectionObserver` +
  `requestAnimationFrame`, respects `prefers-reduced-motion`). You gave the real numbers: 12
  media coverages, 37K+ views on coverage, 20+ media outlets partnered with.
- **New News (أخبار مدار) section** (between Podcast and Contact): declined to fill it with
  images "from the net" as first asked, since fabricating/downloading arbitrary internet
  images for a live public site risks copyright and misrepresentation — built it with
  placeholder cards instead. You then supplied real screenshots of 3 actual Madar posts (one
  full image, one image containing two side-by-side posts that got split in two); cropped/
  compressed all three into `assets/images/news/` and wired in the real titles: the Al Wakrah
  beach cleanup campaign, the "في أي زمن نعيش؟!" dialogue session, and the second "Bil-Arabi"
  forum at Qatar Foundation.
- **New `links.html` page ("روابطنا")**: mirrors the layout of the external
  linktr.ee/madar.qa page — profile avatar, name, bio, social icon row, a featured link card
  (real destination: `contact.html`, not an external URL), and a stacked list of link buttons
  (channel, Instagram, TikTok, YouTube, Threads, Email). No site header/nav, just a small
  link back to the main site, matching how the real Linktree page stands alone.
- **Footer**: added the "الملكية الفكرية" (Intellectual Property) notice you provided, between
  the existing disclaimer and copyright lines.
- **Enforced the cream/teal section-alternation rule strictly**, per your request — this
  required flipping Partnerships and the on-page Contact section (not `contact.html`, which
  stays cream) from cream to teal. For Contact that meant: lightening the copy text color,
  fading the `pattern-light.png` overlay down (0.6 → 0.12 opacity, it's a light-toned image),
  and fixing the social icons (the default `.social-list a` teal-circle style is invisible on
  a teal section — same bug class as the outline-button one above; switched to a translucent
  cream circle, matching the existing `.social-list--footer` treatment). Documented the full
  rule and section order in `PRODUCT.md`.
- **New Story (قصة بداية مدار) section**, added between About and Activities: a placeholder
  heading + `TODO` body paragraph (no real founding story supplied yet). Kept it cream to
  match About right above it — the second (and last) accepted repeat in the alternation rule
  alongside Contact→Footer, since the two sections read as one continuous narrative before
  Activities resumes the rhythm.
- **`/links` clean URL**: added a rewrite in `vercel.json` (and the matching route in
  `scripts/dev-server.js`) so `links.html` is also reachable at `/links`, same pattern as
  `/adminmadar`. Required restarting the local dev server (Node doesn't hot-reload).
- **Activities cards overhaul**, per your exact content: reordered and rewrote all 6 cards —
  **برامج إعلامية** (new, replaces the dropped **تطوع**/Volunteering card), **تعليم** and
  **فعاليات** (expanded descriptions), **البودكاست** and **التغطيات** (left unchanged, as
  instructed), **فرص** (expanded description). Removed the `nth-child(3)` maroon icon
  override in `css/styles.css`, since it was tied specifically to the now-removed Volunteering
  card's "single highlight" role and would have mis-applied to whatever card ended up 3rd
  after the reorder. Flagged to you that Volunteering is now fully absent from Activities, in
  case that was meant to stay.
- **Hero**: added a second CTA button ("أرسل طلبك", outline style → `contact.html`) next to
  the existing "استكشف الأنشطة" — reused the same light-on-teal `.btn--outline` fix from the
  section-alternation work above.
- You reiterated the cream/teal alternation as a standing rule for every future add/remove of
  a section, not a one-time fix — reworded the `PRODUCT.md` rule to say so explicitly and to
  require re-deriving the whole sequence (not just the one changed spot) each time.

## 2026-10-01 — Join-the-team page

- **New `join.html` page ("انضم إلى فريق منصة مدار")**, also at the clean URL `/join`
  (`vercel.json` + `scripts/dev-server.js`). Same shell and form styling as `contact.html`,
  bilingual via `joinPage.*` / `joinForm.*` in `js/content.js` (English is a DRAFT).
  "Other" (how you heard about Madar) reveals a text field; "Yes" on previous experience
  reveals the optional experience-details field.
- **CV upload**: read in the browser as base64 and stored as `BYTEA` in the new
  `join_applications` table (`npm run setup-db` creates it). Capped at 3 MB, PDF/Word only,
  so the JSON body stays under Vercel's 4.5 MB function limit — no extra blob storage needed.
- **`POST /api/join`** (`api/join.js`) validates and saves applications.
- **Admin panel** (`/adminmadar`) now has two tabs — Session requests / Join applications —
  backed by `GET /api/admin/applications` (list, `?id=` detail, `?id=&cv=1` CV download).

## 2026-10-01 — Converted to Next.js

The site is now a **Next.js 16 (App Router) app in plain JavaScript** instead of static
HTML files. Design and content are unchanged: the same stylesheet and copy file were moved
over as-is.

- **Layout:** `app/(site)/` holds the public pages (`/`, `/contact`, `/join`, `/links`)
  under one root layout that loads `app/styles.css`. `app/(admin)/adminmadar` has its own
  root layout with `app/admin.css`, so the two stylesheets never mix.
- **Components:** each page is built from React components in `components/` (home
  sections in `components/home/`, shared `SiteHeader`/`SiteFooter`/`FormPage`, the two
  forms, `LinksPage`, `admin/AdminApp`). The Bootstrap icons are in `components/icons.js`.
- **Language:** `components/LanguageProvider.js` replaces the old `data-i18n` DOM walk.
  Components call `t("path.to.key")`, and copy still lives in `lib/content.js`. Arabic is
  rendered on the server and a saved English preference is applied on load.
  `DocumentTitle` keeps the browser tab title in the active language.
- **API:** `api/*.js` are now Next route handlers in `app/api/**/route.js`. URLs, payloads
  and validation are the same. The Postgres pool is in `lib/db.js`.
- **Assets** moved to `public/assets/` (URLs unchanged: `/assets/...`).
- **Removed:** the `.html` pages, `js/main.js`, `js/admin.js`, `scripts/dev-server.js`
  (`npm run dev` is now `next dev`), and `vercel.json` (Vercel detects Next.js itself).
  Old links such as `/contact.html` permanently redirect to the clean URLs
  (`next.config.mjs`).
- `next dev` auto-generates `AGENTS.md`/`CLAUDE.md` (notes for AI coding tools about
  Next 16). Next re-creates them, so they can be left in place.

## 2026-10-01 — Admin login

- `/adminmadar` now requires a login. The old "Who's this?" name picker is gone.
  Logged-out visitors are redirected to `/adminmadar/login`, and the admin APIs return 401.
- Single admin account, set by environment variables: `ADMIN_USERNAME`, `ADMIN_PASSWORD`,
  `ADMIN_SESSION_SECRET` (see `.env.example`). If any of the three is missing, nobody
  can log in.
- A session is an httpOnly cookie that stays valid for 7 days, signed with HMAC
  (`lib/auth.js`). No extra packages or database table are needed. `proxy.js` guards the
  pages and APIs, and each admin API handler and the dashboard page also check the
  session themselves.
- **For production:** add the same three variables in Vercel → Settings → Environment
  Variables before deploying, or the admin panel will be locked for everyone.

## 2026-10-10 — Four-page structure (from the "Madar-Website-Content" Google Doc)

- The site is now 4 pages, linked from the header nav: **Home** (`/`), **About** (`/about`),
  **News** (`/news`), **Contact** (`/contact`). The current page is highlighted in the nav.
- **Home** keeps the hero, a short About summary, Activities (short descriptions), Founders,
  Stats, Podcast, the latest news item, and Contact. Each summary links on to the full page.
  The Story and Partnerships sections moved to About.
- **About** (`components/about/AboutPage.js`): definition + target audience, vision, mission,
  the meaning of the name, principles, goals, value added, the 9 platform activities,
  expected impact, founders, partnerships (still placeholder logo slots), and the full
  founding story (replaces the old TODO placeholder).
- **News** (`components/news/NewsPage.js`): all news cards + the podcast.
- **Contact** is the session booking form, now indexable (it is a main page) and without the
  "back to site" link. The footer IP notice now shows on every page.
- All new copy is in `lib/content.js` (`aboutPage`, `newsPage`, `story.paragraphs`). Arabic
  is taken word for word from the doc; English is a DRAFT translation pending sign-off.
- Kept the real stat values (12 / 37K+ / 20+). The doc lists them as 0, but that is just what
  the counters show before they animate.

## 2026-10-10 — Content edits round

- **Podcast:** new episode "خارج حدود التخصص - المياسة الأنصاري" (`TByD_reVME8`) is now the
  featured one. Episodes are a list (`MADAR_PODCAST.episodes` + `podcast.episodes` titles,
  newest first). Older episodes show under "حلقات أخرى" and play in the same player.
- **News covers are 4:5** (Instagram post format). Drop new covers into
  `public/assets/images/news/` and list them in `components/NewsGrid.js`.
- **Founders:** Saud and Zaher's bullet lists replaced with the client's updated lists.
  Titles were already correct and are unchanged.
- **Stats:** views are now 200K+, labelled "عدد المشاهدات". The partners label no longer says
  "الإعلامية", because not every partner is a media outlet.
- **About:** new "الهوية الخاصة بالمنصة" section (tagline, IP elements, copyright items).
- Definition, goals, value added, and activities text sent again by the client was already
  on the site and was left unchanged.
- **News from Instagram:** added 3 posts as news items (newest first). Covers are saved in
  `public/assets/images/news/` and each card links to its post: Al Sadd Youth Center
  partnership (`DeSHRq1u-UV`, a reel, so its cover is 9:16 and gets cropped to 4:5), Al-Khor
  Youth Committee agreement (`DeSEfggO1YL`), and the National Career Guidance Program
  (`DdzLHliO-Yo`). Titles come from the cover text; excerpts are shortened from the captions.
- **Older news fixed:** the beach cleanup, dialogue session, and Bil-Arabi covers were
  replaced with the real covers from the Instagram reels (`DdiyRoOSCi_`, `DdpKCM8OY-6`,
  `Ddk5vyNsMya`). Their summaries now come from the post captions, and each card links to its post.
- **Home "أحدث الأخبار"** now shows 4 items: the newest is large on the start side (right in
  Arabic) and the next 3 are compact cards stacked beside it (`<NewsGrid limit={4} featured />`).
  They stack in one column on phones.

## 2026-12-01 — UI/UX review of the whole site and the team backend

Page-by-page pass at phone and desktop width. Look and content are unchanged; the fixes are
about how the pages work.

**Public site**
- **Phones:** the hero no longer repeats the logo that is already in the header, so the headline
  and all three buttons fit on the first screen; the buttons are one full-width stack. The Qatar
  National Vision mark is capped at 260px. Arabic text is no longer justified on phones or inside
  cards and hints (short lines were being stretched apart); long paragraphs on wide screens still are.
- **Header:** the team login is now a quiet outline instead of the amber button, so amber stays
  for visitor actions. The menu button turns into a close mark, and the closed menu's links can
  no longer be reached with the keyboard.
- **Forms (/contact, /join, /coverage-form):** after sending, the form is replaced by a
  confirmation panel (`components/FormSuccess.js`) instead of one line under the button. Missed
  fields are highlighted on all three forms, optional fields are marked on /contact, the button
  shows "sending", errors are a visible block. Field text is 16px (iOS zooms the page on anything
  smaller), choices are full tap targets, and the form uses the full width on phones.
- **/about:** sticky section links under the header (`components/PageSubnav.js`); the page is
  about 16,000px tall on a phone.
- **Page not found:** a Madar page replaces the framework's black English one
  (`app/(site)/not-found.js`, caught by `app/(site)/[...missing]/page.js`), plus
  `app/(site)/error.js` for a page that fails to load.
- Sections fade in as soon as they enter the screen and stay visible without JavaScript; less
  empty space above the grids on /news and /articles; article dates use Latin digits like the
  rest of the site; founders' achievements are larger; the home contact panel lines up.
- New shared copy is in `common.*` in `lib/content.js` (English is a DRAFT).

**Team backend (/adminmadar)**
- Phones: the navigation is one scrolling row, fields are 16px, the requests table stacks, and
  buttons are full width where they are the main action.
- A visible keyboard focus ring on every control, hover states on tabs and buttons, no empty gap
  where an error message would be, request rows open with Enter, and the dashboard counts turn
  maroon when something is waiting.
- A "not found" page inside the backend for a deleted coverage or request.
- The logged-in pages were changed from the code only: they were not opened in a browser,
  because that needs a team login.

**Follow-up, same day**
- **Partnerships on /about is hidden** until real partner logos arrive (`SHOW_PARTNERSHIPS` in
  `components/about/AboutPage.js`). Founders and Story are now two cream sections in a row,
  the one same-colour repeat on that page.
- **Removed three leftover files** from the old "private link per coverage" design
  (`lib/coverageBriefs.js`, `app/api/admin/coverages/[id]/logo/`, `app/(site)/coverage-form/[token]/`).
  Their table was already dropped by `setup-db.js`, and the token page made
  `/coverage-form/<anything>` fail with a 500 error; it now shows the "page not found" screen.
