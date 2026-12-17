# Test plan: The journey of a water droplet

What we tested before sharing the lesson with teachers, and what we haven't tested yet. Last updated December 17, 2026 (milestone 3).

All automated tests ran in Chromium (Playwright) on Linux. Nothing below was tested on a real phone, tablet or printer.

## Tested

### Brand and accessibility check

`node scripts/check.cjs index.html teacher.html credits.html accessibility.html`, at 1280px and 390px wide.

| Page | Result |
| --- | --- |
| `index.html` (lesson) | Pass: AA text contrast, 3:1 control borders, no sideways scroll at 390px, no undefined tokens, no raw hex in stylesheets |
| `teacher.html` | Pass |
| `credits.html` | Pass |
| `accessibility.html` | Pass |

The check only sees each page as it loads, so we also ran it with every quiz question answered (right and wrong) and the score summary showing. Pass.

### Scroll story, at 7 screen sizes

Sizes: desktop 1280×800, phone 390×844, wide 1920×1080, short laptop 1366×650, tall 1280×1400, small phone 360×640, tablet 1024×768.

| What | Result |
| --- | --- |
| Stage 1 opens on the whole world, with no dotted path | Pass |
| Each stage starts when its card is about a third of the way up the screen (measured 0.65 to 0.67 of the screen height), or when the whole card is on screen | Pass |
| The sun, cloud, snowy peak, well top and droplet are either fully in frame or fully out, for all 7 stages at all 7 sizes (49 checks) | Pass |
| Desktop cards sit half a screen apart | Pass (0.50) |
| Phone cards rest at the bottom and leave the scene clear | Pass, checked by eye in screenshots |
| River hidden until the droplet travels it, then drawn as far as the droplet has gone | Pass |
| Stage buttons jump to each stage; scrolling back up reverses the scene | Pass |
| No script errors at any size | Pass |

Every stage was screenshotted at desktop and phone size and looked at by eye.

### Keyboard

| What | Result |
| --- | --- |
| Skip link, stage buttons, quiz answers, Check buttons, review links and footer links reachable with Tab, with a visible focus ring | Pass |
| Answer choices are radio buttons and work with the arrow keys | Pass |
| "Review this stage" moves focus to the stage card; "Back to question N" returns to the question | Pass |

### Quiz and summary

| What | Result |
| --- | --- |
| Feedback says "Correct" or "Not quite" in words, plus a one-sentence reason | Pass |
| A wrong answer offers a link to the stage behind the question | Pass |
| Score summary counts first tries and lists review links for missed questions | Pass |
| Feedback is announced through a live region | Pass in code; not heard with a real screen reader (see below) |

### Reduced motion

With `prefers-reduced-motion: reduce`, nothing moves: the camera doesn't pan, the droplet doesn't travel, and scenes swap with a 400ms fade. Pass.

### Fonts and requests

The lesson loads Fraunces and Inter from `fonts/` and makes 0 requests to other sites. Pass.

### Teacher page and print preview

`teacher.html` printed to PDF from Chromium.

| Paper | Pages | Result |
| --- | --- | --- |
| US Letter, 0.4in margins | 5 | Pass: no headings stranded at a page bottom, no tip boxes, terms, scenes or answers split across pages |
| A4, 10mm margins | 5 | Pass |

The page order is: (1) intro and standard; (2) tip, note and key terms; (3) the 7 scenes in a 3-column grid; (4) answers to questions 1 and 2; (5) question 3 and the footer. The navigation, print button, caution note and footer links are hidden in print. The scene colors print. The page was also checked on screen at desktop and phone sizes.

### Share preview

`share.png` (1200×630) renders correctly, and the page has `og:` and `twitter:` tags with a title, description, image, image size and alt text. `<meta name="robots" content="noindex">` is on all 4 pages.

## Not tested yet

| What | Why it matters | How to test |
| --- | --- | --- |
| Screen readers (VoiceOver, NVDA, JAWS, TalkBack) | The scene descriptions, live quiz feedback and stage changes have only been checked in code | Go through the whole lesson with VoiceOver on an iPad and NVDA on Windows |
| Real phones and tablets | Scroll feel, the sticky scene and address-bar resizing differ on real devices | Try an iPhone (Safari), an Android phone (Chrome) and a Chromebook |
| Safari and Firefox | All tests ran in Chromium | Scroll the story and take the quiz in each |
| Windows high contrast (forced colors) and 200% zoom | The SVG scene and quiz states may lose meaning | Turn on contrast themes in Windows; zoom to 200% in a desktop browser |
| Link previews in Google Classroom, Teams and Slack | Each app reads share tags differently and caches them | Paste the live link into each app once the site is published |
| The live site address | The share tags assume `https://jettonmeador.github.io/water-journey/`. If the address is different, the preview image won't load | Open the live page and check that `share.png` loads from the `og:image` address |
| Real printers | Print preview isn't the same as paper. Some school printers drop background colors | Print the teacher page in color and in black and white |
| Reading level with real learners | Stage text was written for grade 5-6 but hasn't been read by students | Watch 2 or 3 grade 6 learners use it and note words they stumble on |
| Learners who use assistive technology | Nobody using switch access, voice control or a screen reader has tried it | Ask a school's accessibility lead to review it |
| Slow school networks and offline use | The page is small and self-contained, but load time hasn't been measured | Load it on a throttled connection; save it for offline use and open it |
