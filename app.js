/**
 * Akmal Ghanim — Portfolio V2 Application Controller
 * Drives 5-view hash router, curved #D9FF4D transition curtain, WebGL sync,
 * infinite horizontal Home strip, Works radial arc index, dynamic Case Study ground,
 * kinetic About curved hairlines, Contact composer, and optional WebAudio ticks.
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const PROJECTS = DATA.projects;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* =========================================================================
     DOM REFERENCES
     ========================================================================= */
  const htmlEl = document.documentElement;
  const bodyEl = document.body;
  const appSurface = document.getElementById('app-surface');
  const preloader = document.getElementById('preloader');
  const preloaderCounter = document.getElementById('preloaderCounter');
  const curtain = document.getElementById('transition-curtain');
  const curtainLabel = document.getElementById('curtainLabel');

  const cursorEl = document.getElementById('custom-cursor');
  const cursorLabel = document.getElementById('cursorLabel');

  const menuDock = document.getElementById('menuDock');
  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const menuLinks = Array.from(document.querySelectorAll('.menu-nav-link'));

  const liveClock = document.getElementById('liveClock');
  const liveClockMobile = document.getElementById('liveClockMobile');
  const soundToggle = document.getElementById('soundToggle');
  const soundLabel = document.getElementById('soundLabel');

  const views = {
    home: document.getElementById('view-home'),
    works: document.getElementById('view-works'),
    case: document.getElementById('view-case'),
    about: document.getElementById('view-about'),
    contact: document.getElementById('view-contact')
  };

  /* Initialize brand copy */
  document.getElementById('homeBio').textContent = DATA.brand.bio;

  /* Initialize WebGL Curved Plane Engine */
  const glStage = window.WebGLStage
    ? window.WebGLStage.createStage(document.getElementById('gl-canvas'))
    : { supported: false, wake() {}, setVelocity() {}, refreshTargets() {}, dispose() {} };

  /* =========================================================================
     OPTIONAL WEBAUDIO ENGINE (DEFAULT MUTED — USER OPT-IN ONLY)
     ========================================================================= */
  let audioCtx = null;
  let soundOn = false;

  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, gainVal, type = 'sine') {
    if (!soundOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    soundToggle.setAttribute('aria-pressed', String(soundOn));
    soundLabel.textContent = soundOn ? 'Sound On' : 'Sound Off';
    if (soundOn) {
      ensureAudio();
      playTone(620, 0.06, 0.04, 'triangle');
    }
  });

  /* =========================================================================
     LIVE JAKARTA CLOCK (WIB, UTC+7)
     ========================================================================= */
  function updateClock() {
    try {
      const now = new Date();
      const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(now);
      if (liveClock) liveClock.textContent = `JKT ${fmt} WIB`;
      if (liveClockMobile) liveClockMobile.textContent = `JKT ${fmt.slice(0, 5)} WIB`;
    } catch (_err) {
      if (liveClock) liveClock.textContent = 'JKT UTC+7';
    }
  }
  updateClock();
  const clockInterval = window.setInterval(updateClock, 1000);

  /* =========================================================================
     SCRAMBLE REVEAL HELPER
     ========================================================================= */
  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789©';

  function scrambleText(el, targetText, durationMs = 480) {
    if (!el) return;
    if (reducedMotion) {
      el.textContent = targetText;
      return;
    }
    const start = performance.now();
    const len = targetText.length;

    function tick(now) {
      const p = Math.min(1, (now - start) / durationMs);
      const resolvedCount = Math.floor(p * len);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = targetText[i];
        if (ch === ' ' || i < resolvedCount) {
          out += ch;
        } else {
          out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      el.textContent = out;
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = targetText;
      }
    }
    requestAnimationFrame(tick);
  }

  /* =========================================================================
     LETTER-PUSH PHYSICS ON GIANT WORDMARKS
     ========================================================================= */
  const pushGroups = [];

  document.querySelectorAll('[data-letter-push]').forEach((el) => {
    const text = el.textContent.trim();
    el.innerHTML = '';
    const letters = [];
    for (let i = 0; i < text.length; i++) {
      const span = document.createElement('span');
      span.className = 'push-letter';
      span.textContent = text[i];
      span.setAttribute('aria-hidden', 'true');
      el.appendChild(span);
      letters.push({ el: span, x: 0, targetX: 0 });
    }
    pushGroups.push({ container: el, letters });
  });

  let pushRaf = 0;
  function animatePushLetters() {
    pushRaf = 0;
    let moving = false;
    for (let g = 0; g < pushGroups.length; g++) {
      const letters = pushGroups[g].letters;
      for (let i = 0; i < letters.length; i++) {
        const l = letters[i];
        l.x += (l.targetX - l.x) * 0.18;
        if (Math.abs(l.targetX - l.x) > 0.08 || Math.abs(l.x) > 0.08) {
          moving = true;
        } else {
          l.x = 0;
        }
        l.el.style.transform = `translate3d(${l.x.toFixed(2)}px, 0, 0)`;
      }
    }
    if (moving) pushRaf = requestAnimationFrame(animatePushLetters);
  }

  if (finePointer && !reducedMotion) {
    pushGroups.forEach((group) => {
      group.container.addEventListener('pointermove', (e) => {
        const mx = e.clientX;
        const maxDist = Math.max(140, window.innerWidth * 0.14);
        for (let i = 0; i < group.letters.length; i++) {
          const rect = group.letters[i].el.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const dx = cx - mx;
          const abs = Math.abs(dx);
          if (abs < maxDist) {
            const strength = (1 - abs / maxDist) * 14;
            group.letters[i].targetX = (dx >= 0 ? 1 : -1) * strength;
          } else {
            group.letters[i].targetX = 0;
          }
        }
        if (!pushRaf) pushRaf = requestAnimationFrame(animatePushLetters);
      });

      group.container.addEventListener('pointerleave', () => {
        for (let i = 0; i < group.letters.length; i++) {
          group.letters[i].targetX = 0;
        }
        if (!pushRaf) pushRaf = requestAnimationFrame(animatePushLetters);
      });
    });
  }

  /* =========================================================================
     CUSTOM DIAMOND / PILL CURSOR
     ========================================================================= */
  let curMouseX = -100;
  let curMouseY = -100;
  let curX = -100;
  let curY = -100;
  let cursorRaf = 0;
  let cursorIsPill = false;

  function renderCursor() {
    cursorRaf = 0;
    curX += (curMouseX - curX) * 0.24;
    curY += (curMouseY - curY) * 0.24;
    const rot = cursorIsPill ? 0 : 45;
    cursorEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot}deg)`;
    if (Math.abs(curMouseX - curX) > 0.3 || Math.abs(curMouseY - curY) > 0.3) {
      cursorRaf = requestAnimationFrame(renderCursor);
    }
  }

  function setCursorPill(text) {
    if (!finePointer || !cursorEl || reducedMotion) return;
    if (text) {
      if (!cursorIsPill) {
        cursorIsPill = true;
        cursorEl.classList.add('is-pill');
        scrambleText(cursorLabel, text, 260);
        playTone(480, 0.035, 0.02, 'sine');
      }
    } else if (cursorIsPill) {
      cursorIsPill = false;
      cursorEl.classList.remove('is-pill');
    }
    if (!cursorRaf) cursorRaf = requestAnimationFrame(renderCursor);
  }

  if (finePointer && !reducedMotion) {
    window.addEventListener('pointermove', (e) => {
      curMouseX = e.clientX;
      curMouseY = e.clientY;
      cursorEl.classList.remove('is-hidden');
      if (!cursorRaf) cursorRaf = requestAnimationFrame(renderCursor);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const target = e.target.closest('[data-cursor-pill]');
      if (target) {
        setCursorPill(target.getAttribute('data-cursor-pill'));
        glStage.wake();
      }
    });

    document.addEventListener('pointerout', (e) => {
      const fromTarget = e.target.closest('[data-cursor-pill]');
      if (!fromTarget) return;
      const toTarget = e.relatedTarget ? e.relatedTarget.closest('[data-cursor-pill]') : null;
      if (!toTarget) {
        setCursorPill(null);
        glStage.wake();
      }
    });

    document.addEventListener('mouseleave', () => {
      cursorEl.classList.add('is-hidden');
    });
  }

  /* =========================================================================
     MORPHING MENU DOCK
     ========================================================================= */
  let menuOpen = false;

  function setMenuOpen(next) {
    menuOpen = next;
    menuDock.setAttribute('data-open', String(menuOpen));
    menuToggleBtn.setAttribute('aria-expanded', String(menuOpen));
    menuToggleBtn.setAttribute('aria-label', menuOpen ? 'Close navigation menu' : 'Open navigation menu');
    if (menuOpen) {
      playTone(320, 0.07, 0.025, 'triangle');
    }
  }

  menuToggleBtn.addEventListener('click', () => setMenuOpen(!menuOpen));

  document.addEventListener('click', (e) => {
    if (menuOpen && !menuDock.contains(e.target)) {
      setMenuOpen(false);
    }
  });

  menuLinks.forEach((link) => {
    link.addEventListener('pointerenter', () => {
      menuLinks.forEach((other) => {
        if (other !== link) other.classList.add('is-dimmed');
      });
    });
    link.addEventListener('pointerleave', () => {
      menuLinks.forEach((other) => other.classList.remove('is-dimmed'));
    });
  });

  /* =========================================================================
     BUILD VIEW 1: HOME INFINITE HORIZONTAL STRIP (3x = 24 cards)
     ========================================================================= */
  const homeStripViewport = document.getElementById('homeStripViewport');
  const homeStripTrack = document.getElementById('homeStripTrack');

  const tripleProjects = [...PROJECTS, ...PROJECTS, ...PROJECTS];
  homeStripTrack.innerHTML = tripleProjects
    .map(
      (p, idx) => `
      <button type="button" class="strip-card" data-open-slug="${p.slug}" data-cursor-pill="View project" data-strip-index="${idx}" aria-label="Open ${p.title} case study">
        <div class="strip-card-media" style="--card-h:${p.stripHeight};">
          <img src="${p.image}" alt="${p.title} — ${p.category}" data-gl-media data-gl-mode="strip" decoding="async" />
        </div>
        <div class="strip-card-caption">
          <div class="strip-card-meta">
            <h2 class="strip-card-title font-display">${p.title}</h2>
            <p class="strip-card-cat">${p.category}</p>
          </div>
        </div>
      </button>
    `
    )
    .join('');

  const stripCards = Array.from(homeStripTrack.querySelectorAll('.strip-card'));
  let stripOffset = 0;
  let stripVel = 0;
  let singleSetWidth = 0;
  let stripDragging = false;
  let stripDragMoved = false;
  let stripStartX = 0;
  let stripStartOffset = 0;
  let stripHovered = false;
  let stripRaf = 0;
  let currentRoute = '/';

  function measureStrip() {
    if (!stripCards.length) return;
    const cardW = stripCards[0].getBoundingClientRect().width;
    singleSetWidth = cardW * PROJECTS.length;
    if (stripOffset === 0 && singleSetWidth > 0) {
      stripOffset = singleSetWidth;
    }
    applyStripTransform();
  }

  function updateMobileActiveStripCard() {
    if (window.innerWidth > 767) return;
    const center = window.innerWidth * 0.5;
    let bestCard = null;
    let bestDist = Infinity;
    for (let i = 0; i < stripCards.length; i++) {
      const rect = stripCards[i].getBoundingClientRect();
      const dist = Math.abs(rect.left + rect.width * 0.5 - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestCard = stripCards[i];
      }
    }
    for (let i = 0; i < stripCards.length; i++) {
      stripCards[i].classList.toggle('is-mobile-active', stripCards[i] === bestCard);
    }
  }

  function applyStripTransform() {
    if (singleSetWidth <= 0) return;
    while (stripOffset >= singleSetWidth * 2) stripOffset -= singleSetWidth;
    while (stripOffset < singleSetWidth) stripOffset += singleSetWidth;
    homeStripTrack.style.transform = `translate3d(${-stripOffset.toFixed(2)}px, 0, 0)`;
    updateMobileActiveStripCard();
  }

  function stripLoop() {
    stripRaf = 0;
    if (currentRoute !== '/' || document.hidden) return;

    const autoDrift = !reducedMotion && !stripDragging && !stripHovered && !menuOpen && Math.abs(stripVel) < 0.25 ? 0.34 : 0;
    stripOffset += stripVel + autoDrift;
    stripVel *= 0.91;

    applyStripTransform();
    glStage.setVelocity(stripVel * 1.4, 0);
    if (glStage.renderNow) glStage.renderNow();

    if (!reducedMotion || Math.abs(stripVel) > 0.1 || stripDragging) {
      stripRaf = requestAnimationFrame(stripLoop);
    }
  }

  function startStripLoop() {
    if (!stripRaf && currentRoute === '/' && !document.hidden) {
      stripRaf = requestAnimationFrame(stripLoop);
    }
  }

  homeStripViewport.addEventListener('pointerenter', () => {
    stripHovered = true;
  });
  homeStripViewport.addEventListener('pointerleave', () => {
    stripHovered = false;
  });

  homeStripViewport.addEventListener('pointerdown', (e) => {
    stripDragging = true;
    stripDragMoved = false;
    stripStartX = e.clientX;
    stripStartOffset = stripOffset;
    homeStripViewport.classList.add('is-dragging');
    stripVel = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!stripDragging) return;
    const dx = e.clientX - stripStartX;
    if (Math.abs(dx) > 6) stripDragMoved = true;
    const nextOffset = stripStartOffset - dx;
    stripVel = (nextOffset - stripOffset) * 0.45;
    stripOffset = nextOffset;
    applyStripTransform();
    glStage.setVelocity(stripVel * 1.6, 0);
  });

  window.addEventListener('pointerup', () => {
    if (!stripDragging) return;
    stripDragging = false;
    homeStripViewport.classList.remove('is-dragging');
    startStripLoop();
  });

  homeStripTrack.addEventListener('click', (e) => {
    if (stripDragMoved) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const card = e.target.closest('[data-open-slug]');
    if (card) {
      navigateTo(`/works/${card.getAttribute('data-open-slug')}`);
    }
  });

  /* =========================================================================
     BUILD VIEW 2: WORKS RADIAL ARC INDEX
     ========================================================================= */
  const worksStage = document.getElementById('worksStage');
  const worksFilmstrip = document.getElementById('worksFilmstrip');
  const worksArcList = document.getElementById('worksArcList');
  const worksPreviewStack = document.getElementById('worksPreviewStack');
  const worksPreviewPeekImg = document.getElementById('worksPreviewPeekImg');
  const worksPreviewBtn = document.getElementById('worksPreviewBtn');

  worksPreviewStack.innerHTML = PROJECTS.map(
    (p, i) => `
      <img
        src="${p.image}"
        alt="${p.title} — ${p.category}"
        class="works-preview-img ${i === 0 ? 'is-active' : ''}"
        data-preview-index="${i}"
        data-gl-media
        data-gl-mode="preview"
      />
    `
  ).join('');

  worksFilmstrip.innerHTML = PROJECTS.map(
    (p, i) => `
      <button type="button" class="filmstrip-thumb ${i === 0 ? 'is-active' : ''}" data-index="${i}" aria-label="Focus ${p.title}">
        <img src="${p.image}" alt="" loading="lazy" />
      </button>
    `
  ).join('');

  worksArcList.innerHTML = PROJECTS.map(
    (p, i) => `
      <button type="button" class="arc-item ${i === 0 ? 'is-active' : ''}" data-index="${i}" data-slug="${p.slug}">
        <span class="arc-item-num tabular-nums">(${p.id})</span>
        <span class="arc-item-title font-display">${p.title}</span>
      </button>
    `
  ).join('');

  const previewImgs = Array.from(worksPreviewStack.querySelectorAll('.works-preview-img'));
  const filmThumbs = Array.from(worksFilmstrip.querySelectorAll('.filmstrip-thumb'));
  const arcItems = Array.from(worksArcList.querySelectorAll('.arc-item'));

  let worksTargetIndex = 0;
  let worksCurIndex = 0;
  let worksActiveInt = 0;
  let worksRaf = 0;
  let worksDragStartY = 0;
  let worksDragging = false;

  function wrapDelta(idx, cur, total) {
    let d = idx - cur;
    const half = total * 0.5;
    while (d > half) d -= total;
    while (d < -half) d += total;
    return d;
  }

  function renderWorksArc() {
    worksRaf = 0;
    const prev = worksCurIndex;
    worksCurIndex += (worksTargetIndex - worksCurIndex) * 0.14;
    const vel = (worksCurIndex - prev) * 180;

    const total = PROJECTS.length;
    const isMobile = window.innerWidth < 1024;
    const normActive = ((Math.round(worksCurIndex) % total) + total) % total;

    if (normActive !== worksActiveInt) {
      worksActiveInt = normActive;
      previewImgs.forEach((img, idx) => img.classList.toggle('is-active', idx === normActive));
      filmThumbs.forEach((el, idx) => el.classList.toggle('is-active', idx === normActive));
      arcItems.forEach((el, idx) => el.classList.toggle('is-active', idx === normActive));
      const nextP = PROJECTS[(normActive + 1) % total];
      worksPreviewPeekImg.src = nextP.image;
      glStage.wake();
    }

    for (let i = 0; i < total; i++) {
      const d = wrapDelta(i, worksCurIndex, total);
      const absD = Math.abs(d);

      // Right radial arc list
      const itemY = d * (isMobile ? 38 : 66);
      const itemX = isMobile ? absD * 5 : Math.max(0, 118 - absD * absD * 18);
      const itemAlpha = Math.max(0.22, 1 - absD * 0.22);
      arcItems[i].style.transform = `translate3d(${itemX.toFixed(1)}px, ${itemY.toFixed(1)}px, 0) translateY(-50%)`;
      arcItems[i].style.opacity = itemAlpha.toFixed(2);

      // Left filmstrip bow
      if (!isMobile) {
        const fY = d * 64;
        const fX = Math.min(28, absD * absD * 3.5);
        const fScale = i === normActive ? 1.18 : Math.max(0.84, 1 - absD * 0.05);
        filmThumbs[i].style.transform = `translate3d(${fX.toFixed(1)}px, ${fY.toFixed(1)}px, 0) translateY(-50%) scale(${fScale.toFixed(2)})`;
        filmThumbs[i].style.opacity = Math.max(0.35, 1 - absD * 0.2).toFixed(2);
      }
    }

    glStage.setVelocity(0, vel);

    if (currentRoute === '/works' && Math.abs(worksTargetIndex - worksCurIndex) > 0.002) {
      worksRaf = requestAnimationFrame(renderWorksArc);
    }
  }

  function wakeWorks() {
    if (!worksRaf && currentRoute === '/works') {
      worksRaf = requestAnimationFrame(renderWorksArc);
    }
  }

  worksArcList.addEventListener('click', (e) => {
    const item = e.target.closest('.arc-item');
    if (!item) return;
    const idx = Number(item.getAttribute('data-index'));
    if (idx === worksActiveInt) {
      navigateTo(`/works/${item.getAttribute('data-slug')}`);
    } else {
      const delta = wrapDelta(idx, worksTargetIndex, PROJECTS.length);
      worksTargetIndex += delta;
      wakeWorks();
    }
  });

  worksFilmstrip.addEventListener('click', (e) => {
    const thumb = e.target.closest('.filmstrip-thumb');
    if (!thumb) return;
    const idx = Number(thumb.getAttribute('data-index'));
    const delta = wrapDelta(idx, worksTargetIndex, PROJECTS.length);
    worksTargetIndex += delta;
    wakeWorks();
  });

  worksPreviewBtn.addEventListener('click', () => {
    navigateTo(`/works/${PROJECTS[worksActiveInt].slug}`);
  });

  worksStage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    worksDragging = true;
    worksDragStartY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (!worksDragging || currentRoute !== '/works') return;
    const dy = worksDragStartY - e.clientY;
    worksDragStartY = e.clientY;
    worksTargetIndex += dy / 120;
    wakeWorks();
  });

  window.addEventListener('pointerup', () => {
    worksDragging = false;
  });

  /* =========================================================================
     BUILD VIEW 3: CASE STUDY POPULATOR + DYNAMIC GROUND INTERPOLATION
     ========================================================================= */
  const caseStickyBar = document.getElementById('caseStickyBar');
  const caseStickyTitle = document.getElementById('caseStickyTitle');
  const caseStickyCat = document.getElementById('caseStickyCat');
  const caseHeroImg = document.getElementById('caseHeroImg');
  const caseHeroTitle = document.getElementById('caseHeroTitle');
  const caseHeroCat = document.getElementById('caseHeroCat');
  const caseYear = document.getElementById('caseYear');
  const caseRole = document.getElementById('caseRole');
  const caseStack = document.getElementById('caseStack');
  const caseIndex = document.getElementById('caseIndex');
  const caseSummary = document.getElementById('caseSummary');
  const caseDescription = document.getElementById('caseDescription');
  const caseDetailImgA = document.getElementById('caseDetailImgA');
  const caseDetailImgB = document.getElementById('caseDetailImgB');
  const caseWideImg = document.getElementById('caseWideImg');
  const caseChallenge = document.getElementById('caseChallenge');
  const caseApproach = document.getElementById('caseApproach');
  const caseHighlights = document.getElementById('caseHighlights');
  const caseNextBtn = document.getElementById('caseNextBtn');
  const caseNextImg = document.getElementById('caseNextImg');
  const caseNextTitle = document.getElementById('caseNextTitle');
  const caseNextCat = document.getElementById('caseNextCat');
  const caseBody = document.getElementById('caseBody');

  let activeProject = PROJECTS[0];

  function populateCaseStudy(slug) {
    const idx = Math.max(0, PROJECTS.findIndex((p) => p.slug === slug));
    const p = PROJECTS[idx];
    const next = PROJECTS[(idx + 1) % PROJECTS.length];
    activeProject = p;

    caseHeroImg.src = p.image;
    caseHeroImg.alt = `${p.title} hero artwork`;
    caseHeroTitle.textContent = p.title;
    caseHeroCat.textContent = p.category;
    caseStickyTitle.textContent = p.title;
    caseStickyCat.textContent = p.category;

    caseYear.textContent = p.year;
    caseRole.textContent = p.role;
    caseStack.textContent = p.stack;
    caseIndex.textContent = `(${p.id}) / (00${PROJECTS.length})`;
    caseSummary.textContent = p.summary;
    caseDescription.textContent = p.description;

    caseDetailImgA.src = p.detailImages[0] || p.image;
    caseDetailImgA.alt = `${p.title} detail plate one`;
    caseDetailImgB.src = p.detailImages[1] || p.image;
    caseDetailImgB.alt = `${p.title} detail plate two`;
    caseWideImg.src = p.image;
    caseWideImg.alt = `${p.title} wide overview`;

    caseChallenge.textContent = p.challenge;
    caseApproach.textContent = p.approach;
    caseHighlights.innerHTML = p.highlights.map((h) => `<li>${h}</li>`).join('');

    caseNextImg.src = next.image;
    caseNextImg.alt = `${next.title} preview`;
    caseNextTitle.textContent = next.title;
    caseNextCat.textContent = next.category;
    caseNextBtn.setAttribute('data-next-slug', next.slug);

    // Background painted on #app-surface behind WebGL canvas; keep caseBody transparent
    caseBody.style.backgroundColor = 'transparent';
    caseBody.style.color = p.galleryInk;
    document.title = `${p.title} — Akmal Ghanim Portfolio V2`;
  }

  caseNextBtn.addEventListener('click', () => {
    const slug = caseNextBtn.getAttribute('data-next-slug');
    if (slug) navigateTo(`/works/${slug}`);
  });

  /* =========================================================================
     BUILD VIEW 4: ABOUT CAPABILITIES & CURVED-HAIRLINE SELECTED 08 TABLE
     ========================================================================= */
  const aboutCapabilities = document.getElementById('aboutCapabilities');
  aboutCapabilities.innerHTML = DATA.capabilities
    .map(
      (cap) => `
      <div>
        <h2 class="cap-col-title font-display">${cap.title}</h2>
        <ul class="cap-list">
          ${cap.items.map((item) => `<li>${item}</li>`).join('')}
        </ul>
      </div>
    `
    )
    .join('');

  const highlightsTable = document.getElementById('highlightsTable');
  highlightsTable.innerHTML = DATA.highlights
    .map(
      (row) => `
      <button type="button" class="highlight-row-btn" data-open-slug="${row.slug}" data-cursor-pill="Open case">
        <div class="highlight-row-grid">
          <span class="tabular-nums">${row.year}</span>
          <strong>${row.project}</strong>
          <span class="highlight-row-discipline">${row.discipline}</span>
          <span class="highlight-row-tag">${row.tag}</span>
        </div>
        <svg class="curved-divider" viewBox="0 0 1200 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,10 Q600,10 1200,10" />
        </svg>
      </button>
    `
    )
    .join('');

  const curvedPaths = Array.from(highlightsTable.querySelectorAll('.curved-divider path'));
  let lineBend = 0;
  let lineBendTarget = 0;
  let lineHoverIndex = -1;
  let lineRaf = 0;

  function renderCurvedLines() {
    lineRaf = 0;
    lineBend += (lineBendTarget - lineBend) * 0.16;
    lineBendTarget *= 0.85;

    for (let i = 0; i < curvedPaths.length; i++) {
      const hoverDip = i === lineHoverIndex ? 14 : 0;
      const cy = 10 + Math.max(-18, Math.min(18, lineBend + hoverDip));
      curvedPaths[i].setAttribute('d', `M0,10 Q600,${cy.toFixed(1)} 1200,10`);
    }

    if (Math.abs(lineBend) > 0.12 || Math.abs(lineBendTarget) > 0.12 || lineHoverIndex !== -1) {
      lineRaf = requestAnimationFrame(renderCurvedLines);
    }
  }

  highlightsTable.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-slug]');
    if (btn) navigateTo(`/works/${btn.getAttribute('data-open-slug')}`);
  });

  const highlightButtons = Array.from(highlightsTable.querySelectorAll('.highlight-row-btn'));
  highlightButtons.forEach((btn, idx) => {
    btn.addEventListener('pointerenter', () => {
      lineHoverIndex = idx;
      if (!lineRaf && !reducedMotion) lineRaf = requestAnimationFrame(renderCurvedLines);
    });
    btn.addEventListener('pointerleave', () => {
      if (lineHoverIndex === idx) lineHoverIndex = -1;
      if (!lineRaf && !reducedMotion) lineRaf = requestAnimationFrame(renderCurvedLines);
    });
  });

  /* Manifesto inline plate subtle scroll parallax */
  const parallaxPlates = Array.from(document.querySelectorAll('[data-parallax]'));

  /* =========================================================================
     VIEW 5: CONTACT EMAIL COPY & BRIEF FORM
     ========================================================================= */
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const copyEmailText = document.getElementById('copyEmailText');
  const copyEmailStatus = document.getElementById('copyEmailStatus');

  copyEmailBtn.addEventListener('click', async () => {
    const email = copyEmailBtn.getAttribute('data-email');
    try {
      await navigator.clipboard.writeText(email);
      copyEmailStatus.textContent = 'Copied to clipboard';
      scrambleText(copyEmailText, 'COPIED TO CLIPBOARD', 340);
      playTone(720, 0.08, 0.035, 'triangle');
      window.setTimeout(() => {
        copyEmailText.textContent = email;
        copyEmailStatus.textContent = 'Click email to copy';
      }, 2200);
    } catch (_err) {
      copyEmailStatus.textContent = `Copy manually: ${email}`;
    }
  });

  const briefForm = document.getElementById('briefForm');
  const briefStatus = document.getElementById('briefStatus');

  briefForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('briefName').value.trim();
    const email = document.getElementById('briefEmail').value.trim();
    const scope = document.getElementById('briefScope').value;
    const message = document.getElementById('briefMessage').value.trim();

    if (!email || !email.includes('@') || !message) {
      briefStatus.textContent = 'Please provide a valid email address and a brief note about your project.';
      return;
    }

    const subject = encodeURIComponent(`${scope} — ${name || 'New Inquiry'}`);
    const body = encodeURIComponent(`From: ${name || 'Studio Guest'} (${email})\nScope: ${scope}\n\n${message}`);
    const mailtoHref = `mailto:${DATA.brand.email}?subject=${subject}&body=${body}`;

    briefStatus.innerHTML = `Brief ready (this static site stores nothing on a server). <a href="${mailtoHref}" style="text-decoration:underline;font-weight:600;">Open pre-filled email draft &rarr;</a>`;
    playTone(580, 0.09, 0.035, 'triangle');
  });

  /* =========================================================================
     GLOBAL WHEEL & SCROLL HANDLERS
     ========================================================================= */
  let lastScrollY = window.scrollY;

  window.addEventListener(
    'wheel',
    (e) => {
      if (menuOpen) return;
      if (currentRoute === '/') {
        stripVel += e.deltaY * 0.24 + e.deltaX * 0.24;
        stripVel = Math.max(-54, Math.min(54, stripVel));
        startStripLoop();
      } else if (currentRoute === '/works') {
        worksTargetIndex += e.deltaY * 0.0042;
        wakeWorks();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;

      if (currentRoute.startsWith('/works/') && currentRoute !== '/works') {
        glStage.setVelocity(0, dy * 1.1);
        const showSticky = y > window.innerHeight * 0.72;
        caseStickyBar.classList.toggle('is-visible', showSticky);

        const nextTop = document.getElementById('caseNextSection').getBoundingClientRect().top;
        if (y > window.innerHeight * 0.55 && nextTop > window.innerHeight * 0.45) {
          appSurface.style.backgroundColor = activeProject.galleryBg;
          htmlEl.style.setProperty('--hud-ink', activeProject.galleryInk);
        } else {
          appSurface.style.backgroundColor = '#ECECE4';
          htmlEl.style.setProperty('--hud-ink', '#0A0A0A');
        }
      } else if (currentRoute === '/about' && !reducedMotion) {
        const highlightsTop = document.getElementById('aboutHighlightsSection').getBoundingClientRect().top;
        htmlEl.style.setProperty('--hud-ink', highlightsTop < 72 ? '#0A0A0A' : '#F7F7F2');
        lineBendTarget = Math.max(-18, Math.min(18, dy * 0.55));
        if (!lineRaf) lineRaf = requestAnimationFrame(renderCurvedLines);
        for (let i = 0; i < parallaxPlates.length; i++) {
          const el = parallaxPlates[i];
          const rect = el.getBoundingClientRect();
          const factor = parseFloat(el.getAttribute('data-parallax')) || 0;
          const offset = (rect.top - window.innerHeight * 0.5) * factor * -0.18;
          el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
        }
      }
    },
    { passive: true }
  );

  /* =========================================================================
     5-VIEW HASH ROUTER WITH #D9FF4D CURVED CURTAIN TRANSITION
     ========================================================================= */
  let isTransitioning = false;

  function routeLabelFor(route) {
    if (route === '/') return 'AKMAL';
    if (route === '/works') return 'WORKS';
    if (route === '/about') return 'ABOUT';
    if (route === '/contact') return "LET'S TALK";
    if (route.startsWith('/works/')) {
      const slug = route.replace('/works/', '');
      const found = PROJECTS.find((p) => p.slug === slug);
      return found ? found.title : 'CASE STUDY';
    }
    return 'AKMAL';
  }

  function applyRoute(route) {
    currentRoute = route;
    Object.values(views).forEach((v) => v.classList.remove('is-active'));
    caseStickyBar.classList.remove('is-visible');
    setCursorPill(null);
    setMenuOpen(false);

    const isLocked = route === '/' || route === '/works';
    htmlEl.classList.toggle('is-locked', isLocked);
    bodyEl.classList.toggle('is-locked', isLocked);
    bodyEl.classList.toggle('is-scrolling-route', !isLocked);

    if (route === '/') {
      views.home.classList.add('is-active');
      appSurface.style.backgroundColor = '#ECECE4';
      appSurface.style.color = '#0A0A0A';
      htmlEl.style.setProperty('--hud-ink', '#0A0A0A');
      document.title = 'Akmal Ghanim — Digital Experience Portfolio V2';
      window.setTimeout(() => {
        measureStrip();
        startStripLoop();
        scrambleText(document.getElementById('homeLabel'), DATA.brand.legalName, 520);
      }, 40);
    } else if (route === '/works') {
      views.works.classList.add('is-active');
      appSurface.style.backgroundColor = '#ECECE4';
      appSurface.style.color = '#0A0A0A';
      htmlEl.style.setProperty('--hud-ink', '#0A0A0A');
      document.title = 'Works — Akmal Ghanim Portfolio V2';
      wakeWorks();
    } else if (route.startsWith('/works/')) {
      const slug = route.replace('/works/', '');
      populateCaseStudy(slug);
      views.case.classList.add('is-active');
      appSurface.style.backgroundColor = '#ECECE4';
      appSurface.style.color = '#0A0A0A';
      htmlEl.style.setProperty('--hud-ink', '#0A0A0A');
      window.scrollTo({ top: 0, behavior: 'auto' });
      lastScrollY = 0;
    } else if (route === '/about') {
      views.about.classList.add('is-active');
      appSurface.style.backgroundColor = '#0A0A0A';
      appSurface.style.color = '#F7F7F2';
      htmlEl.style.setProperty('--hud-ink', '#F7F7F2');
      document.title = 'About — Akmal Ghanim Portfolio V2';
      window.scrollTo({ top: 0, behavior: 'auto' });
      lastScrollY = 0;
    } else if (route === '/contact') {
      views.contact.classList.add('is-active');
      appSurface.style.backgroundColor = '#ECECE4';
      appSurface.style.color = '#0A0A0A';
      htmlEl.style.setProperty('--hud-ink', '#0A0A0A');
      document.title = "Let's Talk — Akmal Ghanim Portfolio V2";
      window.scrollTo({ top: 0, behavior: 'auto' });
      lastScrollY = 0;
    } else {
      applyRoute('/');
      return;
    }

    // Update active nav link
    menuLinks.forEach((link) => {
      const target = link.getAttribute('data-route');
      const isCurrent = target === route || (target === '/works' && route.startsWith('/works/'));
      if (isCurrent) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    glStage.refreshTargets();
  }

  function navigateTo(route, skipCurtain = false) {
    const cleanRoute = route || '/';
    if (window.location.hash !== `#${cleanRoute}`) {
      window.location.hash = `#${cleanRoute}`;
      if (skipCurtain) applyRoute(cleanRoute);
      return;
    }
    if (skipCurtain) {
      applyRoute(cleanRoute);
      return;
    }
    triggerCurtainTransition(cleanRoute);
  }

  function triggerCurtainTransition(route) {
    if (reducedMotion || isTransitioning) {
      applyRoute(route);
      return;
    }
    isTransitioning = true;
    curtainLabel.textContent = routeLabelFor(route);
    curtain.style.transition = 'none';
    curtain.style.transform = 'translate3d(0, 118%, 0)';
    curtain.offsetHeight; // reflow

    playTone(190, 0.22, 0.03, 'sine');
    curtain.style.transition = 'transform 360ms cubic-bezier(0.76, 0, 0.24, 1)';
    curtain.style.transform = 'translate3d(0, 0%, 0)';

    window.setTimeout(() => {
      curtain.classList.add('show-label');
      applyRoute(route);
    }, 290);

    window.setTimeout(() => {
      curtain.classList.remove('show-label');
      curtain.style.transition = 'transform 400ms cubic-bezier(0.76, 0, 0.24, 1)';
      curtain.style.transform = 'translate3d(0, -118%, 0)';
    }, 520);

    window.setTimeout(() => {
      isTransitioning = false;
    }, 940);
  }

  function routeFromHash() {
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw || raw === '') return '/';
    return raw.startsWith('/') ? raw : `/${raw}`;
  }

  window.addEventListener('hashchange', () => {
    const next = routeFromHash();
    if (next !== currentRoute) {
      triggerCurtainTransition(next);
    }
  });

  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[data-route]');
    if (!anchor) return;
    e.preventDefault();
    const target = anchor.getAttribute('data-route');
    if (target === currentRoute) {
      setMenuOpen(false);
      return;
    }
    navigateTo(target);
  });

  /* Keyboard shortcuts */
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) {
      setMenuOpen(false);
      menuToggleBtn.focus();
    } else if (currentRoute === '/works') {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        worksTargetIndex += 1;
        wakeWorks();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        worksTargetIndex -= 1;
        wakeWorks();
      }
    } else if (currentRoute === '/') {
      if (e.key === 'ArrowRight') {
        stripVel += 18;
        startStripLoop();
      } else if (e.key === 'ArrowLeft') {
        stripVel -= 18;
        startStripLoop();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (currentRoute === '/') measureStrip();
    if (currentRoute === '/works') wakeWorks();
  }, { passive: true });

  /* =========================================================================
     PRELOADER (000 -> 100) + INITIAL BOOT
     ========================================================================= */
  const initialRoute = routeFromHash();
  applyRoute(initialRoute);

  if (reducedMotion || initialRoute !== '/') {
    preloader.classList.add('is-done');
    measureStrip();
    startStripLoop();
  } else {
    let val = 0;
    const totalMs = 620;
    const start = performance.now();

    function stepPreloader(now) {
      const p = Math.min(1, (now - start) / totalMs);
      const eased = 1 - Math.pow(1 - p, 3);
      val = Math.floor(eased * 100);
      preloaderCounter.textContent = String(val).padStart(3, '0');
      if (p < 1) {
        requestAnimationFrame(stepPreloader);
      } else {
        preloaderCounter.textContent = '100';
        // Sweep chartreuse curtain up over preloader then reveal hero
        curtainLabel.textContent = 'AKMAL';
        curtain.style.transition = 'none';
        curtain.style.transform = 'translate3d(0, 118%, 0)';
        curtain.offsetHeight;
        curtain.style.transition = 'transform 340ms cubic-bezier(0.76, 0, 0.24, 1)';
        curtain.style.transform = 'translate3d(0, 0%, 0)';

        window.setTimeout(() => {
          preloader.classList.add('is-done');
          measureStrip();
          startStripLoop();
          glStage.refreshTargets();
          curtain.style.transition = 'transform 400ms cubic-bezier(0.76, 0, 0.24, 1)';
          curtain.style.transform = 'translate3d(0, -118%, 0)';
          scrambleText(document.getElementById('homeLabel'), DATA.brand.legalName, 520);
        }, 300);
      }
    }
    requestAnimationFrame(stepPreloader);
  }

  /* Cleanup on page unload */
  window.addEventListener('pagehide', () => {
    window.clearInterval(clockInterval);
    if (stripRaf) cancelAnimationFrame(stripRaf);
    if (worksRaf) cancelAnimationFrame(worksRaf);
    if (pushRaf) cancelAnimationFrame(pushRaf);
    if (cursorRaf) cancelAnimationFrame(cursorRaf);
    if (lineRaf) cancelAnimationFrame(lineRaf);
    glStage.dispose();
  });
});
