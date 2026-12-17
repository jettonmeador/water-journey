# The journey of a water droplet

A Tideline Learning Studio scrollytelling lesson for grade 6 science. Learners follow one water droplet through the water cycle: evaporation, condensation, precipitation, runoff, groundwater and collection. A sticky illustrated scene changes as text panels scroll past, and the lesson ends with a 3-question check for understanding with a score summary and links back to the stage behind any missed question.

Open `index.html` in a browser. No build step, no libraries and no outside requests: the fonts are hosted in `fonts/`.

## Check

```bash
npm install          # Playwright, for the brand check
npm run check        # all 4 pages
```

## Other pages

- `teacher.html`: printable teacher notes with the standard (NGSS MS-ESS2-4), key terms, all 7 scenes and the quiz answers. Not linked from the lesson; share it with teachers directly.
- `credits.html` and `accessibility.html`: font credits and the accessibility statement.

After changing the scene, stage text or quiz, rebuild the teacher page scenes and share image:

```bash
node scripts/build-assets.cjs
```

`TEST-PLAN.md` records what has been tested and what hasn't.

See `CLAUDE.md` for the brand rules and project notes.
