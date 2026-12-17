# Tideline Learning Studio: standing rules

This repo is the brand kit for Tideline Learning Studio, a small learning design team that makes learning tools for teachers, instructional designers and corporate trainers. The living style guide is `index.html`. These rules apply to this repo **and to every future Tideline project**. Copy this file into new projects, or point to it from their own CLAUDE.md.

## 1. Use the tokens. Always.

- Every page links `tokens.css` (and `components.css` for ready-made parts). Load the fonts with the snippet at the top of `tokens.css`.
- Never write a raw color, font size, spacing value, radius or shadow in project CSS. Use the `--tl-*` variables. Prefer role tokens (`--tl-text`, `--tl-action`, `--tl-border`) over named colors (`--tl-color-teal`).
- The only place hex values live is `tokens.css`. Inline SVG artwork (logo, illustrations) is the one exception.
- If something you need isn't in the tokens, add a token to `tokens.css`, show it in `index.html`, and then use it. Don't invent one-off values.
- Use the existing `tl-` components before building new ones. New components go in `components.css` with a live example and a Copy code button in `index.html`.

## 2. Every page must pass WCAG 2.2 AA

- Text contrast: at least **4.5:1**. Large text (24px+, or 18.66px+ bold) at least **3:1**.
- Borders and icons that identify a control or state: at least **3:1** against what's next to them. Use `--tl-border-control` for input edges, not `--tl-border`.
- **Gold rules:** gold (`#FBBF24`) is never used for text on light backgrounds and never has white text on it. Gold always takes ink text (`--tl-text-on-gold`). Gold on teal is for shapes only (3.28:1), never text.
- Never show meaning with color alone. Quiz states say “Correct” or “Not quite”. Errors start with “Error:”. Callouts have a title word.
- Real, semantic HTML: `<button>` for actions, `<a>` for navigation, radio inputs for answer choices, `<label>` for every field, `aria-current="page"` in navs.
- Keyboard: everything reachable with Tab, with a visible focus ring (the components already have one, so don't remove outlines).
- Tap targets at least 44px tall (`.tl-btn` is 48px, `.tl-btn--sm` is 36px with spacing around it).
- No sideways scrolling at 390px wide. Respect `prefers-reduced-motion` (the motion tokens already do).
- Images need meaningful `alt` text, or `alt=""` if purely decorative.

## 3. Check before you finish

Run the brand check and fix every failure before saying work is done:

```bash
node scripts/check.cjs                     # this repo: index.html + directions/
node scripts/check.cjs path/to/page.html   # any page
node scripts/check.cjs --shots shots/      # also save desktop and phone screenshots
```

It tests every visible text element for AA contrast, form control borders for 3:1, sideways scrolling on a 390px phone, undefined `--tl-*` tokens, and raw hex colors in stylesheets. Needs Playwright (`npm install` here, then `npx playwright install chromium` if no browser is available). Then look at the phone screenshots yourself: the script can't judge layout quality.

## 4. Look and feel: calm and editorial

- Fraunces for headings and quiz questions, Inter for everything else. Sentence case everywhere.
- Warm paper background, white cards with hairline borders, nearly square corners (`--tl-radius-sm`).
- Flat by default. **No drop shadows on cards or buttons.** Shadows (`--tl-shadow-md`/`-lg`) are only for menus, popovers and dialogs.
- **No gradients, no purple or blue tech styling, no emoji as icons.** Use simple inline SVG line icons in `currentColor` if an icon is truly needed.
- Gold is an accent: thin rules, the card top bar, the current nav item, highlights. Teal does the work: actions, links, selection.

## 5. Voice and tone

Follow the Voice and tone section of `index.html`. In short: clear before clever, warm not chummy, respect what people know, praise the thinking. Use “you” and “we”, contractions, digits for numbers, and buttons that start with a verb. Wrong answers get “Not quite” plus a reason, never “Wrong!”. Avoid “simply”, “just”, “easy”, “utilize”, “leverage”, and exclamation marks.

## 6. Illustration

Use the prompt in the Illustration style section of `index.html` for every generated image. Keep the palette and the “Avoid” line exactly as written. Flat, quiet, one clear subject, lots of empty space, a wave or shoreline somewhere, no text in images.

## 7. Files in this repo

| File | What it is |
| --- | --- |
| `tokens.css` | All design tokens. The source of truth. |
| `components.css` | Buttons, cards, quiz choices, callouts, form fields, nav bar. Tokens only. |
| `index.html`, `guide.css`, `guide.js` | The living style guide and its page-only styles and script. |
| `assets/` | Logo lockup, mark and wordmark, standard and reversed, as outlined SVG. |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | Browser and home-screen icons. |
| `scripts/check.cjs` | The accessibility and token check. |
| `directions/` | Archive of the three early visual directions. Reference only. Don't use in new work or edit to match. |

## 8. Git

Save finished work to `main` unless told otherwise.

---

## This project: The journey of a water droplet

A grade 6 scrollytelling lesson on the water cycle. Copied from the brand kit: `CLAUDE.md`, `tokens.css`, `components.css`, `scripts/check.cjs`, plus the logo lockup and favicons.

| File | What it is |
| --- | --- |
| `index.html` | The lesson: hero, 7 story stages with the inline SVG scene, the 3-question quiz and the score summary. |
| `fonts.css`, `fonts/` | Fraunces and Inter, hosted with the page (Latin subset, variable weight, SIL OFL licenses included). |
| `lesson.css` | Page layout (sticky scene, steps, stage buttons, quiz and summary). Tokens only. |
| `scene.css` | Fills, strokes and motion for the SVG scene. Colors come from tokens; SVG coordinates are illustration geometry. |
| `lesson.js` | Stage tracking, camera framing, droplet travel and river reveal, reduced-motion fades, quiz logic. No libraries. |
| `site.css` | Parts shared by every page: base text size, skip link, footer, plain text pages. Tokens only. |
| `teacher.html`, `teacher.css` | Printable teacher page: standard, key terms, all 7 scenes, quiz answers with reasons. Print styles included. |
| `credits.html`, `accessibility.html` | Font credits and the accessibility statement, linked from every footer. |
| `share.png` | Link preview image (1200×630) for Classroom, Teams and Slack. Generated. |
| `scripts/build-assets.cjs` | Rebuilds the teacher page scenes and answers (between the `generated:` markers) and `share.png` from `index.html`. |
| `TEST-PLAN.md` | What has been tested and what hasn't. Update it with each round of testing. |

Project rules on top of the brand rules:

- **Fonts are self-hosted** through `fonts.css` instead of the Google Fonts snippet in `tokens.css`, so the lesson makes no outside requests (school networks, offline use).
- Body text is at least 18px (`--tl-text-reading`). Story text is 20px on desktop.
- Each stage card: 60 words or fewer including any callout, grade 5-6 reading level, exactly one bold key term (`<strong class="key">`).
- A stage starts when its card's top is two thirds of the way down the screen (a third of the way up), or as soon as the whole card is on screen.
- Desktop cards sit half a screen apart (`--tl-story-gap`). On phones each card slides up and rests at the bottom of the screen; steps are 160% of a screen tall so the scene above gets a clear stretch.
- Scene changes go through `data-stage` on the SVG plus the `STAGES` and `ROUTES` tables in `lesson.js`. `STAGES[].cam` is the area that must be in view; `viewFor()` fits it to the visible frame and keeps the sun, cloud, snowy peak, well top and droplet either fully in or fully out of frame. Keep `STAGES[].cloud` in step with the cloud positions in `scene.css`, and `STAGES[].desc` in step with the art.
- The river is masked and drawn only as far as the droplet has travelled it (stage 5 on).
- Under `prefers-reduced-motion`, nothing moves: scenes swap with a fade (`--tl-duration-fade`).
- `--tl-text-reading`, `--tl-duration-fade`, `--tl-duration-scene` and `--tl-story-gap` started here and are now in the brand kit. `tokens.css` is an exact copy of the brand kit's: change tokens there first, then copy.
- After changing the scene, stage text or quiz, run `node scripts/build-assets.cjs` so the teacher page and `share.png` match. Don't edit between the `generated:` markers by hand.
- Every page has `<meta name="robots" content="noindex">`. Don't add a `robots.txt` Disallow: it would stop search engines seeing the noindex and can block link-preview bots.
- The share tags use `https://jettonmeador.github.io/water-journey/`. Change `og:url` and `og:image` on every page if the address changes.
- Don't link the teacher page from the lesson: it has the quiz answers.
- Update the "Last updated" date in every footer (and the review date in `accessibility.html`) when you publish changes.

Check with `node scripts/check.cjs index.html teacher.html credits.html accessibility.html`. The check only sees the page as loaded, so also check the answered quiz and score summary by hand or script.
