/* The journey of a water droplet · lesson script
   1. Watches scrolling and sets the current stage (1-7).
   2. Moves the illustration's "camera" and the droplet for that stage.
      With prefers-reduced-motion, scenes swap with a short fade instead.
   3. Runs the 3-question check for understanding.
   No libraries. */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('scene');
  var drop = document.getElementById('drop');
  var desc = document.getElementById('scene-desc');
  var nowLabel = document.querySelector('.stage-nav__now');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.stage-nav__link'));
  var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 760px)');

  /* ---------- Stage data ---------- */
  // Camera: the area of the world (SVG units) that must be visible.
  // Route: the path the droplet follows from this stage to the next.
  var STAGES = [
    { name: 'The water cycle', cam: [60, 400, 520, 360], at: [260, 590],
      desc: 'A water droplet floats in the ocean near the shore. Land and a mountain rise to the right.' },
    { name: 'Evaporation', cam: [40, 60, 560, 600], at: [330, 340], vapor: true,
      desc: 'The sun shines on the ocean. Wavy lines of water vapor rise from the water, and the droplet, now a dashed outline because it is an invisible gas, floats upward.' },
    { name: 'Condensation', cam: [150, 40, 520, 420], at: [410, 210],
      desc: 'High in the sky, tiny drops gather together and form a white cloud. The droplet is inside the cloud.' },
    { name: 'Precipitation', cam: [600, 20, 560, 520], at: [877, 232],
      desc: 'The cloud, now gray and heavy, sits over the mountain. Rain falls from it, and the droplet lands on the mountainside.' },
    { name: 'Runoff', cam: [420, 180, 620, 430], at: [520, 557],
      desc: 'Water trickles down the mountain into a river. The droplet flows along the river toward the shore.' },
    { name: 'Groundwater', cam: [400, 440, 580, 420], at: [540, 740],
      desc: 'A cut-away view of the ground. Water soaks down through the soil, and the droplet sits in the groundwater below the water table, near a well.' },
    { name: 'Collection', cam: [-40, 20, 1280, 900], at: [260, 590],
      desc: 'The whole scene: sun, ocean, cloud, mountain, river and groundwater. A dotted trail shows the droplet’s full loop, and the droplet is back in the ocean.' }
  ];
  var ROUTES = [
    'M260 590C250 520 300 430 330 340',
    'M330 340C350 290 385 240 410 210',
    'M410 210C540 150 760 130 866 160C870 190 874 215 877 232',
    'M877 232L877 238C860 290 840 330 820 370S760 470 700 530S620 557 560 557L520 557',
    'M520 557C522 610 530 670 540 740',
    'M540 740C470 760 420 740 372 705C330 670 290 630 260 590'
  ];
  var DROP_BASE = 520; // camera width at which the droplet is drawn at 1:1

  /* ---------- Route sampling ---------- */
  var sampled = ROUTES.map(function (d) {
    var p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    var len = p.getTotalLength(), pts = [];
    for (var i = 0; i <= 40; i++) { var q = p.getPointAtLength(len * i / 40); pts.push([q.x, q.y]); }
    return pts;
  });

  // Trail for stage 7: one path per leg, each ending in an arrow.
  var trailGroup = document.getElementById('trail').parentNode;
  trailGroup.removeChild(document.getElementById('trail'));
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

  function pointAlong(pts, t) {
    if (!pts._lens) {
      var total = 0, lens = [0];
      for (var i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(total); }
      pts._lens = lens; pts._total = total;
    }
    var target = t * pts._total, L = pts._lens;
    for (var j = 1; j < L.length; j++) {
      if (L[j] >= target) {
        var seg = L[j] - L[j - 1] || 1, f = (target - L[j - 1]) / seg;
        return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f];
      }
    }
    return pts[pts.length - 1].slice();
  }

  /* ---------- Drawing ---------- */
  var cam = STAGES[0].cam.slice();
  var pos = STAGES[0].at.slice();
  var current = 1, tween = null;

  function draw() {
    svg.setAttribute('viewBox', cam.map(function (n) { return n.toFixed(1); }).join(' '));
    var s = cam[2] / DROP_BASE;
    drop.setAttribute('transform', 'translate(' + pos[0].toFixed(1) + ' ' + pos[1].toFixed(1) + ') scale(' + s.toFixed(3) + ')');
  }

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function setStage(n, instant) {
    if (n === current && !instant) return;
    var from = current;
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
      svg.setAttribute('data-stage', String(n));
      drop.classList.toggle('is-vapor', !!st.vapor);
      cam = st.cam.slice(); pos = st.at.slice(); draw();
      return;
    }

    if (reduceMotion.matches) {
      // Static scenes: fade out, swap, fade back in.
      svg.classList.add('is-fading');
      clearTimeout(setStage.fadeTimer);
      setStage.fadeTimer = setTimeout(function () {
        svg.setAttribute('data-stage', String(current));
        drop.classList.toggle('is-vapor', !!STAGES[current - 1].vapor);
        cam = STAGES[current - 1].cam.slice(); pos = STAGES[current - 1].at.slice(); draw();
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
    var camFrom = cam.slice(), camTo = st.cam;
    var hops = Math.max(1, Math.abs(n - start));
    var duration = Math.min(1400 + (hops - 1) * 500, 3200);
    var t0 = performance.now();
    tween = { from: start, to: n, progress: 0 };

    (function frame(now) {
      var t = Math.min(1, (now - t0) / duration), e = ease(t);
      tween.progress = t;
      cam = camFrom.map(function (v, i) { return v + (camTo[i] - v) * e; });
      pos = pointAlong(pts, e);
      draw();
      if (t < 1) tween.raf = requestAnimationFrame(frame);
      else tween = null;
    })(t0);
  }

  function fadeMs() {
    var v = getComputedStyle(document.documentElement).getPropertyValue('--tl-duration-fade').trim();
    return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000 || 400;
  }

  /* ---------- Scroll watching ---------- */
  var ticking = false;
  function stageFromScroll() {
    ticking = false;
    var line = window.innerHeight * 0.7, n = 1;
    steps.forEach(function (step, i) {
      var card = step.firstElementChild;
      if (card.getBoundingClientRect().top < line) n = i + 1;
    });
    setStage(n);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(stageFromScroll); }
  }, { passive: true });
  window.addEventListener('resize', stageFromScroll);

  // Phones keep the picture at the top of the screen so text cards can cover the lower part.
  function fitArt() { svg.setAttribute('preserveAspectRatio', phone.matches ? 'xMidYMin meet' : 'xMidYMid meet'); }
  if (phone.addEventListener) phone.addEventListener('change', fitArt);
  fitArt();

  /* ---------- Stage links: scroll to the panel and move focus there ---------- */
  document.querySelectorAll('[data-stage-link]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      ev.preventDefault();
      var card = target.firstElementChild;
      card.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: phone.matches ? 'end' : 'center' });
      target.focus({ preventScroll: true });
      if (history.replaceState) history.replaceState(null, '', a.getAttribute('href'));
    });
  });

  setStage(1, true);
  stageFromScroll();

  /* ---------- Check for understanding ---------- */
  document.querySelectorAll('form.tl-quiz').forEach(function (form) {
    var feedback = form.querySelector('.tl-quiz__feedback');
    var button = form.querySelector('button[type="submit"]');
    var inputs = Array.prototype.slice.call(form.querySelectorAll('.tl-option__input'));

    function reset() {
      form.removeAttribute('data-answered');
      inputs.forEach(function (input) {
        input.disabled = false; input.checked = false;
        var label = input.closest('.tl-option');
        label.classList.remove('is-correct', 'is-incorrect');
        var status = label.querySelector('.tl-option__status');
        if (status) status.remove();
      });
      feedback.textContent = '';
      button.textContent = 'Check answer';
      inputs[0].focus();
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (form.hasAttribute('data-answered')) { reset(); return; }

      var chosen = inputs.filter(function (i) { return i.checked; })[0];
      if (!chosen) {
        feedback.textContent = 'Choose an answer first, then select Check answer.';
        return;
      }
      var right = chosen.value === form.getAttribute('data-correct');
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

      if (right) {
        button.parentNode.hidden = true;
        feedback.focus();
      } else {
        button.textContent = 'Try again';
      }
    });
  });
})();
