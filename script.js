import * as THREE from 'three';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGSAP = typeof window.gsap !== 'undefined';
const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';
const hasScramble = typeof window.ScrambleTextPlugin !== 'undefined';

if (hasGSAP && hasScrollTrigger) {
  window.gsap.registerPlugin(window.ScrollTrigger);
}
if (hasGSAP && hasScramble) {
  window.gsap.registerPlugin(window.ScrambleTextPlugin);
}

/* ============================================================================
   LENIS SMOOTH SCROLLING
   ============================================================================ */
let lenis = null;

function initLenis() {
  if (prefersReducedMotion || typeof window.Lenis === 'undefined') {
    return;
  }

  lenis = new window.Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.5,
  });

  if (hasScrollTrigger) {
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
}

function scrollToTarget(target, offset = 0) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;

  if (lenis) {
    lenis.scrollTo(el, { offset });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
}

/* ============================================================================
   SCRAMBLE TEXT HELPER (BINARY 0 & 1)
   ============================================================================ */
function scrambleBinary(el, duration = 0.85) {
  if (!el) return;
  const original = el.dataset.text || el.textContent.trim();
  if (!el.dataset.text) el.dataset.text = original;

  if (prefersReducedMotion || !hasGSAP || !hasScramble) {
    el.textContent = original;
    return;
  }

  window.gsap.killTweensOf(el);
  window.gsap.to(el, {
    duration,
    scrambleText: {
      text: original,
      chars: '01',
      revealDelay: 0.12,
      speed: 0.45,
    },
    ease: 'none',
  });
}

/* ============================================================================
   CINEMATIC LOADER
   ============================================================================ */
function initLoader(onComplete) {
  const loader = document.getElementById('loader');
  const percentEl = document.getElementById('loader-percent');
  const barsWrap = document.getElementById('loader-bars');
  const statusEl = document.getElementById('loader-status');

  if (!loader || !percentEl || !barsWrap) {
    document.body.classList.remove('is-loading');
    onComplete();
    return;
  }

  const totalBars = 25;
  const bars = [];
  for (let i = 0; i < totalBars; i += 1) {
    const bar = document.createElement('div');
    bar.className = 'loader__bar';
    barsWrap.appendChild(bar);
    bars.push(bar);
  }

  const statusStages = [
    'INITIALIZING GRAPHITE_BIOS...',
    'MOUNTING AIML_MODULES...',
    'CALIBRATING NEURAL_CORE...',
    'SYNTHESIZING 3D_SYNAPSES...',
    'SYSTEM READY // WELCOME',
  ];

  let finished = false;
  const finishLoader = () => {
    if (finished) return;
    finished = true;

    const release = () => {
      loader.style.display = 'none';
      document.body.classList.remove('is-loading');
      onComplete();
    };

    if (prefersReducedMotion || !hasGSAP) {
      loader.style.opacity = '0';
      setTimeout(release, 180);
      return;
    }

    window.gsap.to(loader, {
      scale: 0.94,
      opacity: 0,
      duration: 0.4,
      ease: 'power3.inOut',
      onComplete: release,
    });
  };

  if (prefersReducedMotion || !hasGSAP) {
    percentEl.textContent = '100';
    bars.forEach((b) => b.classList.add('is-lit'));
    if (statusEl) statusEl.textContent = statusStages[4];
    setTimeout(finishLoader, 200);
    return;
  }

  const progress = { value: 0 };
  window.gsap.to(progress, {
    value: 100,
    duration: 1.1,
    ease: 'power2.inOut',
    onUpdate: () => {
      const pct = Math.round(progress.value);
      percentEl.textContent = String(pct).padStart(3, '0');
      const litCount = Math.floor((pct / 100) * totalBars);
      bars.forEach((bar, idx) => {
        bar.classList.toggle('is-lit', idx < litCount);
      });
      if (statusEl) {
        const stageIdx = Math.min(
          statusStages.length - 1,
          Math.floor((pct / 100) * statusStages.length)
        );
        statusEl.textContent = statusStages[stageIdx];
      }
    },
    onComplete: () => {
      setTimeout(finishLoader, 80);
    },
  });

  // Failsafe so loader never traps the user
  setTimeout(finishLoader, 2600);
}

/* ============================================================================
   SHARED THREE.JS GLOW TEXTURE HELPER
   ============================================================================ */
function createGlowSpriteTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const grad = gctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 238, 220, 1)');
    grad.addColorStop(0.28, 'rgba(255, 138, 61, 0.95)');
    grad.addColorStop(0.65, 'rgba(74, 36, 16, 0.35)');
    grad.addColorStop(1, 'rgba(16, 16, 16, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
   HERO – 3D AI NEURAL NETWORK SPHERE & GSAP CORE ZOOM TRANSITION
   ============================================================================ */
function initHeroNeuralScene() {
  const hero = document.getElementById('home');
  const canvas = document.getElementById('hero-neural-canvas');
  const fallbackEl = document.getElementById('hero-neural-fallback');

  if (!hero || !canvas) {
    return {
      zoomIntoCore: (onDone) => onDone?.(),
      resetFromCore: () => {},
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.style.display = 'none';
    if (fallbackEl) fallbackEl.hidden = false;
    return {
      zoomIntoCore: (onDone) => onDone?.(),
      resetFromCore: () => {},
    };
  }

  if (fallbackEl) fallbackEl.hidden = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x101010, 0.065);

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
  const baseCamZ = 5.4;
  camera.position.set(0, 0, baseCamZ);

  const ambient = new THREE.AmbientLight(0xf2ede6, 0.3);
  scene.add(ambient);

  const coreLight = new THREE.PointLight(0xff8a3d, 5.2, 12);
  scene.add(coreLight);

  const rimDir = new THREE.DirectionalLight(0xff8a3d, 1.4);
  rimDir.position.set(-3, 2.5, 3);
  scene.add(rimDir);

  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  const updateHeroOffset = () => {
    const isDesktop = window.innerWidth > 900;
    heroGroup.position.x = isDesktop ? 0.92 : 0;
    heroGroup.position.y = isDesktop ? 0.08 : 0.35;
    heroGroup.scale.setScalar(isDesktop ? 1.0 : 0.78);
  };
  updateHeroOffset();

  // Central glowing core sphere + geodesic wireframe
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x2b1206,
    emissive: 0xff8a3d,
    emissiveIntensity: 0.95,
    roughness: 0.3,
    metalness: 0.45,
  });
  const coreSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), coreMat);
  heroGroup.add(coreSphere);

  const coreShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.58, 1),
    new THREE.MeshBasicMaterial({
      color: 0xff8a3d,
      wireframe: true,
      transparent: true,
      opacity: 0.52,
    })
  );
  heroGroup.add(coreShell);

  // Multiple rotating orbital rings
  const ringConfigs = [
    { r: 1.05, tube: 0.006, color: 0xff8a3d, opacity: 0.42, rx: 0.9, ry: 0.2, speed: 0.25 },
    { r: 1.58, tube: 0.005, color: 0xf2ede6, opacity: 0.22, rx: -0.65, ry: 0.85, speed: -0.18 },
    { r: 2.12, tube: 0.005, color: 0xff8a3d, opacity: 0.28, rx: 0.38, ry: -0.75, speed: 0.14 },
  ];
  const orbitalRings = ringConfigs.map((rc) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(rc.r, rc.tube, 8, 128),
      new THREE.MeshBasicMaterial({
        color: rc.color,
        transparent: true,
        opacity: rc.opacity,
      })
    );
    mesh.rotation.set(rc.rx, rc.ry, 0);
    heroGroup.add(mesh);
    return { mesh, speed: rc.speed };
  });

  // 210 interconnected neural nodes across 3 spherical shells
  const heroNodes = [];
  const heroLayers = [
    { count: 44, radius: 1.05 },
    { count: 76, radius: 1.58 },
    { count: 90, radius: 2.08 },
  ];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const nodePositions = [];

  heroLayers.forEach((layer, lIdx) => {
    for (let i = 0; i < layer.count; i += 1) {
      const y = 1 - (i / Math.max(1, layer.count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * (i + lIdx * 31);
      const jitter = 0.9 + ((i * 29 + lIdx * 11) % 19) * 0.01;
      const v = new THREE.Vector3(
        Math.cos(theta) * rAtY * layer.radius * jitter,
        y * layer.radius * jitter,
        Math.sin(theta) * rAtY * layer.radius * jitter
      );
      heroNodes.push(v);
      nodePositions.push(v.x, v.y, v.z);
    }
  });

  const glowSprite = createGlowSpriteTexture();
  const nodeGeom = new THREE.BufferGeometry();
  nodeGeom.setAttribute('position', new THREE.Float32BufferAttribute(nodePositions, 3));
  const nodePoints = new THREE.Points(
    nodeGeom,
    new THREE.PointsMaterial({
      size: 0.14,
      map: glowSprite,
      color: 0xff9d5c,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  heroGroup.add(nodePoints);

  // Fine neural connections between nearby nodes + core spokes
  const connPositions = [];
  const connColors = [];
  const cCore = new THREE.Color(0xff8a3d);
  const cDim = new THREE.Color(0x9a491c);
  const cHigh = new THREE.Color(0xf2ede6);

  for (let i = 0; i < 44; i += 2) {
    connPositions.push(0, 0, 0, heroNodes[i].x, heroNodes[i].y, heroNodes[i].z);
    connColors.push(cCore.r, cCore.g, cCore.b, cDim.r, cDim.g, cDim.b);
  }

  for (let i = 0; i < heroNodes.length; i += 1) {
    let links = 0;
    for (let j = i + 1; j < heroNodes.length; j += 1) {
      const d = heroNodes[i].distanceTo(heroNodes[j]);
      if (d < 0.72 && links < 4) {
        connPositions.push(
          heroNodes[i].x,
          heroNodes[i].y,
          heroNodes[i].z,
          heroNodes[j].x,
          heroNodes[j].y,
          heroNodes[j].z
        );
        const col = i % 7 === 0 ? cHigh : cCore;
        connColors.push(col.r * 0.55, col.g * 0.55, col.b * 0.55, cDim.r * 0.45, cDim.g * 0.45, cDim.b * 0.45);
        links += 1;
      }
    }
  }

  const connGeom = new THREE.BufferGeometry();
  connGeom.setAttribute('position', new THREE.Float32BufferAttribute(connPositions, 3));
  connGeom.setAttribute('color', new THREE.Float32BufferAttribute(connColors, 3));
  const connLines = new THREE.LineSegments(
    connGeom,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  heroGroup.add(connLines);

  // Ambient floating phosphor particles (300)
  const dustCount = 300;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustMeta = [];
  for (let i = 0; i < dustCount; i += 1) {
    const r = 0.7 + Math.random() * 2.4;
    const angle = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 3.4;
    dustMeta.push({ r, angle, y, speed: (0.15 + Math.random() * 0.35) * (i % 2 === 0 ? 1 : -1) });
    dustPositions[i * 3] = Math.cos(angle) * r;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = Math.sin(angle) * r;
  }
  const dustGeom = new THREE.BufferGeometry();
  dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustPoints = new THREE.Points(
    dustGeom,
    new THREE.PointsMaterial({
      size: 0.075,
      map: glowSprite,
      color: 0xff8a3d,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  heroGroup.add(dustPoints);

  // Mouse parallax + zoom state
  let pointerX = 0;
  let pointerY = 0;
  const zoomCtrl = { warp: 1 };

  hero.addEventListener('pointermove', (e) => {
    const rect = hero.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  });

  function resize() {
    const w = hero.clientWidth || window.innerWidth || 1;
    const h = hero.clientHeight || window.innerHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    updateHeroOffset();
  }
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    coreSphere.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06);
    coreShell.rotation.y += dt * 0.25 * zoomCtrl.warp;
    coreShell.rotation.x += dt * 0.14 * zoomCtrl.warp;

    orbitalRings.forEach((ring) => {
      ring.mesh.rotation.z += dt * ring.speed * zoomCtrl.warp;
    });

    const dAttr = dustGeom.attributes.position;
    for (let i = 0; i < dustCount; i += 1) {
      const m = dustMeta[i];
      m.angle += dt * m.speed * zoomCtrl.warp;
      dAttr.setXYZ(i, Math.cos(m.angle) * m.r, m.y, Math.sin(m.angle) * m.r);
    }
    dAttr.needsUpdate = true;

    const baseSpin = prefersReducedMotion ? 0 : t * 0.12;
    heroGroup.rotation.y += (baseSpin + pointerX * 0.22 - heroGroup.rotation.y) * 0.06;
    heroGroup.rotation.x += (0.1 + pointerY * 0.14 - heroGroup.rotation.x) * 0.06;

    renderer.render(scene, camera);
  }
  animate();

  function zoomIntoCore(onDone) {
    if (!hasGSAP || prefersReducedMotion) {
      onDone?.();
      return;
    }

    const glitchEl = document.getElementById('hero-glitch-overlay');
    const tl = window.gsap.timeline({
      onComplete: () => {
        onDone?.();
      },
    });

    tl.to(zoomCtrl, { warp: 6.5, duration: 0.9, ease: 'power2.in' }, 0)
      .to(
        camera.position,
        {
          x: heroGroup.position.x,
          y: heroGroup.position.y,
          z: 0.48,
          duration: 0.95,
          ease: 'power3.in',
        },
        0
      );

    if (glitchEl) {
      tl.to(glitchEl, { opacity: 0.85, duration: 0.12, ease: 'steps(2)' }, 0.55)
        .to(glitchEl, { opacity: 0.25, duration: 0.08, ease: 'steps(2)' }, 0.68)
        .to(glitchEl, { opacity: 0.95, duration: 0.14, ease: 'power2.in' }, 0.78)
        .to(glitchEl, { opacity: 0, duration: 0.45, ease: 'power2.out' }, 0.96);
    }
  }

  function resetFromCore() {
    const glitchEl = document.getElementById('hero-glitch-overlay');
    if (!hasGSAP || prefersReducedMotion) {
      camera.position.set(0, 0, baseCamZ);
      zoomCtrl.warp = 1;
      if (glitchEl) glitchEl.style.opacity = '0';
      return;
    }

    window.gsap.to(camera.position, {
      x: 0,
      y: 0,
      z: baseCamZ,
      duration: 0.85,
      ease: 'power3.out',
    });
    window.gsap.to(zoomCtrl, { warp: 1, duration: 0.8, ease: 'power2.out' });
    if (glitchEl) window.gsap.to(glitchEl, { opacity: 0, duration: 0.3 });
  }

  return { zoomIntoCore, resetFromCore };
}

/* ============================================================================
   HERO – INTERACTION, TYPING & NEURAL CORE ZOOM TRANSITION
   ============================================================================ */
function initHero(heroScene) {
  const hero = document.getElementById('home');
  const bootTypingEl = document.getElementById('hero-boot-typing');
  const exploreBtn = document.getElementById('explore-projects-btn');
  const aboutBtn = document.getElementById('about-me-btn');

  let hasEntered = false;
  let isTransitioning = false;

  const bootLines = [
    'AI_CORE: ONLINE · SIGNAL: STABLE',
    'SWATHI M // PORTFOLIO',
    'DEVELOPER_CHANNEL // 01',
    'READY: SWATHI M // AIML DEVELOPER',
  ];
  let lineIndex = 0;
  let charIndex = 0;
  let typingTimer = null;

  function runBootTyping() {
    if (!bootTypingEl) return;
    if (prefersReducedMotion) {
      bootTypingEl.textContent = bootLines[3];
      return;
    }

    const current = bootLines[lineIndex];
    bootTypingEl.textContent = current.slice(0, charIndex) + '_';
    if (charIndex < current.length) {
      charIndex += 1;
      typingTimer = setTimeout(runBootTyping, 36);
    } else {
      typingTimer = setTimeout(() => {
        lineIndex = (lineIndex + 1) % bootLines.length;
        charIndex = 0;
        runBootTyping();
      }, 2200);
    }
  }

  function revealHeroCopy() {
    document.querySelectorAll('.hero .scramble-binary').forEach((el, idx) => {
      setTimeout(() => scrambleBinary(el, 0.9), idx * 110);
    });
    runBootTyping();
  }

  function enterExperience() {
    if (isTransitioning) return;
    hasEntered = true;

    if (prefersReducedMotion) {
      scrollToTarget('#about');
      return;
    }

    isTransitioning = true;
    hero?.classList.add('is-diving');
    document.body.classList.add('is-transition-locked');
    if (lenis) lenis.stop();

    let settled = false;
    const finishZoom = () => {
      if (settled) return;
      settled = true;
      isTransitioning = false;
      document.body.classList.remove('is-transition-locked');
      if (lenis) lenis.start();
      scrollToTarget('#about');
      setTimeout(() => {
        hero?.classList.remove('is-diving');
        heroScene.resetFromCore();
      }, 650);
    };

    heroScene.zoomIntoCore(finishZoom);
    // Hard ceiling so scroll locking is always released
    setTimeout(finishZoom, 1800);
  }

  function playReturnTransition() {
    hasEntered = false;
    isTransitioning = false;
    hero?.classList.remove('is-diving');
    document.body.classList.remove('is-transition-locked');
    if (lenis) lenis.start();
    heroScene.resetFromCore();
  }

  aboutBtn?.addEventListener('click', enterExperience);
  exploreBtn?.addEventListener('click', () => {
    hasEntered = true;
    document.body.classList.remove('is-transition-locked');
    if (lenis) lenis.start();
    scrollToTarget('#projects', -60);
  });

  // Reversible return transition when scrolling back to the top
  let lastScrollY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (y > window.innerHeight * 0.55) {
        hasEntered = true;
      }
      if (lastScrollY > 120 && y <= 10 && hasEntered) {
        playReturnTransition();
      }
      lastScrollY = y;
    },
    { passive: true }
  );

  return {
    revealHeroCopy,
    playReturnTransition,
    clearTimers: () => clearTimeout(typingTimer),
  };
}

/* ============================================================================
   PERSISTENT 3D AI NEURAL NETWORK CORE (Three.js 0.169 Procedural)
   ============================================================================ */
function initNeuralCoreWorkstation() {
  const canvas = document.getElementById('neural-canvas');
  const stage = document.getElementById('three-stage');
  const fallbackEl = document.getElementById('neural-fallback');
  const fallbackTextEl = document.getElementById('neural-fallback-text');
  const screenTagEl = document.getElementById('stage-screen-tag');

  const PANEL_STATES = [
    {
      tag: 'PHASE_01 // CORE_GLOW',
      fallback: 'CORE ROTATION & GLOW',
      coreGlow: 1.0,
      connectionProgress: 0.22,
      particleFlow: 0.14,
      nodeActivation: 0.28,
      networkExpand: 0.0,
      rotSpeed: 0.22,
    },
    {
      tag: 'PHASE_02 // SYNAPSE_LINK',
      fallback: 'NEURAL CONNECTIONS ILLUMINATING',
      coreGlow: 1.25,
      connectionProgress: 0.92,
      particleFlow: 0.38,
      nodeActivation: 0.64,
      networkExpand: 0.35,
      rotSpeed: 0.32,
    },
    {
      tag: 'PHASE_03 // SIGNAL_FLOW',
      fallback: 'PARTICLES FLOWING AROUND CORE',
      coreGlow: 1.45,
      connectionProgress: 0.96,
      particleFlow: 1.0,
      nodeActivation: 0.84,
      networkExpand: 0.68,
      rotSpeed: 0.42,
    },
    {
      tag: 'PHASE_04 // FULL_NETWORK',
      fallback: 'ALL NODES ACTIVATED',
      coreGlow: 1.75,
      connectionProgress: 1.0,
      particleFlow: 1.0,
      nodeActivation: 1.0,
      networkExpand: 1.0,
      rotSpeed: 0.52,
    },
  ];

  // Smooth GSAP-tweened animation parameters
  const neuralState = {
    coreGlow: PANEL_STATES[0].coreGlow,
    connectionProgress: PANEL_STATES[0].connectionProgress,
    particleFlow: PANEL_STATES[0].particleFlow,
    nodeActivation: PANEL_STATES[0].nodeActivation,
    networkExpand: PANEL_STATES[0].networkExpand,
    rotSpeed: PANEL_STATES[0].rotSpeed,
  };

  let activePanelIndex = 0;

  function setPanelState(index) {
    const safeIdx = Math.max(0, Math.min(PANEL_STATES.length - 1, index));
    activePanelIndex = safeIdx;
    const cfg = PANEL_STATES[safeIdx];

    if (screenTagEl) screenTagEl.textContent = cfg.tag;
    if (fallbackTextEl) fallbackTextEl.textContent = cfg.fallback;

    if (hasGSAP && !prefersReducedMotion) {
      window.gsap.to(neuralState, {
        coreGlow: cfg.coreGlow,
        connectionProgress: cfg.connectionProgress,
        particleFlow: cfg.particleFlow,
        nodeActivation: cfg.nodeActivation,
        networkExpand: cfg.networkExpand,
        rotSpeed: cfg.rotSpeed,
        duration: 0.9,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    } else {
      Object.assign(neuralState, {
        coreGlow: cfg.coreGlow,
        connectionProgress: cfg.connectionProgress,
        particleFlow: cfg.particleFlow,
        nodeActivation: cfg.nodeActivation,
        networkExpand: cfg.networkExpand,
        rotSpeed: cfg.rotSpeed,
      });
    }
  }

  setPanelState(0);

  if (!canvas || !stage) {
    return { setPanelState, setScrollProgress: () => {} };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.style.display = 'none';
    if (fallbackEl) fallbackEl.hidden = false;
    return { setPanelState, setScrollProgress: () => {} };
  }

  if (fallbackEl) fallbackEl.hidden = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 4.95);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xf2ede6, 0.32);
  scene.add(ambientLight);

  const corePointLight = new THREE.PointLight(0xff8a3d, 4.2, 8);
  corePointLight.position.set(0, 0, 0);
  scene.add(corePointLight);

  const rimLight = new THREE.DirectionalLight(0xff8a3d, 1.35);
  rimLight.position.set(-2.5, 2.2, 2.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xf2ede6, 0.45);
  fillLight.position.set(2.5, -1.8, 1.5);
  scene.add(fillLight);

  const networkRoot = new THREE.Group();
  scene.add(networkRoot);

  // 1. Inner Neural Core (solid dark obsidian core + glowing phosphor wireframe shell)
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: 0x241208,
    emissive: 0xff8a3d,
    emissiveIntensity: 0.75,
    roughness: 0.35,
    metalness: 0.4,
  });
  const innerCoreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 2), innerCoreMat);
  networkRoot.add(innerCoreMesh);

  const coreWireMat = new THREE.MeshBasicMaterial({
    color: 0xff8a3d,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const coreWireMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.47, 1), coreWireMat);
  networkRoot.add(coreWireMesh);

  // Concentric orbital rings around the core
  const ringMatA = new THREE.MeshBasicMaterial({
    color: 0xff8a3d,
    transparent: true,
    opacity: 0.32,
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.005, 8, 96), ringMatA);
  ringA.rotation.x = Math.PI * 0.35;
  networkRoot.add(ringA);

  const ringMatB = new THREE.MeshBasicMaterial({
    color: 0xf2ede6,
    transparent: true,
    opacity: 0.16,
  });
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.004, 8, 112), ringMatB);
  ringB.rotation.y = Math.PI * 0.28;
  ringB.rotation.x = -Math.PI * 0.22;
  networkRoot.add(ringB);

  // 2. Procedurally Generated 3D Neural Nodes (3 spherical shells via golden spiral)
  const nodeData = [];
  const shellConfigs = [
    { count: 14, radius: 0.76, size: 0.042 },
    { count: 22, radius: 1.18, size: 0.038 },
    { count: 26, radius: 1.56, size: 0.034 },
  ];

  const nodeGeom = new THREE.SphereGeometry(1, 12, 12);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  shellConfigs.forEach((shell, layerIdx) => {
    for (let i = 0; i < shell.count; i += 1) {
      const y = 1 - (i / Math.max(1, shell.count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * (i + layerIdx * 17);
      const jitter = 0.92 + ((i * 37 + layerIdx * 13) % 17) * 0.01;
      const pos = new THREE.Vector3(
        Math.cos(theta) * rAtY * shell.radius * jitter,
        y * shell.radius * jitter,
        Math.sin(theta) * rAtY * shell.radius * jitter
      );

      const mat = new THREE.MeshStandardMaterial({
        color: 0x3b2112,
        emissive: 0xff8a3d,
        emissiveIntensity: 0.4,
        roughness: 0.3,
        metalness: 0.2,
      });

      const mesh = new THREE.Mesh(nodeGeom, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(shell.size);
      networkRoot.add(mesh);

      nodeData.push({
        mesh,
        mat,
        basePos: pos.clone(),
        baseSize: shell.size,
        layer: layerIdx,
        threshold: (layerIdx * 0.28) + (i / shell.count) * 0.22,
        phase: i * 0.7 + layerIdx * 1.4,
      });
    }
  });

  // 3. Synaptic Connections (Core -> Layer 0 -> Layer 1 -> Layer 2 + intra-layer links)
  const edges = [];
  // Connect core (0,0,0) to inner shell nodes
  for (let i = 0; i < nodeData.length; i += 1) {
    if (nodeData[i].layer === 0) {
      edges.push({
        a: new THREE.Vector3(0, 0, 0),
        b: nodeData[i].basePos,
        nodeAIdx: -1,
        nodeBIdx: i,
        order: i / 14,
      });
    }
  }
  // Connect nearby nodes across layers and within layers
  for (let i = 0; i < nodeData.length; i += 1) {
    let linksForNode = 0;
    for (let j = i + 1; j < nodeData.length; j += 1) {
      const dist = nodeData[i].basePos.distanceTo(nodeData[j].basePos);
      const maxDist = nodeData[i].layer === nodeData[j].layer ? 0.78 : 0.92;
      if (dist < maxDist && linksForNode < 4) {
        edges.push({
          a: nodeData[i].basePos,
          b: nodeData[j].basePos,
          nodeAIdx: i,
          nodeBIdx: j,
          order: Math.min(1, (nodeData[i].layer * 0.32) + (j / nodeData.length) * 0.65),
        });
        linksForNode += 1;
      }
    }
  }

  const linePositions = new Float32Array(edges.length * 6);
  const lineColors = new Float32Array(edges.length * 6);
  edges.forEach((edge, idx) => {
    linePositions[idx * 6 + 0] = edge.a.x;
    linePositions[idx * 6 + 1] = edge.a.y;
    linePositions[idx * 6 + 2] = edge.a.z;
    linePositions[idx * 6 + 3] = edge.b.x;
    linePositions[idx * 6 + 4] = edge.b.y;
    linePositions[idx * 6 + 5] = edge.b.z;
  });

  const lineGeom = new THREE.BufferGeometry();
  lineGeom.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeom.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lineSegments = new THREE.LineSegments(lineGeom, lineMat);
  networkRoot.add(lineSegments);

  // 4. Flowing Synaptic & Orbital Signal Particles
  const glowSprite = createGlowSpriteTexture();
  const streamCount = Math.min(140, edges.length);
  const orbitCount = 60;
  const totalParticles = streamCount + orbitCount;
  const particlePositions = new Float32Array(totalParticles * 3);
  const particleMeta = [];

  for (let i = 0; i < streamCount; i += 1) {
    particleMeta.push({
      kind: 'stream',
      edgeIdx: i % edges.length,
      t: Math.random(),
      speed: 0.25 + Math.random() * 0.45,
    });
  }
  for (let i = 0; i < orbitCount; i += 1) {
    particleMeta.push({
      kind: 'orbit',
      radius: 0.85 + Math.random() * 0.95,
      angle: Math.random() * Math.PI * 2,
      tilt: (Math.random() - 0.5) * 1.4,
      speed: (0.25 + Math.random() * 0.45) * (Math.random() > 0.5 ? 1 : -1),
      yOsc: Math.random() * Math.PI * 2,
    });
  }

  const particleGeom = new THREE.BufferGeometry();
  particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 0.085,
    map: glowSprite,
    color: 0xff9f59,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particlePoints = new THREE.Points(particleGeom, particleMat);
  networkRoot.add(particlePoints);

  // Interaction & scroll state
  let scrollRotation = 0;
  let pointerX = 0;
  let pointerY = 0;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  stage.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  stage.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    if (isDragging) {
      dragOffsetX += (e.clientX - dragStartX) * 0.008;
      dragOffsetY += (e.clientY - dragStartY) * 0.006;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    }
  });

  function resize() {
    const width = stage.clientWidth || canvas.parentElement?.clientWidth || 1;
    const height = stage.clientHeight || canvas.parentElement?.clientHeight || 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  const dimCol = new THREE.Color(0x2a1409);
  const accentCol = new THREE.Color(0xff8a3d);
  const brightCol = new THREE.Color(0xf2ede6);
  const tempCol = new THREE.Color();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    // 1. Core pulse & rotation
    const pulse = 1 + Math.sin(elapsed * 2.2) * 0.055 * neuralState.coreGlow;
    innerCoreMesh.scale.setScalar(pulse);
    innerCoreMat.emissiveIntensity = 0.65 + neuralState.coreGlow * 0.65 + Math.sin(elapsed * 2.8) * 0.15;
    corePointLight.intensity = 2.8 + neuralState.coreGlow * 2.4;

    coreWireMesh.rotation.y += dt * (0.28 + neuralState.rotSpeed * 0.35);
    coreWireMesh.rotation.x += dt * 0.14;
    coreWireMat.opacity = 0.38 + neuralState.coreGlow * 0.25;

    ringA.rotation.z += dt * 0.25;
    ringB.rotation.z -= dt * 0.18;
    ringMatA.opacity = 0.2 + neuralState.connectionProgress * 0.35;
    ringMatB.opacity = 0.1 + neuralState.nodeActivation * 0.28;

    // 2. Neural nodes activation & subtle breathing expansion
    const expandFactor = 1 + neuralState.networkExpand * 0.07;
    for (let i = 0; i < nodeData.length; i += 1) {
      const n = nodeData[i];
      const activeRatio = THREE.MathUtils.clamp(
        (neuralState.nodeActivation - n.threshold * 0.55) / 0.45,
        0,
        1
      );
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 2.4 + n.phase);
      const scaleBoost = 1 + activeRatio * (0.45 + wave * 0.25);

      n.mesh.position.copy(n.basePos).multiplyScalar(expandFactor);
      n.mesh.scale.setScalar(n.baseSize * scaleBoost);
      n.mat.emissiveIntensity = 0.22 + activeRatio * (1.2 + wave * 0.55);

      tempCol.copy(dimCol).lerp(accentCol, activeRatio);
      if (activeRatio > 0.85) {
        tempCol.lerp(brightCol, (activeRatio - 0.85) * 2.2);
      }
      n.mat.color.copy(tempCol);
    }

    // 3. Synaptic connections progressive illumination (updates node positions too)
    const posAttr = lineGeom.attributes.position;
    const colAttr = lineGeom.attributes.color;
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      const pA = edge.nodeAIdx >= 0 ? nodeData[edge.nodeAIdx].mesh.position : edge.a;
      const pB = nodeData[edge.nodeBIdx].mesh.position;

      posAttr.setXYZ(i * 2, pA.x, pA.y, pA.z);
      posAttr.setXYZ(i * 2 + 1, pB.x, pB.y, pB.z);

      const linkLit = THREE.MathUtils.clamp(
        (neuralState.connectionProgress - edge.order * 0.65) / 0.35,
        0.06,
        1
      );
      const shimmer = 0.82 + 0.18 * Math.sin(elapsed * 3.0 + i * 0.4);
      const intensity = linkLit * shimmer;

      tempCol.copy(dimCol).lerp(accentCol, intensity);
      if (neuralState.networkExpand > 0.7 && intensity > 0.8) {
        tempCol.lerp(brightCol, 0.28);
      }
      colAttr.setXYZ(i * 2, tempCol.r * intensity, tempCol.g * intensity, tempCol.b * intensity);
      colAttr.setXYZ(
        i * 2 + 1,
        tempCol.r * intensity,
        tempCol.g * intensity,
        tempCol.b * intensity
      );
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    // 4. Connected particle flow along synaptic edges & orbits
    const pAttr = particleGeom.attributes.position;
    const flowRate = 0.12 + neuralState.particleFlow * 1.15;
    particleMat.opacity = 0.18 + neuralState.particleFlow * 0.78;
    particleMat.size = 0.055 + neuralState.particleFlow * 0.048;

    for (let i = 0; i < totalParticles; i += 1) {
      const m = particleMeta[i];
      if (m.kind === 'stream') {
        m.t = (m.t + dt * m.speed * flowRate) % 1;
        const edge = edges[m.edgeIdx];
        const pA = edge.nodeAIdx >= 0 ? nodeData[edge.nodeAIdx].mesh.position : edge.a;
        const pB = nodeData[edge.nodeBIdx].mesh.position;
        pAttr.setXYZ(
          i,
          THREE.MathUtils.lerp(pA.x, pB.x, m.t),
          THREE.MathUtils.lerp(pA.y, pB.y, m.t),
          THREE.MathUtils.lerp(pA.z, pB.z, m.t)
        );
      } else {
        m.angle += dt * m.speed * flowRate;
        const r = m.radius * expandFactor;
        const px = Math.cos(m.angle) * r;
        const pz = Math.sin(m.angle) * r;
        const py = Math.sin(m.angle + m.yOsc) * m.tilt * 0.65;
        pAttr.setXYZ(i, px, py, pz);
      }
    }
    pAttr.needsUpdate = true;

    // 5. Persistent group rotation (idle + scroll progress + pointer + drag)
    const idleSpin = prefersReducedMotion ? 0 : elapsed * neuralState.rotSpeed * 0.45;
    const targetRotY = idleSpin + scrollRotation + dragOffsetX + pointerX * 0.25;
    const targetRotX = 0.16 + dragOffsetY + pointerY * 0.14;
    const floatY = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.2) * 0.04;

    networkRoot.position.y += (floatY - networkRoot.position.y) * 0.08;
    networkRoot.rotation.y += (targetRotY - networkRoot.rotation.y) * 0.08;
    networkRoot.rotation.x += (targetRotX - networkRoot.rotation.x) * 0.08;

    renderer.render(scene, camera);
  }

  animate();

  window.__neuralDebug = () => ({
    activePanelIndex,
    canvasWidth: canvas.clientWidth,
    canvasHeight: canvas.clientHeight,
    coreGlow: Number(neuralState.coreGlow.toFixed(2)),
    connectionProgress: Number(neuralState.connectionProgress.toFixed(2)),
    particleFlow: Number(neuralState.particleFlow.toFixed(2)),
    nodeActivation: Number(neuralState.nodeActivation.toFixed(2)),
  });

  return {
    setPanelState,
    setScrollProgress: (p) => {
      scrollRotation = p * Math.PI * 1.25;
    },
  };
}

/* ============================================================================
   STICKY PANELS + MOBILE SWIPE TRACK
   ============================================================================ */
function initWorkstationPanels(threeCtrl) {
  const workstation = document.getElementById('workstation');
  const panelsWrap = document.getElementById('workstation-panels');
  const panels = Array.from(document.querySelectorAll('.ws-panel'));
  const tabs = Array.from(document.querySelectorAll('.track-tab'));
  const counterEl = document.getElementById('stage-panel-counter');

  function activatePanel(idx, shouldScramble = true) {
    const safeIdx = Math.max(0, Math.min(panels.length - 1, idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === safeIdx));
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === safeIdx));
    if (counterEl) {
      counterEl.textContent = `0${safeIdx + 1} / 0${panels.length}`;
    }
    threeCtrl.setPanelState(safeIdx);

    if (shouldScramble) {
      const targetPanel = panels[safeIdx];
      targetPanel?.querySelectorAll('.scramble-panel').forEach((el) => scrambleBinary(el, 0.7));
    }
  }

  // Desktop ScrollTrigger sync + scroll fallback
  if (hasGSAP && hasScrollTrigger && workstation) {
    window.ScrollTrigger.create({
      trigger: workstation,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        threeCtrl.setScrollProgress(self.progress);
      },
    });

    panels.forEach((panel, idx) => {
      window.ScrollTrigger.create({
        trigger: panel,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => activatePanel(idx, true),
        onEnterBack: () => activatePanel(idx, false),
      });
    });
  }

  // Viewport-based fallback sync in case of instant anchor jump
  window.addEventListener(
    'scroll',
    () => {
      if (window.innerWidth <= 768 || !workstation) return;
      const wsRect = workstation.getBoundingClientRect();
      if (wsRect.bottom < 0 || wsRect.top > window.innerHeight) return;

      const wsScrollSpan = Math.max(1, workstation.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -wsRect.top / wsScrollSpan));
      threeCtrl.setScrollProgress(progress);

      let closestIdx = 0;
      let closestDist = Infinity;
      const targetY = window.innerHeight * 0.45;
      panels.forEach((panel, idx) => {
        const rect = panel.getBoundingClientRect();
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - targetY);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });
      if (!panels[closestIdx]?.classList.contains('is-active')) {
        activatePanel(closestIdx, false);
      }
    },
    { passive: true }
  );

  // Mobile horizontal track sync
  function goToMobilePanel(idx) {
    activatePanel(idx, true);
    if (!panelsWrap) return;
    const targetPanel = panels[idx];
    if (targetPanel && window.innerWidth <= 768) {
      panelsWrap.scrollTo({
        left: targetPanel.offsetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.trackIndex || 0);
      goToMobilePanel(idx);
    });
  });

  if (panelsWrap) {
    let scrollDebounce = null;
    panelsWrap.addEventListener(
      'scroll',
      () => {
        if (window.innerWidth > 768) return;
        clearTimeout(scrollDebounce);
        scrollDebounce = setTimeout(() => {
          const width = panelsWrap.clientWidth || 1;
          const idx = Math.round(panelsWrap.scrollLeft / width);
          activatePanel(idx, false);
        }, 60);
      },
      { passive: true }
    );
  }

  activatePanel(0, false);
  return { goToMobilePanel, activatePanel };
}

/* ============================================================================
   PROJECTS 3D CAROUSEL & BEYOND MINI CAROUSEL (FLICKITY)
   ============================================================================ */
function initCarousels() {
  const carouselEl = document.getElementById('projects-carousel');
  const miniEl = document.getElementById('mini-carousel');
  const prevBtn = document.getElementById('proj-prev');
  const nextBtn = document.getElementById('proj-next');
  const counterEl = document.getElementById('proj-counter');
  const slides = Array.from(document.querySelectorAll('.project-slide'));

  let flkty = null;
  let miniFlkty = null;

  function updateSlideClasses(selectedIndex) {
    slides.forEach((slide, idx) => {
      slide.classList.remove('is-selected', 'is-prev', 'is-next');
      if (idx === selectedIndex) {
        slide.classList.add('is-selected');
      } else if (idx === selectedIndex - 1) {
        slide.classList.add('is-prev');
      } else if (idx === selectedIndex + 1) {
        slide.classList.add('is-next');
      }
    });
    if (counterEl) {
      counterEl.textContent = `0${selectedIndex + 1} / 0${slides.length}`;
    }
  }

  if (carouselEl && typeof window.Flickity !== 'undefined') {
    flkty = new window.Flickity(carouselEl, {
      cellAlign: 'center',
      contain: false,
      wrapAround: false,
      draggable: true,
      prevNextButtons: false,
      pageDots: true,
      selectedAttraction: 0.035,
      friction: 0.3,
    });

    flkty.on('change', (idx) => {
      updateSlideClasses(idx);
      if (miniFlkty && idx < miniFlkty.cells.length && miniFlkty.selectedIndex !== idx) {
        miniFlkty.select(idx);
      }
    });

    updateSlideClasses(0);

    prevBtn?.addEventListener('click', () => flkty.previous());
    nextBtn?.addEventListener('click', () => flkty.next());
  } else {
    updateSlideClasses(0);
  }

  if (miniEl && typeof window.Flickity !== 'undefined') {
    miniFlkty = new window.Flickity(miniEl, {
      cellAlign: 'left',
      contain: true,
      pageDots: false,
      prevNextButtons: false,
      draggable: true,
    });

    miniEl.querySelectorAll('.mini-slide').forEach((slide) => {
      slide.addEventListener('click', () => {
        const idx = Number(slide.dataset.targetProject || 0);
        flkty?.select(idx);
        scrollToTarget('#projects');
      });
    });
  }

  // Hover radial lighting on project cards
  document.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // Clearly marked URL placeholder handler (no invented links)
  const noticeEl = document.getElementById('placeholder-notice');
  document.querySelectorAll('.js-placeholder-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const proj = link.dataset.project || 'Project';
      const type = link.dataset.linkType || 'Link';
      const placeholder = link.dataset.placeholderUrl || 'URL_PLACEHOLDER';
      if (noticeEl) {
        noticeEl.hidden = false;
        noticeEl.textContent = `[URL_PLACEHOLDER] ${proj} — ${type} link is reserved (${placeholder}) until the live URL is supplied.`;
        noticeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });
}

/* ============================================================================
   SCROLL SCRAMBLE & HOVER RE-DECODING
   ============================================================================ */
function initScrambleTriggers() {
  if (hasGSAP && hasScrollTrigger) {
    document.querySelectorAll('.scramble-on-scroll').forEach((el) => {
      window.ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => scrambleBinary(el, 0.9),
      });
    });
  }

  document.querySelectorAll('.scramble-hover').forEach((el) => {
    el.addEventListener('mouseenter', () => scrambleBinary(el, 0.55));
  });
}

/* ============================================================================
   FIXED NAVIGATION & MOBILE MENU
   ============================================================================ */
function initNavigation(workstationCtrl, heroCtrl) {
  const toggleBtn = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const allTargets = Array.from(document.querySelectorAll('[data-nav-target]'));

  function setMobileMenuOpen(open) {
    if (!toggleBtn || !mobileMenu) return;
    toggleBtn.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
  }

  toggleBtn?.addEventListener('click', () => {
    const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setMobileMenuOpen(!isOpen);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMobileMenuOpen(false);
  });

  allTargets.forEach((el) => {
    el.addEventListener('click', (e) => {
      const targetSelector = el.dataset.navTarget;
      if (!targetSelector) return;
      e.preventDefault();
      setMobileMenuOpen(false);

      // Ensure scroll isn't locked
      document.body.classList.remove('is-transition-locked');
      if (lenis) lenis.start();

      if (targetSelector === '#home') {
        heroCtrl.playReturnTransition();
        scrollToTarget('#home');
        return;
      }

      const panelIdx = el.dataset.panelIndex;
      if (typeof panelIdx !== 'undefined' && window.innerWidth <= 768) {
        scrollToTarget('#workstation', -64);
        setTimeout(() => workstationCtrl.goToMobilePanel(Number(panelIdx)), 250);
        return;
      }

      scrollToTarget(targetSelector, -60);
    });
  });

  // Active nav highlighting
  const sectionMap = ['#home', '#about', '#skills', '#projects', '#experience', '#contact'];
  if (hasGSAP && hasScrollTrigger) {
    sectionMap.forEach((sel) => {
      const sec = document.querySelector(sel);
      if (!sec) return;
      window.ScrollTrigger.create({
        trigger: sec,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (self) => {
          if (!self.isActive) return;
          navLinks.forEach((lnk) => {
            lnk.classList.toggle('is-active', lnk.dataset.navTarget === sel);
          });
        },
      });
    });
  }
}

/* ============================================================================
   CONTACT FORM VALIDATION & FORMSPREE INTEGRATION
   ============================================================================ */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const subjectInput = document.getElementById('contact-subject');
  const messageInput = document.getElementById('contact-message');
  const submitBtn = document.getElementById('contact-submit-btn');
  const submitLabel = document.getElementById('contact-submit-label');
  const feedbackEl = document.getElementById('form-feedback');

  if (!form) return;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const formspreeRegex = /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9_-]+$/;
  let isSubmitting = false;
  let lastSubmitTime = 0;

  function getEndpoint() {
    return (
      window.__ENV__?.FORMSPREE_ENDPOINT ||
      form.dataset.formspreeEndpoint ||
      ''
    ).trim();
  }

  function setError(inputEl, errorId, msg) {
    const field = inputEl?.closest('.form-field');
    const errEl = document.getElementById(errorId);
    if (field) field.classList.toggle('has-error', Boolean(msg));
    if (errEl) errEl.textContent = msg || '';
  }

  function showFeedback(message, variant = 'error') {
    if (!feedbackEl) return;
    feedbackEl.hidden = false;
    feedbackEl.classList.remove('form-feedback--success', 'form-feedback--error');
    if (variant === 'success') {
      feedbackEl.classList.add('form-feedback--success');
    } else if (variant === 'error') {
      feedbackEl.classList.add('form-feedback--error');
    }
    feedbackEl.textContent = message;
  }

  function setLoadingState(loading) {
    isSubmitting = loading;
    if (submitBtn) {
      submitBtn.disabled = loading;
      submitBtn.classList.toggle('is-loading', loading);
    }
    if (submitLabel) {
      const nextText = loading ? 'SENDING MESSAGE...' : 'SEND MESSAGE';
      submitLabel.dataset.text = nextText;
      submitLabel.textContent = nextText;
    }
  }

  function validateForm() {
    let valid = true;
    const nameVal = nameInput.value.trim();
    const emailVal = emailInput.value.trim();
    const subjectVal = subjectInput.value.trim();
    const messageVal = messageInput.value.trim();

    if (nameVal.length < 2) {
      setError(nameInput, 'error-name', 'Please enter your name (at least 2 characters).');
      valid = false;
    } else {
      setError(nameInput, 'error-name', '');
    }

    if (!emailRegex.test(emailVal)) {
      setError(emailInput, 'error-email', 'Please enter a valid email address.');
      valid = false;
    } else {
      setError(emailInput, 'error-email', '');
    }

    if (subjectVal.length < 3) {
      setError(subjectInput, 'error-subject', 'Please enter a subject (at least 3 characters).');
      valid = false;
    } else {
      setError(subjectInput, 'error-subject', '');
    }

    if (messageVal.length < 10) {
      setError(messageInput, 'error-message', 'Please enter a message (at least 10 characters).');
      valid = false;
    } else {
      setError(messageInput, 'error-message', '');
    }

    return { valid, nameVal, emailVal, subjectVal, messageVal };
  }

  [nameInput, emailInput, subjectInput, messageInput].forEach((input) => {
    input?.addEventListener('input', () => {
      if (input.closest('.form-field')?.classList.contains('has-error')) {
        validateForm();
      }
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    // Honeypot spam protection
    const honeypot = form.querySelector('input[name="_gotcha"]');
    if (honeypot && honeypot.value.trim() !== '') {
      return;
    }

    // Prevent rapid duplicate submissions
    const now = Date.now();
    if (now - lastSubmitTime < 4000) {
      showFeedback('Please wait a moment before sending another message.', 'error');
      return;
    }

    const result = validateForm();
    if (!result.valid) {
      showFeedback('Validation failed. Please correct the highlighted fields above.', 'error');
      return;
    }

    const endpoint = getEndpoint();
    if (!formspreeRegex.test(endpoint)) {
      showFeedback(
        'Formspree endpoint is not configured yet. Add your Formspree endpoint URL to data-formspree-endpoint on #contact-form (or window.__ENV__.FORMSPREE_ENDPOINT) to enable live email delivery.',
        'error'
      );
      return;
    }

    setLoadingState(true);
    if (feedbackEl) feedbackEl.hidden = true;

    try {
      const formData = new FormData();
      formData.append('name', result.nameVal);
      formData.append('email', result.emailVal);
      formData.append('subject', result.subjectVal);
      formData.append('_subject', `[Portfolio Contact] ${result.subjectVal}`);
      formData.append('message', result.messageVal);
      formData.append('_gotcha', honeypot ? honeypot.value : '');

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const apiError = Array.isArray(payload.errors)
          ? payload.errors.map((err) => err.message).join(', ')
          : payload.error || `Submission failed (HTTP ${response.status}).`;
        throw new Error(apiError);
      }

      lastSubmitTime = Date.now();
      form.reset();
      showFeedback(
        'Message sent successfully. Thank you for reaching out — I will respond soon.',
        'success'
      );
    } catch (err) {
      showFeedback(
        `Unable to send message: ${err?.message || 'Network error. Please try again.'}`,
        'error'
      );
    } finally {
      setLoadingState(false);
    }
  });
}

/* ============================================================================
   BOOT SEQUENCE
   ============================================================================ */
function bootApp() {
  initLenis();
  const heroScene = initHeroNeuralScene();
  const heroCtrl = initHero(heroScene);
  const threeCtrl = initNeuralCoreWorkstation();
  const workstationCtrl = initWorkstationPanels(threeCtrl);
  initCarousels();
  initScrambleTriggers();
  initNavigation(workstationCtrl, heroCtrl);
  initContactForm();
  window.__appBooted = true;

  initLoader(() => {
    heroCtrl.revealHeroCopy();
    if (hasScrollTrigger) {
      window.ScrollTrigger.refresh();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}
