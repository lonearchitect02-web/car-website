/**
 * NOCTIS — Main Scrollytelling & Interaction Engine (Performance-Optimized)
 * Plain vanilla JavaScript, zero dependencies.
 */

(function () {
  'use strict';

  const CONFIG = window.NOCTIS_CONFIG;
  if (!CONFIG) return;

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------
  const clamp = (val, min, max) => (val < min ? min : val > max ? max : val);
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad = (num, len) => String(num).padStart(len, '0');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  function isMobileViewport() {
    return window.innerWidth < CONFIG.mobileBreakpoint;
  }

  function frameUrl(seqCfg, indexOneBased, mobile) {
    const base = mobile ? seqCfg.mobilePath : seqCfg.desktopPath;
    return `${base}${pad(indexOneBased, seqCfg.padLength)}${seqCfg.extension}`;
  }

  // Apply configurable pinned section heights
  document.documentElement.style.setProperty('--hero-height', CONFIG.sections.heroHeight);
  document.documentElement.style.setProperty('--dismantle-height', CONFIG.sections.dismantleHeight);

  // Track active scrolling so background grain/decodes yield during wheel flicks
  let isActivelyScrolling = false;
  let scrollIdleTimer = null;
  function markScrolling() {
    isActivelyScrolling = true;
    if (scrollIdleTimer) window.clearTimeout(scrollIdleTimer);
    scrollIdleTimer = window.setTimeout(() => {
      isActivelyScrolling = false;
    }, 120);
  }

  // ---------------------------------------------------------------------------
  // Film Grain Overlay (compact 128x128 tile, paused during active scroll)
  // ---------------------------------------------------------------------------
  function initFilmGrain() {
    const el = document.getElementById('filmGrain');
    if (!el || prefersReducedMotion) return;

    const size = 128;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const ctx = tile.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    el.style.opacity = String(CONFIG.scrollytelling.grainOpacity);
    el.style.backgroundImage = `url(${tile.toDataURL('image/png')})`;

    const intervalMs = Math.round(1000 / CONFIG.scrollytelling.grainFps);
    window.setInterval(() => {
      if (document.hidden || isActivelyScrolling) return;
      const ox = ((Math.random() - 0.5) * 24) | 0;
      const oy = ((Math.random() - 0.5) * 24) | 0;
      el.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    }, intervalMs);
  }

  // ---------------------------------------------------------------------------
  // Custom Cursor ("the headlight", desktop fine pointer only, sleeps when idle)
  // ---------------------------------------------------------------------------
  function initCursor() {
    const cursor = document.getElementById('cursor');
    const labelEl = document.getElementById('cursorLabel');
    if (!cursor || !labelEl || !hasFinePointer || prefersReducedMotion) return;

    let mouseX = -100;
    let mouseY = -100;
    let posX = -100;
    let posY = -100;
    let activated = false;
    let rafRunning = false;
    let lastLabel = '';
    let lastIsBar = false;
    let downTimer = null;

    const getInteractiveLabel = (target) => {
      if (!target || !target.closest) return null;

      const slideTrigger = target.closest('.slide__trigger');
      if (slideTrigger) {
        const slide = slideTrigger.closest('.slide');
        return slide && slide.classList.contains('is-open') ? 'CONFIGURE' : 'OPEN';
      }

      const explicit = target.closest('[data-cursor]');
      if (explicit) return explicit.getAttribute('data-cursor') || 'VIEW';

      const anchor = target.closest('a, button');
      if (anchor) return 'VIEW';

      return null;
    };

    const tickCursor = () => {
      posX = lerp(posX, mouseX, CONFIG.scrollytelling.cursorLerp);
      posY = lerp(posY, mouseY, CONFIG.scrollytelling.cursorLerp);
      cursor.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0)`;

      if (Math.abs(mouseX - posX) > 0.15 || Math.abs(mouseY - posY) > 0.15) {
        window.requestAnimationFrame(tickCursor);
      } else {
        rafRunning = false;
      }
    };

    window.addEventListener('pointermove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!activated) {
        activated = true;
        posX = mouseX;
        posY = mouseY;
        cursor.classList.add('is-active');
      }

      const label = getInteractiveLabel(e.target);
      const isBar = Boolean(label);
      if (isBar !== lastIsBar) {
        lastIsBar = isBar;
        cursor.classList.toggle('is-bar', isBar);
      }
      const nextLabel = label || '';
      if (nextLabel !== lastLabel) {
        lastLabel = nextLabel;
        labelEl.textContent = nextLabel;
      }

      if (!rafRunning) {
        rafRunning = true;
        window.requestAnimationFrame(tickCursor);
      }
    }, { passive: true });

    window.addEventListener('pointerdown', () => {
      cursor.classList.add('is-down');
      if (downTimer) window.clearTimeout(downTimer);
      downTimer = window.setTimeout(() => cursor.classList.remove('is-down'), 120);
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      cursor.classList.remove('is-active');
      activated = false;
    });
  }

  // ---------------------------------------------------------------------------
  // Navigation hide-on-scroll-down / show-on-scroll-up
  // ---------------------------------------------------------------------------
  function initNav() {
    const nav = document.getElementById('siteNav');
    if (!nav) return;

    let lastY = window.scrollY;
    let hidden = false;

    return (y) => {
      const shouldHide = y >= 48 && y > lastY + 4;
      const shouldShow = y < 48 || y < lastY - 1;
      if (shouldHide && !hidden) {
        hidden = true;
        nav.classList.add('is-hidden');
      } else if (shouldShow && hidden) {
        hidden = false;
        nav.classList.remove('is-hidden');
      }
      lastY = y;
    };
  }

  // ---------------------------------------------------------------------------
  // Reveal Observers (headings & subtle labels outside pinned sections)
  // ---------------------------------------------------------------------------
  function initReveals() {
    const targets = document.querySelectorAll('[data-reveal], [data-line-reveal]');
    if (!targets.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Sequence Loader & High-FPS Canvas Renderer
  // ---------------------------------------------------------------------------
  class SequencePlayer {
    constructor(canvas, sectionEl, progressFillEl, seqCfg) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.sectionEl = sectionEl;
      this.progressFillEl = progressFillEl;
      this.cfg = seqCfg;
      this.count = seqCfg.count;
      this.mobile = isMobileViewport();

      // Cap canvas pixel density to the frame's native width so 2x Retina displays
      // don't waste 4-9x GPU fill-rate upscaling a 1280x720 or 960x540 video frame.
      this.nativeMaxWidth = this.mobile ? 960 : 1280;

      this.images = new Array(this.count).fill(null);
      this.ready = new Uint8Array(this.count);
      this.loading = new Uint8Array(this.count);

      this.sectionTop = 0;
      this.scrollable = 1;
      this.progress = -1;
      this.lastRenderedProgress = -1;
      this.targetFrame = 0;
      this.currentFrameFloat = 0;
      this.lastDrawnIndex = -1;
      this.needsRedraw = true;

      this.width = 0;
      this.height = 0;
      this.resize();
    }

    measure() {
      const rect = this.sectionEl.getBoundingClientRect();
      this.sectionTop = rect.top + window.scrollY;
      this.scrollable = Math.max(1, this.sectionEl.offsetHeight - window.innerHeight);
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));

      // Keep crisp resolution without exceeding the video frame's native width
      const maxScale = Math.max(1, this.nativeMaxWidth / cssW);
      const scale = Math.min(dpr, maxScale);
      const bufW = Math.round(cssW * scale);
      const bufH = Math.round(cssH * scale);

      if (cssW !== this.width || cssH !== this.height || this.canvas.width !== bufW || this.canvas.height !== bufH) {
        this.width = cssW;
        this.height = cssH;
        this.canvas.width = bufW;
        this.canvas.height = bufH;
        this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'low';
        this.needsRedraw = true;
      }

      this.measure();
    }

    loadFrame(zeroIndex) {
      if (zeroIndex < 0 || zeroIndex >= this.count) return Promise.resolve();
      if (this.ready[zeroIndex] || this.loading[zeroIndex]) return Promise.resolve();

      this.loading[zeroIndex] = 1;
      const img = new Image();
      img.decoding = 'async';
      img.src = frameUrl(this.cfg, zeroIndex + this.cfg.startIndex, this.mobile);
      this.images[zeroIndex] = img;

      return new Promise((resolve) => {
        const markReady = () => {
          this.ready[zeroIndex] = 1;
          if (this.lastDrawnIndex === -1 || Math.abs(zeroIndex - this.targetFrame) <= 2) {
            this.needsRedraw = true;
            if (typeof window.__noctisWake === 'function') window.__noctisWake();
          }
          resolve();
        };

        if (typeof img.decode === 'function') {
          img.decode().then(markReady).catch(() => {
            if (img.complete && img.naturalWidth > 0) {
              markReady();
            } else {
              img.addEventListener('load', markReady, { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            }
          });
        } else {
          img.addEventListener('load', markReady, { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        }
      });
    }

    async preloadList(indices, concurrency, onProgress, yieldDuringScroll) {
      const queue = indices.filter((i) => i >= 0 && i < this.count && !this.ready[i] && !this.loading[i]);
      if (!queue.length) {
        if (onProgress) onProgress(1, 1, 1);
        return;
      }
      const total = queue.length;
      let completed = 0;
      let ptr = 0;

      const waitIdle = () =>
        new Promise((resolve) => {
          if (!yieldDuringScroll || !isActivelyScrolling) {
            resolve();
            return;
          }
          window.setTimeout(resolve, 45);
        });

      const worker = async () => {
        while (ptr < total) {
          if (yieldDuringScroll) await waitIdle();
          const idx = queue[ptr++];
          await this.loadFrame(idx);
          completed++;
          if (onProgress) onProgress(completed / total, completed, total);
        }
      };

      const workers = [];
      for (let i = 0; i < Math.min(concurrency, total); i++) {
        workers.push(worker());
      }
      await Promise.all(workers);
    }

    findNearestLoaded(targetIdx) {
      if (this.ready[targetIdx]) return targetIdx;
      for (let offset = 1; offset < this.count; offset++) {
        const lo = targetIdx - offset;
        const hi = targetIdx + offset;
        if (lo >= 0 && this.ready[lo]) return lo;
        if (hi < this.count && this.ready[hi]) return hi;
      }
      return -1;
    }

    updateTargetFromScroll(scrollY) {
      const p = clamp((scrollY - this.sectionTop) / this.scrollable, 0, 1);
      this.progress = p;
      this.targetFrame = Math.round(p * (this.count - 1));

      if (Math.abs(p - this.lastRenderedProgress) > 0.0004) {
        this.lastRenderedProgress = p;
        if (this.progressFillEl) {
          this.progressFillEl.style.transform = `scaleX(${p.toFixed(4)})`;
        }
      }

      // If the user scrubs to an unloaded frame, prioritize fetching it immediately
      if (!this.ready[this.targetFrame] && !this.loading[this.targetFrame]) {
        this.loadFrame(this.targetFrame);
      }

      return p;
    }

    step(lerpFactor) {
      const diff = this.targetFrame - this.currentFrameFloat;
      if (Math.abs(diff) < 0.025) {
        this.currentFrameFloat = this.targetFrame;
      } else {
        this.currentFrameFloat += diff * lerpFactor;
      }

      const desired = Math.round(this.currentFrameFloat);
      if (desired !== this.lastDrawnIndex || this.needsRedraw) {
        const loadedIdx = this.findNearestLoaded(desired);
        if (loadedIdx !== -1 && (loadedIdx !== this.lastDrawnIndex || this.needsRedraw)) {
          this.drawImage(this.images[loadedIdx]);
          this.lastDrawnIndex = loadedIdx;
          this.needsRedraw = false;
        }
      }

      return Math.abs(this.targetFrame - this.currentFrameFloat) >= 0.025 || this.needsRedraw;
    }

    drawImage(img) {
      if (!img || !img.naturalWidth || !img.naturalHeight) return;
      const cw = this.width;
      const ch = this.height;
      const ctx = this.ctx;

      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = cw / ch;
      const isPortrait = ch > cw;

      let dw, dh, dx, dy;
      if (isPortrait) {
        ctx.fillStyle = '#07080A';
        ctx.fillRect(0, 0, cw, ch);
        if (imgRatio > canvasRatio) {
          dw = cw;
          dh = cw / imgRatio;
        } else {
          dh = ch;
          dw = ch * imgRatio;
        }
      } else {
        // Cover-fit fills entire canvas, no clear Rect needed
        if (imgRatio > canvasRatio) {
          dh = ch;
          dw = ch * imgRatio;
        } else {
          dw = cw;
          dh = cw / imgRatio;
        }
      }

      dx = (cw - dw) * 0.5;
      dy = (ch - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  }

  // ---------------------------------------------------------------------------
  // Build Dismantle Callouts from config.js
  // ---------------------------------------------------------------------------
  function buildCallouts() {
    const container = document.getElementById('dismantleCallouts');
    if (!container) return [];

    container.innerHTML = '';
    return CONFIG.dismantle.callouts.map((c) => {
      const el = document.createElement('div');
      el.className = 'callout';
      el.dataset.dir = c.dir || 'up';
      el.dataset.align = c.align || 'left';
      el.style.setProperty('--x', c.x);
      el.style.setProperty('--y', c.y);
      el.style.setProperty('--stem', `${c.stem || 64}px`);

      el.innerHTML = `
        <span class="callout__dot" aria-hidden="true"></span>
        <span class="callout__stem" aria-hidden="true"></span>
        <div class="callout__copy">
          <span class="callout__label mono-type">${c.label}</span>
          <span class="callout__text">${c.text}</span>
        </div>
      `;
      container.appendChild(el);
      return el;
    });
  }

  // ---------------------------------------------------------------------------
  // Build Reduced-Motion Static Fallbacks
  // ---------------------------------------------------------------------------
  function buildReducedFrames() {
    const heroBox = document.getElementById('heroReduced');
    const disBox = document.getElementById('dismantleReduced');
    const mobile = isMobileViewport();

    if (heroBox) {
      heroBox.innerHTML = CONFIG.frames.hero.reducedStops
        .map((stop) => {
          const idx = Math.round(stop.fraction * (CONFIG.frames.hero.count - 1)) + CONFIG.frames.hero.startIndex;
          const src = frameUrl(CONFIG.frames.hero, idx, mobile);
          return `
            <article class="reduced-frame">
              <img src="${src}" alt="NOCTIS GT-E ${stop.title}" loading="lazy" />
              <div class="reduced-frame__caption">
                <p class="section-label mono-type">${stop.label}</p>
                <h2 class="display-type" style="font-size: clamp(32px, 5vw, 68px); margin-bottom: 10px;">${stop.title}</h2>
                ${stop.text ? `<p class="mono-type" style="color: var(--fog);">${stop.text}</p>` : ''}
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (disBox) {
      disBox.innerHTML = CONFIG.frames.dismantle.reducedStops
        .map((stop) => {
          const idx = Math.round(stop.fraction * (CONFIG.frames.dismantle.count - 1)) + CONFIG.frames.dismantle.startIndex;
          const src = frameUrl(CONFIG.frames.dismantle, idx, mobile);
          return `
            <article class="reduced-frame">
              <img src="${src}" alt="NOCTIS GT-E ${stop.label.toLowerCase()}" loading="lazy" />
              <div class="reduced-frame__caption">
                <p class="section-label mono-type">${stop.label}</p>
                <h2 class="display-type" style="font-size: clamp(28px, 4vw, 56px); margin-bottom: 8px;">${stop.title}</h2>
                <p style="color: var(--fog); max-width: 48ch;">${stop.text}</p>
              </div>
            </article>
          `;
        })
        .join('');
    }
  }

  // ---------------------------------------------------------------------------
  // Statement Section: Word-by-word Scroll Opacity (cached geometry + values)
  // ---------------------------------------------------------------------------
  function initStatement() {
    const section = document.getElementById('statement');
    const heading = document.getElementById('statementText');
    if (!section || !heading) return { measure: () => {}, update: () => {} };

    const words = heading.textContent.trim().split(/\s+/);
    heading.innerHTML = words
      .map((w) => `<span class="statement__word">${w}</span>`)
      .join(' ');
    const wordEls = Array.from(heading.querySelectorAll('.statement__word'));
    const lastOpacities = new Float32Array(wordEls.length).fill(-1);

    if (prefersReducedMotion) {
      wordEls.forEach((el) => { el.style.opacity = '1'; });
      return { measure: () => {}, update: () => {} };
    }

    let sectionTop = 0;
    let vh = window.innerHeight;
    const measure = () => {
      sectionTop = section.getBoundingClientRect().top + window.scrollY;
      vh = window.innerHeight;
    };
    measure();

    const update = (scrollY) => {
      const topInView = sectionTop - scrollY;
      // Quick skip when completely outside viewport
      if (topInView > vh * 1.1 || topInView < -vh * 1.4) return;

      const start = vh * 0.85;
      const end = vh * 0.15;
      const p = clamp((start - topInView) / Math.max(1, start - end), 0, 1);

      const n = wordEls.length;
      const span = 1 / n;
      for (let i = 0; i < n; i++) {
        const wStart = i * span * 0.78;
        const wEnd = wStart + span * 1.9;
        const t = clamp((p - wStart) / Math.max(0.01, wEnd - wStart), 0, 1);
        const op = Math.round((0.15 + 0.85 * t) * 100) / 100;
        if (op !== lastOpacities[i]) {
          lastOpacities[i] = op;
          wordEls[i].style.opacity = String(op);
        }
      }
    };

    return { measure, update };
  }

  // ---------------------------------------------------------------------------
  // Hero Chapter Transitions & Telemetry HUD (diff-cached DOM updates)
  // ---------------------------------------------------------------------------
  function createHeroOverlayController() {
    const chapterEls = Array.from(document.querySelectorAll('.hero-chapter'));
    const hudChapter = document.getElementById('hudChapter');
    const hudSpeed = document.getElementById('hudSpeed');
    const hudDistance = document.getElementById('hudDistance');
    const heroCanvas = document.getElementById('heroCanvas');
    const chapters = CONFIG.hero.chapters;

    let lastSpeed = '';
    let lastDist = '';
    let lastChapter = '';
    let lastFade = -1;
    const lastOp = new Float32Array(chapterEls.length).fill(-1);
    const lastVis = new Uint8Array(chapterEls.length);

    const computeChapterOpacity = (p, c) => {
      if (p < c.start || p > c.end) return 0;
      if (p >= c.peakStart && p <= c.peakEnd) return 1;
      if (p < c.peakStart) {
        return clamp((p - c.start) / Math.max(0.001, c.peakStart - c.start), 0, 1);
      }
      return clamp((c.end - p) / Math.max(0.001, c.end - c.peakEnd), 0, 1);
    };

    return (p) => {
      if (hudSpeed) {
        const speedStr = pad(Math.round(clamp(p / 0.92, 0, 1) * CONFIG.hero.maxSpeedKmh), 3);
        if (speedStr !== lastSpeed) {
          lastSpeed = speedStr;
          hudSpeed.textContent = speedStr;
        }
      }
      if (hudDistance) {
        const distStr = (clamp(p, 0, 1) * CONFIG.hero.maxDistanceKm).toFixed(1);
        if (distStr !== lastDist) {
          lastDist = distStr;
          hudDistance.textContent = distStr;
        }
      }

      let activeCode = chapters[0].code;
      for (let i = 0; i < chapters.length; i++) {
        if (p >= chapters[i].start - 0.04) activeCode = chapters[i].code;
      }
      if (hudChapter && activeCode !== lastChapter) {
        lastChapter = activeCode;
        hudChapter.textContent = activeCode;
      }

      for (let idx = 0; idx < chapterEls.length; idx++) {
        const cfg = chapters[idx];
        if (!cfg) continue;
        const op = Math.round(computeChapterOpacity(p, cfg) * 100) / 100;
        if (op !== lastOp[idx]) {
          lastOp[idx] = op;
          chapterEls[idx].style.opacity = String(op);
        }
        const visible = op > 0.08 ? 1 : 0;
        if (visible !== lastVis[idx]) {
          lastVis[idx] = visible;
          chapterEls[idx].classList.toggle('is-revealed', visible === 1);
          if (idx === 3) chapterEls[idx].classList.toggle('is-interactive', visible === 1);
        }
      }

      if (heroCanvas) {
        const fadeStart = CONFIG.hero.fadeOutStart;
        const fadeOp = p <= fadeStart ? 1 : Math.round((1 - clamp((p - fadeStart) / Math.max(0.001, 1 - fadeStart), 0, 1)) * 100) / 100;
        if (fadeOp !== lastFade) {
          lastFade = fadeOp;
          heroCanvas.style.opacity = String(fadeOp);
        }
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Dismantle Title & Callout Controller (diff-cached DOM updates)
  // ---------------------------------------------------------------------------
  function createDismantleOverlayController(calloutEls) {
    const titleEl = document.getElementById('dismantleTitle');
    const start = CONFIG.dismantle.calloutsStart;
    const end = CONFIG.dismantle.calloutsEnd;
    const count = calloutEls.length;
    const step = (end - start) / Math.max(1, count);

    let titleRevealed = false;
    const lastOp = new Float32Array(count).fill(-1);
    const lastVis = new Uint8Array(count);

    return (p) => {
      const showTitle = p > 0.02;
      if (titleEl && showTitle !== titleRevealed) {
        titleRevealed = showTitle;
        titleEl.classList.toggle('is-revealed', showTitle);
      }

      for (let i = 0; i < count; i++) {
        const cStart = start + i * step * 0.8;
        const cEnd = cStart + step * 0.9;
        const op = Math.round(clamp((p - cStart) / Math.max(0.001, cEnd - cStart), 0, 1) * 100) / 100;
        if (op !== lastOp[i]) {
          lastOp[i] = op;
          calloutEls[i].style.opacity = String(op);
        }
        const vis = op > 0.25 ? 1 : 0;
        if (vis !== lastVis[i]) {
          lastVis[i] = vis;
          calloutEls[i].classList.toggle('is-visible', vis === 1);
        }
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Section 4 — Lineup Accordion
  // ---------------------------------------------------------------------------
  function initLineup(openReserveModal) {
    const section = document.getElementById('lineup');
    const accordion = document.getElementById('lineupAccordion');
    if (!section || !accordion) return;

    const models = CONFIG.lineup.models;
    let activeId = CONFIG.lineup.defaultOpenId || models[0].id;
    let hoverTimer = null;

    accordion.innerHTML = models
      .map((m, idx) => {
        const isOpen = m.id === activeId;
        const swatchesHtml = m.swatches
          .map(
            (s, si) => `
              <button
                type="button"
                class="swatch${si === 0 ? ' is-active' : ''}"
                style="--swatch-color: ${s.color};"
                title="${s.name}"
                aria-label="${m.name} finish: ${s.name}"
                aria-pressed="${si === 0 ? 'true' : 'false'}"
                data-swatch-index="${si}"
                data-cursor="COLOR"
              ></button>
            `
          )
          .join('');

        return `
          <article
            class="slide${isOpen ? ' is-open' : ''}"
            data-model-id="${m.id}"
            style="transition-delay: 0s, ${(idx * 0.08).toFixed(2)}s, ${(idx * 0.08).toFixed(2)}s;"
          >
            <button
              type="button"
              class="slide__trigger"
              aria-expanded="${isOpen ? 'true' : 'false'}"
              aria-controls="slide-panel-${m.id}"
              aria-label="${m.number} ${m.name} — ${m.tagline}"
            ></button>

            <div class="slide__floor" aria-hidden="true"></div>

            <div class="slide__media">
              <img
                class="slide__img"
                src="${m.image}"
                alt="${m.alt}"
                loading="lazy"
                decoding="async"
                style="--closed-pos: ${m.closedObjectPosition || '82% 56%'};"
              />
            </div>

            <div class="slide__closed" aria-hidden="true">
              <span class="slide__index mono-type">${m.number}</span>
              <span class="slide__vertical-name mono-type">${m.name}</span>
            </div>

            <div class="slide__open" id="slide-panel-${m.id}">
              <div class="slide__top">
                <h3 class="slide__model display-type">${m.name}</h3>
                <span class="slide__open-num mono-type">${m.number} / 05</span>
              </div>

              <div class="slide__bottom">
                <p class="slide__tagline slide__stagger">${m.tagline}</p>

                <div class="slide__specs mono-type slide__stagger">
                  <div class="slide__spec">
                    <span class="slide__spec-label">RANGE</span>
                    <span class="slide__spec-val">${m.specs.range}</span>
                  </div>
                  <div class="slide__spec">
                    <span class="slide__spec-label">0&ndash;100 KM/H</span>
                    <span class="slide__spec-val">${m.specs.zeroToHundred}</span>
                  </div>
                  <div class="slide__spec">
                    <span class="slide__spec-label">POWER</span>
                    <span class="slide__spec-val">${m.specs.power}</span>
                  </div>
                </div>

                <div class="slide__controls slide__stagger">
                  <div class="slide__swatches" role="group" aria-label="${m.name} paint finishes">
                    ${swatchesHtml}
                  </div>
                  <button
                    type="button"
                    class="text-link mono-type slide__configure"
                    data-configure-model="${m.name}"
                    data-cursor="CONFIGURE"
                  >
                    <span>Configure</span>
                    <span class="text-link__arrow" aria-hidden="true">&rarr;</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    const slides = Array.from(accordion.querySelectorAll('.slide'));
    const triggers = Array.from(accordion.querySelectorAll('.slide__trigger'));

    const syncImgPositions = () => {
      slides.forEach((slide) => {
        const img = slide.querySelector('.slide__img');
        if (!img) return;
        const isOpen = slide.classList.contains('is-open');
        img.style.objectPosition = isOpen ? '50% 50%' : img.style.getPropertyValue('--closed-pos');
      });
    };
    syncImgPositions();

    const setActive = (nextId, triggerDriveIn = true) => {
      if (nextId === activeId) return;
      activeId = nextId;

      slides.forEach((slide) => {
        const id = slide.dataset.modelId;
        const isOpen = id === activeId;
        const trig = slide.querySelector('.slide__trigger');
        slide.classList.toggle('is-open', isOpen);
        if (trig) trig.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

        if (isOpen && triggerDriveIn && !prefersReducedMotion) {
          slide.classList.add('is-entering');
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              slide.classList.remove('is-entering');
            });
          });
        }
      });

      syncImgPositions();
    };

    slides.forEach((slide, idx) => {
      const id = slide.dataset.modelId;
      const trig = slide.querySelector('.slide__trigger');

      if (hasFinePointer) {
        slide.addEventListener('pointerenter', () => {
          if (isMobileViewport()) return;
          if (hoverTimer) window.clearTimeout(hoverTimer);
          hoverTimer = window.setTimeout(() => setActive(id, true), CONFIG.scrollytelling.hoverDebounceMs);
        });
        slide.addEventListener('pointerleave', () => {
          if (hoverTimer) {
            window.clearTimeout(hoverTimer);
            hoverTimer = null;
          }
        });
      }

      if (trig) {
        trig.addEventListener('click', () => {
          if (activeId === id) {
            const model = models.find((m) => m.id === id);
            if (model) openReserveModal(model.name);
          } else {
            setActive(id, true);
          }
        });

        trig.addEventListener('focus', () => {
          setActive(id, false);
        });

        trig.addEventListener('keydown', (e) => {
          let nextIdx = -1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % slides.length;
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + slides.length) % slides.length;
          } else if (e.key === 'Home') {
            nextIdx = 0;
          } else if (e.key === 'End') {
            nextIdx = slides.length - 1;
          }
          if (nextIdx !== -1) {
            e.preventDefault();
            const targetTrig = triggers[nextIdx];
            setActive(slides[nextIdx].dataset.modelId, true);
            if (targetTrig) targetTrig.focus();
          }
        });
      }

      slide.querySelectorAll('.swatch').forEach((swatch) => {
        swatch.addEventListener('click', (e) => {
          e.stopPropagation();
          slide.querySelectorAll('.swatch').forEach((other) => {
            const active = other === swatch;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
        });
      });

      const cfgBtn = slide.querySelector('.slide__configure');
      if (cfgBtn) {
        cfgBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openReserveModal(cfgBtn.dataset.configureModel || 'GT-E');
        });
      }
    });

    document.querySelectorAll('[data-model-jump]').forEach((link) => {
      link.addEventListener('click', () => {
        const targetId = link.getAttribute('data-model-jump');
        if (targetId) setActive(targetId, true);
      });
    });

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      section.classList.add('is-in-view');
    } else {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              section.classList.add('is-in-view');
              window.setTimeout(() => {
                slides.forEach((s) => { s.style.transitionDelay = '0s'; });
              }, 1100);
              obs.unobserve(section);
            }
          });
        },
        { threshold: 0.15 }
      );
      obs.observe(section);
    }
  }

  // ---------------------------------------------------------------------------
  // Reservation Modal
  // ---------------------------------------------------------------------------
  function initModal() {
    const modal = document.getElementById('reserveModal');
    const closeBtn = document.getElementById('modalClose');
    const reserveTrigger = document.getElementById('reserveTrigger');
    const form = document.getElementById('reserveForm');
    const modelSelect = document.getElementById('modalModel');
    const emailInput = document.getElementById('modalEmail');
    const titleEl = document.getElementById('modalTitle');
    const successEl = document.getElementById('modalSuccess');
    const successText = document.getElementById('modalSuccessText');
    let lastFocus = null;

    if (!modal) return () => {};

    const open = (modelName = 'GT-E') => {
      lastFocus = document.activeElement;
      if (modelSelect) modelSelect.value = modelName;
      if (titleEl) titleEl.textContent = modelName;
      if (form) form.hidden = false;
      if (successEl) successEl.hidden = true;
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      window.setTimeout(() => { if (emailInput) emailInput.focus(); }, 40);
    };

    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    };

    if (reserveTrigger) reserveTrigger.addEventListener('click', () => open('GT-E'));
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (modelSelect && titleEl) {
      modelSelect.addEventListener('change', () => { titleEl.textContent = modelSelect.value; });
    }
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const selected = modelSelect ? modelSelect.value : 'GT-E';
        const email = emailInput ? emailInput.value.trim() : '';
        form.hidden = true;
        if (successEl) successEl.hidden = false;
        if (successText) {
          successText.textContent = `Interest recorded for the NOCTIS ${selected} under ${email}. No payment was collected.`;
        }
      });
    }

    return open;
  }

  // ---------------------------------------------------------------------------
  // Preloader Controller
  // ---------------------------------------------------------------------------
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    const bar = document.getElementById('preloaderBar');
    const pct = document.getElementById('preloaderPercent');

    return {
      setProgress(fraction) {
        const clamped = clamp(fraction, 0, 1);
        if (bar) bar.style.transform = `scaleX(${clamped.toFixed(4)})`;
        if (pct) pct.textContent = pad(Math.round(clamped * 100), 3);
      },
      finish() {
        this.setProgress(1);
        if (!preloader) {
          document.body.classList.remove('is-loading');
          return;
        }
        preloader.classList.add('is-flash');
        window.setTimeout(() => {
          preloader.classList.add('is-done');
          document.body.classList.remove('is-loading');
          window.setTimeout(() => { preloader.remove(); }, 900);
        }, 160);
      },
    };
  }

  // Helper: build stride-ordered index list (e.g. every 2nd frame first, then odd frames)
  function buildProgressiveIndices(total, stride) {
    const primary = [];
    const secondary = [];
    for (let i = 0; i < total; i++) {
      if (i % stride === 0) primary.push(i);
      else secondary.push(i);
    }
    return { primary, secondary };
  }

  // ---------------------------------------------------------------------------
  // Bootstrap
  // ---------------------------------------------------------------------------
  function boot() {
    initFilmGrain();
    initCursor();
    const updateNav = initNav() || (() => {});
    initReveals();

    const openReserveModal = initModal();
    initLineup(openReserveModal);
    const statement = initStatement();
    const preloader = initPreloader();

    if (prefersReducedMotion) {
      buildReducedFrames();
      buildCallouts();
      preloader.finish();
      return;
    }

    const heroCanvas = document.getElementById('heroCanvas');
    const heroSection = document.getElementById('hero');
    const heroFill = document.getElementById('heroProgressFill');

    const disCanvas = document.getElementById('dismantleCanvas');
    const disSection = document.getElementById('dismantle');
    const disFill = document.getElementById('dismantleProgressFill');

    const heroPlayer = new SequencePlayer(heroCanvas, heroSection, heroFill, CONFIG.frames.hero);
    const disPlayer = new SequencePlayer(disCanvas, disSection, disFill, CONFIG.frames.dismantle);

    const calloutEls = buildCallouts();
    const updateHeroOverlay = createHeroOverlayController();
    const updateDismantleOverlay = createDismantleOverlayController(calloutEls);

    // Demand-driven rAF loop: sleeps completely when scroll & inertia are settled!
    let rafActive = false;
    let lastScrollY = window.scrollY;

    const frameLoop = () => {
      const y = window.scrollY;
      updateNav(y);

      const hp = heroPlayer.updateTargetFromScroll(y);
      const heroMoving = heroPlayer.step(CONFIG.scrollytelling.lerp);
      updateHeroOverlay(hp);

      const dp = disPlayer.updateTargetFromScroll(y);
      const disMoving = disPlayer.step(CONFIG.scrollytelling.lerp);
      updateDismantleOverlay(dp);

      statement.update(y);

      if (heroMoving || disMoving || y !== lastScrollY) {
        lastScrollY = y;
        window.requestAnimationFrame(frameLoop);
      } else {
        rafActive = false;
      }
    };

    const wakeLoop = () => {
      if (!rafActive) {
        rafActive = true;
        window.requestAnimationFrame(frameLoop);
      }
    };
    window.__noctisWake = wakeLoop;

    window.addEventListener('scroll', () => {
      markScrolling();
      wakeLoop();
    }, { passive: true });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        heroPlayer.resize();
        disPlayer.resize();
        statement.measure();
        wakeLoop();
      }, 120);
    }, { passive: true });

    // Re-measure once fonts settle
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        heroPlayer.measure();
        disPlayer.measure();
        statement.measure();
        wakeLoop();
      });
    }

    wakeLoop();

    // Progressive staged preloading (fast reveal, low decode contention):
    // 1. Initial batch: hero frames 0..preloadHeroFirst + sparse keyframes across whole hero + dismantle[0]
    // 2. Yielding background pass A: every Nth frame (stride) across hero, then dismantle
    // 3. Yielding background pass B: fill in-between frames cleanly when idle
    const firstCount = Math.min(CONFIG.scrollytelling.preloadHeroFirst, heroPlayer.count);
    const stride = Math.max(1, CONFIG.scrollytelling.preloadStride || 2);
    const concurrency = CONFIG.scrollytelling.loaderConcurrency || 3;

    const initialHeroSet = new Set();
    for (let i = 0; i < firstCount; i++) initialHeroSet.add(i);
    for (let i = 0; i < heroPlayer.count; i += 16) initialHeroSet.add(i);
    initialHeroSet.add(heroPlayer.count - 1);

    const initialList = Array.from(initialHeroSet);
    const heroBatches = buildProgressiveIndices(heroPlayer.count, stride);
    const disBatches = buildProgressiveIndices(disPlayer.count, stride);

    Promise.all([
      disPlayer.loadFrame(0),
      heroPlayer.preloadList(initialList, Math.max(4, concurrency), (fraction) => {
        preloader.setProgress(fraction);
      }, false),
    ])
      .then(() => {
        heroPlayer.needsRedraw = true;
        disPlayer.needsRedraw = true;
        wakeLoop();
        preloader.finish();

        // Pass A: even/stride frames first (full smoothness across entire scroll range fast)
        return heroPlayer
          .preloadList(heroBatches.primary, concurrency, null, true)
          .then(() => disPlayer.preloadList(disBatches.primary, concurrency, null, true))
          // Pass B: fill odd frames gently while idle
          .then(() => heroPlayer.preloadList(heroBatches.secondary, 2, null, true))
          .then(() => disPlayer.preloadList(disBatches.secondary, 2, null, true));
      })
      .catch(() => {
        preloader.finish();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
