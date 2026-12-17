/* The journey of a water droplet · lesson script
   1. Watches scrolling and sets the current stage (1-7).
   2. Fits the illustration's "camera" to the visible frame, so each stage's
      subject is fully in view and nearby shapes are either whole or left out.
   3. Moves the droplet along its route and draws the river as it travels it.
      With prefers-reduced-motion, scenes swap with a short fade instead.
   4. Runs the check for understanding: feedback, review links, score summary.
   No libraries. */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('scene');
  var drop = document.getElementById('drop');
  var riverMask = document.getElementById('river-mask');
  var desc = document.getElementById('scene-desc');
  var nowLabel = document.querySelector('.stage-nav__now');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.stage-nav__link'));
  var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
  var cards = steps.map(function (s) { return s.querySelector('.step__card'); });
  var extras = Array.prototype.slice.call(document.querySelectorAll('.step__extra'));
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 760px)');

  /* ---------- Stage data ----------
     cam: the area of the world (SVG units) that must be visible.
     at: where the droplet rests. cloud: the cloud's centre and scale (matches scene.css). */
  var WORLD = [-40, 20, 1280, 900];
  var STAGES = [
    { name: 'The water cycle', cam: WORLD, at: [260, 590], cloud: null,
      desc: 'A map of the whole scene: the sun, the ocean with a water droplet near the shore, land, and a tall mountain. A cut-away view shows the soil and groundwater under the land.' },
    { name: 'Evaporation', cam: [30, -20, 580, 660], at: [330, 340], vapor: true, cloud: null,
      desc: 'The sun shines on the ocean. Wavy lines of water vapor rise from the water, and the droplet, now a dashed outline because it is an invisible gas, floats upward.' },
    { name: 'Condensation', cam: [318, 40, 400, 340], at: [440, 210], cloud: [440, 200, 1],
      desc: 'High in the cold sky, tiny drops gather together and form a white cloud. The droplet is inside the cloud.' },
    { name: 'Precipitation', cam: [680, 30, 400, 320], at: [877, 232], cloud: [860, 118, 1.1], rain: true,
      desc: 'The cloud, now gray and heavy, sits over the mountain. Rain falls from it, and the droplet lands near the snowy peak.' },
    { name: 'Runoff', cam: [420, 200, 560, 400], at: [520, 557], cloud: [1060, 80, 0.8],
      desc: 'As the droplet trickles down the mountain, a river appears behind it. The droplet flows along the river toward the shore.' },
    { name: 'Groundwater', cam: [400, 470, 560, 360], at: [540, 740], cloud: [1060, 80, 0.8],
      desc: 'A cut-away view of the ground. Water soaks down through the soil, and the droplet sits in the groundwater below the water table, near a well.' },
    { name: 'Collection', cam: WORLD, at: [260, 590], cloud: [640, 120, 0.9],
      desc: 'The whole scene again. A dotted trail shows the droplet’s full loop: up from the ocean, into a cloud, down the mountain and river, through the ground and back to the ocean.' }
  ];
  var ROUTES = [
    'M260 590C250 520 300 430 330 340',
    'M330 340C350 290 400 240 440 210',
    'M440 210C560 150 760 130 866 160C870 190 874 215 877 232',
    'M877 232L877 238C860 290 840 330 820 370S760 470 700 530S620 557 560 557L520 557',
    'M520 557C522 610 530 670 540 740',
    'M540 740C470 760 420 740 372 705C330 670 290 630 260 590'
  ];
  var RIVER_LEG = 3; // ROUTES[3] runs down the river (stage 4 to 5)
  var DROP_BASE = 520; // camera width at which the droplet is drawn at 1:1

  // Shapes that must never be cut by the frame edge: [x, y, w, h] in world units.
  var SUN = [40, 0, 260, 260];        // sun with its longest rays
  var SNOW = [894, 164, 80, 54];      // snowy peak
  var WELL_TOP = [644, 468, 64, 32];  // top of the well
  // The cloud's real outline (its bumps bulge past the points that define it), plus its stroke.
  var CLOUD = document.querySelector('.s-cloud').getBBox();
  function cloudBox(st) {
    if (!st.cloud) return null;
    var c = st.cloud, k = c[2], pad = 2;
    return [c[0] + (CLOUD.x - pad) * k, c[1] + (CLOUD.y - pad) * k,
            (CLOUD.width + 2 * pad) * k, (CLOUD.height + 2 * pad) * k + (st.rain ? 120 : 0)];
  }

  /* ---------- Geometry helpers ---------- */
  function samplePath(d, n) {
    var p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    var len = p.getTotalLength(), pts = [];
    for (var i = 0; i <= n; i++) { var q = p.getPointAtLength(len * i / n); pts.push([q.x, q.y]); }
    return pts;
  }
  var sampled = ROUTES.map(function (d) { return samplePath(d, 40); });
  var riverPts = samplePath(riverMask.getAttribute('d'), 160);

  function right(r) { return r[0] + r[2]; }
  function bottom(r) { return r[1] + r[3]; }
  function intersects(a, b) { return a[0] < right(b) && b[0] < right(a) && a[1] < bottom(b) && b[1] < bottom(a); }
  function contains(a, b) { return b[0] >= a[0] && b[1] >= a[1] && right(b) <= right(a) && bottom(b) <= bottom(a); }
  function union(a, b, pad) {
    var x = Math.min(a[0], b[0] - pad), y = Math.min(a[1], b[1] - pad);
    return [x, y, Math.max(right(a), right(b) + pad) - x, Math.max(bottom(a), bottom(b) + pad) - y];
  }
  function fit(r, aspect) {
    var w = r[2], h = r[3];
    if (w / h > aspect) h = w / aspect; else w = h * aspect;
    return [r[0] + r[2] / 2 - w / 2, r[1] + r[3] / 2 - h / 2, w, h];
  }

  /* ---------- Framing ----------
     Desktop: the frame is the whole picture. Phones: the frame is the part of the
     picture above the text cards, which rest at the bottom of the screen. */
  function frame() {
    var box = svg.getBoundingClientRect();
    var w = box.width || 1, h = box.height || 1, fh = h;
    if (phone.matches) {
      var tallest = 0;
      cards.forEach(function (c) { tallest = Math.max(tallest, c.offsetHeight); });
      fh = Math.max(h * 0.4, h - tallest - 8);
    }
    return { w: w, h: h, fh: fh };
  }

  function viewFor(n, f) {
    var st = STAGES[n - 1];
    var need = st.cam.slice();
    var aspect = f.w / f.fh;
    var v = fit(need, aspect);
    var shapes = [SUN, SNOW, WELL_TOP, cloudBox(st)].filter(Boolean);
    for (var pass = 0; pass < 8; pass++) {
      var changed = false;
      // The droplet (with its gold ring) is drawn at a size that follows the zoom: keep all of it in view.
      var ring = 40 * v[2] / DROP_BASE;
      var dropBox = [st.at[0] - ring, st.at[1] - ring, 2 * ring, 2 * ring];
      if (!contains(v, dropBox)) { need = union(need, dropBox, 6); v = fit(need, aspect); changed = true; }
      shapes.forEach(function (o) {
        if (!intersects(o, v) || contains(v, o)) return;
        changed = true;
        // Shape is cut by the edge. If it isn't part of the subject, slide the
        // frame just enough to leave it out; otherwise widen to take it in.
        if (!intersects(o, need)) {
          var gap = 6, moves = [
            [right(o) + gap - v[0], 0], [o[0] - gap - right(v), 0],
            [0, bottom(o) + gap - v[1]], [0, o[1] - gap - bottom(v)]
          ].filter(function (m) {
            var t = [v[0] + m[0], v[1] + m[1], v[2], v[3]];
            return contains(t, need);
          }).sort(function (a, b) { return Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]); });
          if (moves.length) { v = [v[0] + moves[0][0], v[1] + moves[0][1], v[2], v[3]]; return; }
        }
        need = union(need, o, 14);
        v = fit(need, aspect);
      });
      if (!changed) break;
    }
    // Extend downward to fill the whole picture (phones: under the text cards).
    return [v[0], v[1], v[2], v[2] * f.h / f.w];
  }

  /* ---------- Trail for stage 7: one dotted leg per route, each ending in an arrow ---------- */
  var trail = document.getElementById('trail');
  var trailGroup = trail.parentNode;
  trailGroup.removeChild(trail);
  ROUTES.forEach(function (d) {
    var p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('class', 'trail');
    p.setAttribute('d', d);
    p.setAttribute('marker-end', 'url(#trail-arrow)');
    trailGroup.appendChild(p);
  });

  function routeBetween(from, to) {
    var pts = [];
    if (to > from) for (var s = from; s < to; s++) pts = pts.concat(sampled[s - 1]);
    else for (var r = from - 1; r >= to; r--) pts = pts.concat(sampled[r - 1].slice().reverse());
    return pts;
  }
  function crossesRiver(a, b) { return Math.min(a, b) <= RIVER_LEG + 1 && Math.max(a, b) >= RIVER_LEG + 2; }

  function pointAlong(pts, t) {
    if (!pts.lens) {
      var total = 0, lens = [0];
      for (var i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(total); }
      pts.lens = lens; pts.total = total;
    }
    var target = t * pts.total, L = pts.lens;
    for (var j = 1; j < L.length; j++) {
      if (L[j] >= target) {
        var seg = L[j] - L[j - 1] || 1, f = (target - L[j - 1]) / seg;
        return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f];
      }
    }
    return pts[pts.length - 1].slice();
  }

  // How far down the river the droplet is (0 to 1), or null when it's off the river.
  function riverProgress(p) {
    var best = Infinity, idx = 0;
    for (var i = 0; i < riverPts.length; i++) {
      var d = Math.hypot(riverPts[i][0] - p[0], riverPts[i][1] - p[1]);
      if (d < best) { best = d; idx = i; }
    }
    return best < 10 ? idx / (riverPts.length - 1) : null;
  }
  function setRiver(r, settle) {
    riverMask.classList.toggle('is-settling', !!settle);
    riverMask.style.strokeDashoffset = String(1 - r);
  }

  /* ---------- Drawing ---------- */
  var fr = frame();
  var cam = viewFor(1, fr);
  var pos = STAGES[0].at.slice();
  var current = 0, tween = null;

  function draw() {
    svg.setAttribute('viewBox', cam.map(function (n) { return n.toFixed(1); }).join(' '));
    var s = cam[2] / DROP_BASE;
    drop.setAttribute('transform', 'translate(' + pos[0].toFixed(1) + ' ' + pos[1].toFixed(1) + ') scale(' + s.toFixed(3) + ')');
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function showStageNow(n) {
    var st = STAGES[n - 1];
    svg.setAttribute('data-stage', String(n));
    drop.classList.toggle('is-vapor', !!st.vapor);
    cam = viewFor(n, fr); pos = st.at.slice(); draw();
    setRiver(n >= RIVER_LEG + 2 ? 1 : 0, false);
  }

  function setStage(n, instant) {
    if (n === current && !instant) return;
    var from = current || n;
    current = n;
    var st = STAGES[n - 1];

    // Words and navigation update right away.
    desc.textContent = st.desc;
    if (nowLabel) nowLabel.textContent = st.name;
    navLinks.forEach(function (a) {
      var k = Number(a.getAttribute('data-stage-link'));
      if (k === n) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      a.classList.toggle('is-done', k < n);
    });

    if (instant) {
      if (tween) cancelAnimationFrame(tween.raf);
      tween = null;
      showStageNow(n);
      return;
    }

    if (reduceMotion.matches) {
      // Static scenes: fade out, swap, fade back in.
      svg.classList.add('is-fading');
      clearTimeout(setStage.fadeTimer);
      setStage.fadeTimer = setTimeout(function () {
        showStageNow(current);
        svg.classList.remove('is-fading');
      }, fadeMs());
      return;
    }

    svg.setAttribute('data-stage', String(n));
    drop.classList.toggle('is-vapor', !!st.vapor);

    // If a move is under way, continue from where the droplet is now.
    var start = from;
    if (tween) {
      cancelAnimationFrame(tween.raf);
      start = tween.progress > 0.5 ? tween.to : tween.from;
    }
    var pts = [pos.slice()].concat(start === n ? [st.at.slice()] : routeBetween(start, n));
    var camFrom = cam.slice(), camTo = viewFor(n, fr);
    var hops = Math.max(1, Math.abs(n - start));
    var duration = Math.min(1000 + (hops - 1) * 350, 2600);
    var forward = n > start, river = crossesRiver(start, n), seenRiver = false;
    var t0 = performance.now();
    tween = { from: start, to: n, progress: 0 };

    (function frameStep(now) {
      var t = Math.min(1, (now - t0) / duration), e = ease(t);
      tween.progress = t;
      cam = camFrom.map(function (v, i) { return v + (camTo[i] - v) * e; });
      pos = pointAlong(pts, e);
      if (river) {
        var r = riverProgress(pos);
        if (r !== null) { seenRiver = true; setRiver(r, false); }
        else setRiver(forward === seenRiver ? 1 : 0, false);
      }
      draw();
      if (t < 1) { tween.raf = requestAnimationFrame(frameStep); return; }
      tween = null;
      setRiver(n >= RIVER_LEG + 2 ? 1 : 0, true);
    })(t0);
  }

  function fadeMs() {
    var v = getComputedStyle(document.documentElement).getPropertyValue('--tl-duration-fade').trim();
    return v.endsWith('ms') ? parseFloat(v) : (parseFloat(v) * 1000 || 400);
  }

  /* ---------- Scroll watching ----------
     A stage starts when its card's top edge is a third of the way up the
     screen, or as soon as the whole card is on screen, whichever is first. */
  var ticking = false;
  function stageFromScroll() {
    ticking = false;
    var vh = window.innerHeight, line = vh * 2 / 3, n = 1;
    cards.forEach(function (card, i) {
      var r = card.getBoundingClientRect();
      if (r.top < line || (r.top >= 0 && r.bottom <= vh + 1)) n = i + 1;
    });
    setStage(n);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(stageFromScroll); }
  }, { passive: true });

  function layout() {
    // Phones keep the "Did you know?" note folded so cards stay short.
    extras.forEach(function (d) { d.open = !phone.matches; });
    fr = frame();
    if (!tween && current) showStageNow(current);
    stageFromScroll();
  }
  window.addEventListener('resize', function () {
    clearTimeout(layout.t); layout.t = setTimeout(layout, 120);
  });
  if (phone.addEventListener) phone.addEventListener('change', layout);

  /* ---------- Moving around: stage links, review links, back-to-question links ---------- */
  function goToStage(n, backTo) {
    var target = document.getElementById('stage-' + n);
    if (!target) return;
    document.querySelectorAll('.step__back').forEach(function (el) { el.remove(); });
    if (backTo) {
      var form = document.getElementById(backTo);
      var back = document.createElement('a');
      back.className = 'tl-btn tl-btn--secondary step__back';
      back.href = '#' + backTo;
      back.setAttribute('data-back-to', backTo);
      back.textContent = 'Back to question ' + form.getAttribute('data-number');
      target.querySelector('.step__card').appendChild(back);
    }
    target.querySelector('.step__card').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: phone.matches ? 'end' : 'center' });
    target.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', '#stage-' + n);
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-stage-link], [data-back-to]');
    if (!a) return;
    ev.preventDefault();
    if (a.hasAttribute('data-stage-link')) {
      goToStage(Number(a.getAttribute('data-stage-link')), a.getAttribute('data-review-from'));
      return;
    }
    var form = document.getElementById(a.getAttribute('data-back-to'));
    a.remove();
    form.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    var focusTarget = form.querySelector('.tl-option__input:not(:disabled)') || form.querySelector('button:not([hidden])') || form.querySelector('.tl-quiz__feedback');
    focusTarget.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', '#' + form.id);
  });

  layout();
  setStage(1, true);
  stageFromScroll();

  // For scripts/build-assets.cjs: draw one stage as a still picture, framed for
  // the scene's current size (used for the teacher guide and the share image).
  window.dropletScene = {
    show: function (n) { fr = frame(); setStage(n, true); },
    describe: function (n) { return STAGES[n - 1].desc; },
    name: function (n) { return STAGES[n - 1].name; }
  };

  /* ---------- Check for understanding ---------- */
  var forms = Array.prototype.slice.call(document.querySelectorAll('form.tl-quiz'));
  var summary = document.getElementById('summary');
  var firstTry = {};
  forms.forEach(function (form, i) { form.setAttribute('data-number', String(i + 1)); });

  // label: the visible words. When they don't name the stage, screen readers hear it too.
  function reviewLink(form, label, namesStage) {
    var n = Number(form.getAttribute('data-review'));
    var a = document.createElement('a');
    a.href = '#stage-' + n;
    a.setAttribute('data-stage-link', String(n));
    a.setAttribute('data-review-from', form.id);
    a.textContent = label;
    if (!namesStage) {
      var more = document.createElement('span');
      more.className = 'visually-hidden';
      more.textContent = ': stage ' + n + ', ' + STAGES[n - 1].name;
      a.appendChild(more);
    }
    return a;
  }

  function resetForm(form, focus) {
    var inputs = form.querySelectorAll('.tl-option__input');
    form.removeAttribute('data-answered');
    inputs.forEach(function (input) {
      input.disabled = false; input.checked = false;
      var label = input.closest('.tl-option');
      label.classList.remove('is-correct', 'is-incorrect');
      var status = label.querySelector('.tl-option__status');
      if (status) status.remove();
    });
    form.querySelector('.tl-quiz__feedback').textContent = '';
    var button = form.querySelector('button[type="submit"]');
    button.textContent = 'Check answer';
    button.parentNode.hidden = false;
    if (focus) inputs[0].focus();
  }

  function updateSummary() {
    if (Object.keys(firstTry).length < forms.length) return;
    var right = forms.filter(function (f) { return firstTry[f.id]; });
    var missed = forms.filter(function (f) { return !firstTry[f.id]; });
    summary.querySelector('.summary__score').textContent = right.length + ' of ' + forms.length + ' right on the first try';
    summary.querySelector('.summary__note').textContent = missed.length
      ? 'Good thinking so far. Review the stage for each question you missed, then try it again.'
      : 'You followed the droplet all the way around the water cycle.';
    var list = summary.querySelector('.summary__list');
    list.innerHTML = '';
    missed.forEach(function (f) {
      var li = document.createElement('li');
      li.appendChild(document.createTextNode('Question ' + f.getAttribute('data-number') + ': '));
      var n = Number(f.getAttribute('data-review'));
      li.appendChild(reviewLink(f, 'Review stage ' + n + ', ' + STAGES[n - 1].name.toLowerCase(), true));
      list.appendChild(li);
    });
    list.hidden = !missed.length;
    summary.hidden = false;
  }

  document.getElementById('quiz-restart').addEventListener('click', function () {
    firstTry = {};
    summary.hidden = true;
    forms.forEach(function (f) { resetForm(f, false); });
    forms[0].scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    forms[0].querySelector('.tl-option__input').focus({ preventScroll: true });
  });

  forms.forEach(function (form) {
    var feedback = form.querySelector('.tl-quiz__feedback');
    var button = form.querySelector('button[type="submit"]');
    var inputs = Array.prototype.slice.call(form.querySelectorAll('.tl-option__input'));

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (form.hasAttribute('data-answered')) { resetForm(form, true); return; }

      var chosen = inputs.filter(function (i) { return i.checked; })[0];
      if (!chosen) {
        feedback.textContent = 'Choose an answer first, then select Check answer.';
        return;
      }
      var right = chosen.value === form.getAttribute('data-correct');
      if (!(form.id in firstTry)) firstTry[form.id] = right;

      var label = chosen.closest('.tl-option');
      label.classList.add(right ? 'is-correct' : 'is-incorrect');
      var status = document.createElement('span');
      status.className = 'tl-option__status';
      status.textContent = right ? 'Correct' : 'Not quite';
      label.appendChild(status);

      form.setAttribute('data-answered', '');
      inputs.forEach(function (i) { i.disabled = true; });

      feedback.innerHTML = '';
      var word = document.createElement('strong');
      word.textContent = right ? 'Correct.' : 'Not quite.';
      feedback.appendChild(word);
      feedback.appendChild(document.createTextNode(' ' + chosen.getAttribute('data-reason')));
      if (!right) {
        var wrap = document.createElement('span');
        wrap.className = 'feedback__review';
        wrap.appendChild(reviewLink(form, 'Review this stage'));
        feedback.appendChild(wrap);
      }

      if (right) {
        button.parentNode.hidden = true;
        feedback.focus();
      } else {
        button.textContent = 'Try again';
      }
      updateSummary();
    });
  });
})();
