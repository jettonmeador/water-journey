#!/usr/bin/env node
/*
  Builds the parts of the site that are drawn from the lesson itself:
    1. teacher.html: the 7 scenes as still SVG pictures, and the quiz answers
       with every reason, between the <!-- generated:... --> markers.
    2. share.png: the 1200 x 630 link preview image (stage 7 and the title).

  Run it after changing the scene, the stage text or the quiz:
    node scripts/build-assets.cjs

  It opens index.html in Chromium (Playwright), asks the lesson to draw each
  stage (window.dropletScene in lesson.js), and copies the result.
*/
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const fileUrl = p => 'file://' + path.join(root, p);

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Draw stage n in an svg of w x h and return standalone markup with ids made unique.
async function stageSvg(page, n, w, h, prefix, cls) {
  return page.evaluate(({ n, w, h, prefix, cls }) => {
    const svg = document.getElementById('scene');
    svg.style.cssText = `flex:none;width:${w}px;height:${h}px`;
    window.dropletScene.show(n);
    const clone = svg.cloneNode(true);
    ['id', 'style', 'aria-labelledby', 'focusable'].forEach(a => clone.removeAttribute(a));
    clone.setAttribute('class', cls);
    clone.setAttribute('role', 'img');
    clone.setAttribute('aria-label', window.dropletScene.describe(n));
    let html = clone.outerHTML;
    html = html.replace(/\sid="([^"]+)"/g, ` id="${prefix}$1"`)
      .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
      .replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><');
    return html;
  }, { n, w, h, prefix, cls });
}

function replaceBetween(src, name, content) {
  const re = new RegExp(`(<!-- generated:${name} [^>]*-->)[\\s\\S]*?(<!-- /generated:${name} -->)`);
  if (!re.test(src)) throw new Error('Missing marker generated:' + name);
  return src.replace(re, `$1\n${content}\n$2`);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(fileUrl('index.html'));
  await page.evaluate(() => document.fonts.ready);

  // Stage text and quiz, read from the lesson page.
  const lesson = await page.evaluate(() => ({
    stages: [...document.querySelectorAll('.step')].map((s, i) => ({
      n: i + 1,
      title: s.querySelector('.step__title').textContent.trim(),
      term: s.querySelector('.key').textContent.trim(),
      extra: s.querySelector('.step__extra em') ? s.querySelector('.step__extra em').textContent.trim() : null,
      name: window.dropletScene.name(i + 1)
    })),
    quiz: [...document.querySelectorAll('form.tl-quiz')].map((f, i) => ({
      n: i + 1,
      question: f.querySelector('legend').textContent.trim(),
      correct: f.getAttribute('data-correct'),
      review: Number(f.getAttribute('data-review')),
      options: [...f.querySelectorAll('.tl-option')].map(o => ({
        letter: o.querySelector('.tl-option__letter').textContent.trim(),
        text: o.querySelector('.tl-option__text').textContent.trim(),
        value: o.querySelector('input').value,
        reason: o.querySelector('input').getAttribute('data-reason')
      }))
    }))
  }));

  // 1. Teacher guide
  const figures = [];
  for (const st of lesson.stages) {
    const svg = await stageSvg(page, st.n, 800, 600, `s${st.n}-`, 't-scene__art');
    const extra = st.extra ? ` Extra: <em>${escapeHtml(st.extra)}</em>.` : '';
    figures.push(`        <figure class="t-scene">
          ${svg}
          <figcaption><span class="tl-label">Stage ${st.n} · ${escapeHtml(st.name)}</span><span class="t-scene__title">${escapeHtml(st.title)}</span><p class="t-scene__term">Key term: <strong>${escapeHtml(st.term)}</strong>.${extra}</p></figcaption>
        </figure>`);
  }
  const answers = lesson.quiz.map(q => {
    const items = q.options.map(o => {
      const right = o.value === q.correct;
      return `          <li${right ? ' class="is-correct"' : ''}><span class="t-answer__choice"><span class="t-answer__letter">${o.letter}</span>${escapeHtml(o.text)}</span>${right ? '<span class="t-answer__flag">Correct answer</span>' : ''}<span class="t-answer__reason">${right ? 'Feedback' : 'If chosen'}: ${escapeHtml(o.reason)}</span></li>`;
    }).join('\n');
    const reviewName = lesson.stages[q.review - 1].name;
    return `      <div class="t-answer">
        <h3>Question ${q.n}</h3>
        <p class="t-answer__q">${escapeHtml(q.question)}</p>
        <ol class="t-answer__options">
${items}
        </ol>
        <p class="t-answer__stage">Review link goes to stage ${q.review}: ${escapeHtml(reviewName)}.</p>
      </div>`;
  }).join('\n');

  let teacher = fs.readFileSync(path.join(root, 'teacher.html'), 'utf8');
  teacher = replaceBetween(teacher, 'scenes', figures.join('\n'));
  teacher = replaceBetween(teacher, 'answers', answers);
  fs.writeFileSync(path.join(root, 'teacher.html'), teacher);
  console.log('teacher.html: 7 scenes and ' + lesson.quiz.length + ' answers written');

  // 2. Share image: stage 7 beside the title
  const ogSvg = await stageSvg(page, 7, 680, 630, 'og-', 'og__art');
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const cardHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
    <base href="${fileUrl('')}/">
    <link rel="stylesheet" href="fonts.css"><link rel="stylesheet" href="tokens.css">
    <link rel="stylesheet" href="components.css"><link rel="stylesheet" href="scene.css">
    <style>
      body { margin: 0; width: 1200px; height: 630px; display: grid; grid-template-columns: 680px 1fr; background: var(--tl-bg); font-family: var(--tl-font-body); color: var(--tl-text); }
      .og__art { display: block; width: 680px; height: 630px; }
      .og__art, .og__art * { animation: none !important; transition: none !important; }
      .og__text { display: flex; flex-direction: column; justify-content: center; padding: 0 var(--tl-space-7); border-left: var(--tl-border-accent) solid var(--tl-accent); }
      .og__text .tl-label { font-size: var(--tl-text-sm); }
      .og__title { font-family: var(--tl-font-heading); font-weight: var(--tl-weight-regular); font-size: var(--tl-text-3xl); line-height: var(--tl-leading-tight); letter-spacing: var(--tl-tracking-tight); margin: var(--tl-space-4) 0 var(--tl-space-5); }
      .og__title em { font-style: italic; color: var(--tl-color-teal); }
      .og__line { font-size: var(--tl-text-md); line-height: 1.45; margin: 0 0 var(--tl-space-7); color: var(--tl-text); }
      .og__logo { height: var(--tl-space-7); width: auto; align-self: flex-start; }
    </style></head><body>
    ${ogSvg}
    <div class="og__text">
      <span class="tl-label">Grade 6 science · The water cycle</span>
      <p class="og__title">The journey of a <em>water droplet</em></p>
      <p class="og__line">Scroll to follow one droplet all the way around the water cycle.</p>
      <img class="og__logo" src="assets/logo-lockup.svg" alt="">
    </div></body></html>`;
  // A real file (not setContent) so the card may load the lesson's local fonts and styles.
  const tmp = path.join(os.tmpdir(), 'water-journey-share-card.html');
  fs.writeFileSync(tmp, cardHtml);
  await card.goto('file://' + tmp, { waitUntil: 'load' });
  fs.unlinkSync(tmp);
  await card.evaluate(() => document.fonts.ready);
  await card.screenshot({ path: path.join(root, 'share.png') });
  console.log('share.png: 1200 x 630 written');

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
