/**
 * NOCTIS — Site Configuration
 * Tune section heights, chapter ranges, frame counts, paths, callouts, and lineup data here.
 * No build step required; edit this file and reload the browser.
 */

window.NOCTIS_CONFIG = {
  // Viewport breakpoint for switching to -mobile frame sets
  mobileBreakpoint: 768,

  // Smoothing & preloader tuning
  scrollytelling: {
    lerp: 0.15,              // Frame catch-up smoothing factor in rAF loop
    preloadHeroFirst: 24,    // Initial hero frames decoded before revealing page (plus sparse keyframes)
    preloadStride: 2,        // Load every Nth frame across the timeline first for low-RAM responsiveness
    loaderConcurrency: 3,    // Gentle parallel decode concurrency so scrolling never stalls
    cursorLerp: 0.18,        // Custom headlight cursor follow factor
    grainFps: 8,             // Film-grain random shift rate (frames per second)
    grainOpacity: 0.036,     // Fixed noise overlay opacity (3–4%)
    hoverDebounceMs: 80,     // Lineup accordion hover debounce
  },

  // Pinned section scroll heights
  sections: {
    heroHeight: '600vh',
    dismantleHeight: '350vh',
  },

  // Frame sequences (output from Step 1 WebP conversion)
  frames: {
    hero: {
      count: 479,
      desktopPath: 'assets/frames/hero/frame_',
      mobilePath: 'assets/frames/hero-mobile/frame_',
      extension: '.webp',
      padLength: 4,
      startIndex: 1,
      // Static fractions used when prefers-reduced-motion is active
      reducedStops: [
        { fraction: 0.0, label: '01 / 04', title: 'NOCTIS', text: 'The city is asleep.' },
        { fraction: 0.35, label: '02 / 04', title: "It doesn't need the city's light.", text: '' },
        { fraction: 0.65, label: '03 / 04', title: 'It brings its own.', text: '' },
        { fraction: 1.0, label: '04 / 04', title: 'GT-E', text: '0–100 KM/H 3.1S · 640 KM RANGE · DUAL MOTOR' },
      ],
    },
    dismantle: {
      count: 192,
      desktopPath: 'assets/frames/dismantle/frame_',
      mobilePath: 'assets/frames/dismantle-mobile/frame_',
      extension: '.webp',
      padLength: 4,
      startIndex: 1,
      // Static fractions used when prefers-reduced-motion is active
      reducedStops: [
        { fraction: 0.0, label: 'ASSEMBLED', title: 'Look closer.', text: 'Carbon composite grand tourer architecture.' },
        { fraction: 1.0, label: 'DISMANTLED', title: 'Every part revealed.', text: 'Built around a single line of light.' },
      ],
    },
  },

  // Hero chapter scroll ranges (progress 0..1)
  hero: {
    maxSpeedKmh: 118,
    maxDistanceKm: 4.2,
    fadeOutStart: 0.95,      // Last 5% of hero scroll fades canvas to solid black
    chapters: [
      { id: 0, code: '01/04', start: 0.00, peakStart: 0.00, peakEnd: 0.09, end: 0.14 },
      { id: 1, code: '02/04', start: 0.22, peakStart: 0.26, peakEnd: 0.36, end: 0.40 },
      { id: 2, code: '03/04', start: 0.50, peakStart: 0.54, peakEnd: 0.64, end: 0.68 },
      { id: 3, code: '04/04', start: 0.80, peakStart: 0.84, peakEnd: 1.00, end: 1.00 },
    ],
  },

  // Dismantle callouts — fade in sequentially after 70% progress
  // x / y are percentage coordinates relative to the sticky stage (landscape)
  dismantle: {
    calloutsStart: 0.70,
    calloutsEnd: 0.96,
    callouts: [
      {
        id: 'body',
        label: 'BODY',
        text: 'Carbon composite monocoque',
        x: '56%',
        y: '14%',
        dir: 'up',
        align: 'left',
        stem: 48,
      },
      {
        id: 'battery',
        label: 'BATTERY',
        text: '110 kWh structural pack',
        x: '58%',
        y: '71%',
        dir: 'down',
        align: 'center',
        stem: 68,
      },
      {
        id: 'drive',
        label: 'DRIVE',
        text: 'Dual axial-flux motors, 680 kW',
        x: '77%',
        y: '64%',
        dir: 'down',
        align: 'right',
        stem: 112,
      },
      {
        id: 'light',
        label: 'LIGHT',
        text: 'Single-line LED signature',
        x: '14%',
        y: '43.5%',
        dir: 'up',
        align: 'left',
        stem: 84,
      },
    ],
  },

  // Lineup models (Section 4 accordion)
  // NOTE: Image generation returned HTTP 503 capacity unavailable during build,
  // so every model currently uses the first dismantle frame as placeholder.
  // Once generated, save right-facing 1600px WebPs to assets/cars/<id>.webp
  // and update each `image` path below (plus set closedObjectPosition to '82% 56%').
  lineup: {
    defaultOpenId: 'gt-e',
    usingPlaceholder: true,
    models: [
      {
        id: 'gt-e',
        number: '01',
        name: 'GT-E',
        tagline: 'The grand tourer.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/gt-e.webp
        alt: 'NOCTIS GT-E electric grand tourer coupe in matte graphite',
        closedObjectPosition: '18% 48%',
        specs: {
          range: '640 KM',
          zeroToHundred: '3.1 S',
          power: '680 KW',
        },
        swatches: [
          { name: 'Matte Graphite', color: '#26292F' },
          { name: 'Asphalt Black', color: '#0E1014' },
          { name: 'Cold Slate', color: '#4B525C' },
          { name: 'Bone White', color: '#EDEAE4' },
        ],
      },
      {
        id: 's',
        number: '02',
        name: 'S',
        tagline: 'Four doors, no compromise.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/s.webp
        alt: 'NOCTIS S electric four-door sport sedan in satin bone white',
        closedObjectPosition: '18% 48%',
        specs: {
          range: '600 KM',
          zeroToHundred: '3.6 S',
          power: '520 KW',
        },
        swatches: [
          { name: 'Satin Bone', color: '#EDEAE4' },
          { name: 'Graphite', color: '#26292F' },
          { name: 'Obsidian', color: '#111317' },
          { name: 'Fog Silver', color: '#8A8F98' },
        ],
      },
      {
        id: 'x',
        number: '03',
        name: 'X',
        tagline: 'Higher, never heavier.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/x.webp
        alt: 'NOCTIS X electric coupe-SUV in midnight blue',
        closedObjectPosition: '18% 48%',
        specs: {
          range: '560 KM',
          zeroToHundred: '4.2 S',
          power: '480 KW',
        },
        swatches: [
          { name: 'Midnight Blue', color: '#152238' },
          { name: 'Matte Graphite', color: '#26292F' },
          { name: 'Bone White', color: '#EDEAE4' },
          { name: 'Deep Moss', color: '#1F2A26' },
        ],
      },
      {
        id: 'r',
        number: '04',
        name: 'R',
        tagline: 'Built for the track.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/r.webp
        alt: 'NOCTIS R two-seat electric track coupe in satin black with red accents',
        closedObjectPosition: '18% 48%',
        specs: {
          range: '420 KM',
          zeroToHundred: '2.4 S',
          power: '900 KW',
        },
        swatches: [
          { name: 'Satin Black / Red', color: '#0E0F12' },
          { name: 'Taillight Red', color: '#E1251B' },
          { name: 'Graphite', color: '#26292F' },
          { name: 'Xenon Silver', color: '#B7C6DA' },
        ],
      },
      {
        id: 'one',
        number: '05',
        name: 'ONE',
        tagline: 'The future, early.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/one.webp
        alt: 'NOCTIS ONE electric concept hypercar in liquid silver',
        closedObjectPosition: '18% 48%',
        specs: {
          range: 'CONCEPT',
          zeroToHundred: 'CONCEPT',
          power: 'CONCEPT',
        },
        swatches: [
          { name: 'Liquid Silver', color: '#C5C9CF' },
          { name: 'Asphalt', color: '#0D0F13' },
          { name: 'Xenon Tint', color: '#CFE3FF' },
          { name: 'Bone', color: '#EDEAE4' },
        ],
      },
    ],
  },
};
