/**
 * BIOCUYO EXPORTACIONES S.A.S. — Interactive Engine
 * Full-Page Multilingual Engine (ES / EN / PT), Conditional Comex Calculator & Gallery
 */

// Número de WhatsApp comercial oficial
const WHATSAPP_NUMBER = '5492622506118';

// Endpoints internos de Cloudflare Pages Functions (ningún secreto ni webhook vive en el navegador)
const API_CONFIG_URL = '/api/config';
const API_SUBMIT_URL = '/api/submit';

// Estado global de Cloudflare Turnstile (modo invisible / interaction-only)
const turnstileState = {
  enabled: false,
  siteKey: '',
  widgets: { quote: null, contact: null },
  tokens: { quote: '', contact: '' }
};

function initTurnstile() {
  if (window.location.protocol === 'file:') return;

  fetch(API_CONFIG_URL, { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(cfg => {
      const siteKey = cfg && typeof cfg.turnstileSiteKey === 'string' ? cfg.turnstileSiteKey.trim() : '';
      if (!siteKey) return;
      turnstileState.enabled = true;
      turnstileState.siteKey = siteKey;
      loadTurnstileScript();
    })
    .catch(() => {
      // Entorno local sin Cloudflare Pages Functions
    });
}

function loadTurnstileScript() {
  if (window.turnstile) {
    renderTurnstileWidgets();
    return;
  }
  if (document.querySelector('script[data-cf-turnstile]')) return;

  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.defer = true;
  script.setAttribute('data-cf-turnstile', '1');
  script.onload = () => renderTurnstileWidgets();
  document.head.appendChild(script);
}

function renderTurnstileWidgets() {
  if (!window.turnstile || !turnstileState.siteKey) return;
  const theme = 'light';

  const slots = [
    { key: 'quote', el: document.getElementById('quoteTurnstile') },
    { key: 'contact', el: document.getElementById('contactTurnstile') }
  ];

  slots.forEach(({ key, el }) => {
    if (!el || turnstileState.widgets[key] !== null) return;
    turnstileState.widgets[key] = window.turnstile.render(el, {
      sitekey: turnstileState.siteKey,
      theme,
      appearance: 'interaction-only',
      'refresh-expired': 'auto',
      callback: (token) => {
        turnstileState.tokens[key] = token || '';
      },
      'expired-callback': () => {
        turnstileState.tokens[key] = '';
      },
      'error-callback': () => {
        turnstileState.tokens[key] = '';
      }
    });
  });
}

function getReadyTurnstileToken(key) {
  if (turnstileState.tokens[key]) return turnstileState.tokens[key];
  const widgetId = turnstileState.widgets[key];
  if (window.turnstile && widgetId !== null) {
    const token = window.turnstile.getResponse(widgetId) || '';
    if (token) {
      turnstileState.tokens[key] = token;
      return token;
    }
  }
  return '';
}

async function waitForTurnstileToken(key, timeoutMs = 4000) {
  const ready = getReadyTurnstileToken(key);
  if (ready) return ready;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 120));
    const token = getReadyTurnstileToken(key);
    if (token) return token;
  }
  return '';
}

function resetTurnstile(key) {
  turnstileState.tokens[key] = '';
  const widgetId = turnstileState.widgets[key];
  if (window.turnstile && widgetId !== null) {
    try {
      window.turnstile.reset(widgetId);
    } catch {
      // Ignore reset errors if widget was unmounted
    }
  }
}

async function submitToSecureApi(payload, options = {}) {
  const res = await fetch(API_SUBMIT_URL, {
    method: 'POST',
    keepalive: Boolean(options.keepalive),
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && data.ok === true, status: res.status, data };
}

document.addEventListener('DOMContentLoaded', () => {
  initCinemaPreloader();
  initNavigation();
  initScrollReveals();
  initCinemaCurtains();
  initCalendarWaterfall();
  initTurnstile();
  initComexCalculator();
  initProductQuickSelect();
  initFullLanguageSwitcher();
  initCounters();
  initGalleryLightbox();
  initContactForm();
  initCinemaScrollEngine();
});

/* ==========================================================================
   0. CINEMA OPENING CURTAIN (FILM REEL INTRO)
   ========================================================================== */
function initCinemaPreloader() {
  const preloader = document.getElementById('cinemaPreloader');
  const fill = document.getElementById('preloaderFill');
  const tc = document.getElementById('preloaderTimecode');

  if (!preloader) {
    document.body.classList.remove('cinema-loading');
    return;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    preloader.classList.add('is-done');
    document.body.classList.remove('cinema-loading');
    return;
  }

  const duration = 880;
  const start = performance.now();
  let done = false;

  function finish() {
    if (done) return;
    done = true;
    if (fill) fill.style.width = '100%';
    if (tc) tc.textContent = '00:03';
    setTimeout(() => {
      preloader.classList.add('is-done');
      document.body.classList.remove('cinema-loading');
    }, 150);
  }

  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    if (fill) fill.style.width = `${Math.round(eased * 100)}%`;
    if (tc) {
      const frames = Math.min(3, Math.floor(eased * 3.2));
      tc.textContent = `00:0${frames}`;
    }
    if (p < 1) {
      requestAnimationFrame(step);
    } else {
      finish();
    }
  }

  requestAnimationFrame(step);
  setTimeout(finish, 1800);
}

/* ==========================================================================
   1. ENKO SCROLL REVEALS, CURTAINS & WATERFALL CALENDAR
   ========================================================================== */
function initScrollReveals() {
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!revealEls.length) return;

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = parseInt(entry.target.getAttribute('data-delay') || '0', 10);
        setTimeout(() => entry.target.classList.add('is-visible'), delay);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

  revealEls.forEach(el => observer.observe(el));
}

function initCinemaCurtains() {
  const curtains = document.querySelectorAll('[data-curtain]');
  if (!curtains.length) return;

  if (!('IntersectionObserver' in window)) {
    curtains.forEach(el => el.classList.add('is-unveiled'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-unveiled');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  curtains.forEach(el => observer.observe(el));
}

function initCalendarWaterfall() {
  const bars = document.querySelectorAll('#calendarMatrix .season-bar');
  bars.forEach((bar, i) => {
    bar.style.transitionDelay = `${Math.min(i * 26, 720)}ms`;
  });
}

/* Word-by-Word Scrub Splitter (re-called automatically on ES / EN / PT switch) */
function splitScrubWords() {
  document.querySelectorAll('[data-scrub-words]').forEach(el => {
    const rawText = (el.textContent || '').trim();
    if (!rawText) return;
    const words = rawText.split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w-scrub">${w}</span>`).join(' ');
  });
}

/* ==========================================================================
   1B. 60FPS SCROLL-SCRUBBED CINEMA ENGINE (LERP INTERPOLATION)
   ========================================================================== */
function initCinemaScrollEngine() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  splitScrubWords();
  if (reduced) {
    document.querySelectorAll('.w-scrub').forEach(w => w.classList.add('is-lit'));
    document.querySelectorAll('.process-step').forEach(s => s.classList.add('is-lit'));
    return;
  }

  const header = document.querySelector('.site-header');
  const progressBar = document.getElementById('scrollProgressBar');
  const chapterDots = Array.from(document.querySelectorAll('.chapter-dot'));
  const chapterTargets = chapterDots
    .map(dot => ({ dot, el: document.querySelector(dot.getAttribute('href')) }))
    .filter(item => item.el);

  // Scene 01: Hero Pinned Track
  const heroTrack = document.getElementById('inicio');
  const heroMediaFrame = document.getElementById('heroMediaFrame');
  const heroBgImg = document.getElementById('heroParallaxImg');
  const heroActOne = document.getElementById('heroActOne');
  const heroActTwo = document.getElementById('heroActTwo');
  let heroCountersTriggered = false;

  // Scene 03: Terroir 3-Act Crossfade
  const terroirTrack = document.getElementById('valle-uco');
  const terroirPlates = Array.from(document.querySelectorAll('.terroir-plate'));
  const terroirCards = Array.from(document.querySelectorAll('.terroir-act-card'));
  let activeTerroirIdx = 0;

  // Clickable Terroir Act Cards (works both desktop & mobile!)
  terroirCards.forEach((card, idx) => {
    card.addEventListener('click', () => {
      if (window.innerWidth > 900 && terroirTrack) {
        const trackTop = terroirTrack.offsetTop;
        const maxScroll = Math.max(1, terroirTrack.offsetHeight - window.innerHeight);
        const targetY = trackTop + maxScroll * ((idx + 0.18) / 3);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      } else {
        setTerroirAct(idx, 1);
      }
    });
  });

  function setTerroirAct(idx, localProgress) {
    activeTerroirIdx = idx;
    terroirPlates.forEach((plate, i) => {
      const isAct = i === idx;
      plate.classList.toggle('is-active', isAct);
      const img = plate.querySelector('img');
      if (img && isAct) {
        img.style.transform = `scale(${1.03 + localProgress * 0.13})`;
      }
    });
    terroirCards.forEach((card, i) => {
      card.classList.toggle('is-active', i === idx);
      const fill = card.querySelector('.act-progress-bar span');
      if (fill) {
        const pct = i < idx ? 100 : (i === idx ? Math.round(localProgress * 100) : 0);
        fill.style.width = `${pct}%`;
      }
    });
  }

  // Scene 05: Expanding Forest Portal + Drone Flyover + Laser Pipeline
  const forestSection = document.getElementById('infraestructura');
  const droneWrap = document.getElementById('geneticsDroneWrap');
  const droneImg = document.getElementById('geneticsDroneImg');
  const pipeline = document.getElementById('processPipeline');
  const pipelineLaser = document.getElementById('pipelineLaser');
  const pipelineNodes = Array.from(document.querySelectorAll('#processPipeline .process-step'));

  // Scene 08: Horizontal Cinema Filmstrip Gallery
  const reelTrack = document.getElementById('galeria');
  const reelStrip = document.getElementById('galleryReelStrip');
  const reelCounter = document.getElementById('reelCounter');
  const reelProgressFill = document.getElementById('reelProgressFill');
  const reelImgs = Array.from(document.querySelectorAll('.reel-frame img'));

  // Scene 09 & Closing: Founder Parallax, Card Parallax & Footer Wordmark
  const founderSection = document.querySelector('.founder-quote-section');
  const founderImg = document.getElementById('founderParallaxImg');
  const footer = document.getElementById('siteFooter');
  const footerWordmark = document.getElementById('footerWordmark');
  const parallaxCards = Array.from(document.querySelectorAll('[data-parallax-speed]'));
  const darkScenes = [heroTrack, terroirTrack, forestSection, founderSection, footer].filter(Boolean);

  const clamp01 = v => Math.max(0, Math.min(1, v));
  let smoothY = window.scrollY;

  function renderFrame() {
    const targetY = window.scrollY;
    smoothY += (targetY - smoothY) * 0.11;
    if (Math.abs(targetY - smoothY) < 0.15) smoothY = targetY;

    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const isDesktopCinema = vw > 900;
    const docH = Math.max(1, document.documentElement.scrollHeight - vh);

    // Global Cinema Timeline Bar
    if (progressBar) {
      progressBar.style.width = `${clamp01(smoothY / docH) * 100}%`;
    }

    // Adaptive Dark/Light Header detection over dark cinema chapters
    if (header) {
      const inDark = darkScenes.some(sec => {
        const r = sec.getBoundingClientRect();
        return r.top <= 52 && r.bottom > 52;
      });
      header.classList.toggle('scrolled', smoothY > 40);
      header.classList.toggle('on-dark-scene', smoothY > 40 && inDark);
    }

    // Chapter Timeline Dots HUD
    if (chapterTargets.length) {
      const probe = smoothY + vh * 0.35;
      let activeDot = chapterTargets[0].dot;
      for (const item of chapterTargets) {
        if (item.el.offsetTop <= probe) activeDot = item.dot;
      }
      chapterDots.forEach(d => d.classList.toggle('active', d === activeDot));
    }

    // SCENE 01 — HERO CAMERA DOLLY-IN & ACT CROSSFADE
    if (isDesktopCinema && heroTrack && heroMediaFrame && heroBgImg) {
      const maxHeroScroll = Math.max(1, heroTrack.offsetHeight - vh);
      const p = clamp01((smoothY - heroTrack.offsetTop) / maxHeroScroll);

      // Continuous Ken Burns push-in
      heroBgImg.style.transform = `translate3d(0, ${-p * 34}px, 0) scale(${1.02 + p * 0.22})`;

      // Act 1 exit (0.0 -> 0.42)
      const act1Out = clamp01(p / 0.42);
      if (heroActOne) {
        heroActOne.style.opacity = String(1 - act1Out);
        heroActOne.style.transform = `translate3d(0, ${-act1Out * 58}px, 0) scale(${1 + act1Out * 0.05})`;
        heroActOne.style.pointerEvents = act1Out > 0.75 ? 'none' : 'auto';
      }

      // Act 2 documentary metrics entrance (0.34 -> 0.72) & gentle exit (0.86 -> 1.0)
      if (heroActTwo) {
        const act2In = clamp01((p - 0.32) / 0.34);
        const act2Out = clamp01((p - 0.84) / 0.16);
        const op = act2In * (1 - act2Out * 0.8);
        heroActTwo.style.opacity = String(op);
        heroActTwo.style.transform = `translate3d(0, ${(1 - act2In) * 42 - act2Out * 28}px, 0) scale(${0.95 + act2In * 0.05})`;
        if (act2In > 0.2 && !heroCountersTriggered) {
          heroCountersTriggered = true;
          triggerHeroCountersNow();
        }
      }

      // Soft cinema frame mask as next white chapter slides up (0.72 -> 1.0)
      const frameP = clamp01((p - 0.72) / 0.28);
      const insetV = (frameP * 2.5).toFixed(2);
      const insetH = (frameP * 3.5).toFixed(2);
      const rad = Math.round(frameP * 28);
      heroMediaFrame.style.clipPath = frameP > 0.01 ? `inset(${insetV}% ${insetH}% round ${rad}px)` : 'none';
    } else if (!isDesktopCinema) {
      if (heroMediaFrame) heroMediaFrame.style.clipPath = '';
      if (heroActOne) { heroActOne.style.opacity = ''; heroActOne.style.transform = ''; heroActOne.style.pointerEvents = ''; }
      if (heroActTwo) { heroActTwo.style.opacity = ''; heroActTwo.style.transform = ''; }
      if (forestSection) forestSection.style.clipPath = '';
      parallaxCards.forEach(c => { c.style.transform = ''; });
    }

    // SCENE 02 & 09 — WORD-BY-WORD SCRUBBED MANIFESTOS
    document.querySelectorAll('[data-scrub-words]').forEach(container => {
      const words = container.querySelectorAll('.w-scrub');
      if (!words.length) return;
      const rect = container.getBoundingClientRect();
      const prog = clamp01((vh * 0.86 - rect.top) / (rect.height + vh * 0.36));
      const litCount = Math.floor(prog * (words.length + 1));
      words.forEach((w, i) => w.classList.toggle('is-lit', i < litCount));
    });

    // SCENE 03 — TERROIR PINNED 3-ACT DOCUMENTARY CROSSFADE
    if (isDesktopCinema && terroirTrack && terroirPlates.length) {
      const maxT = Math.max(1, terroirTrack.offsetHeight - vh);
      const p = clamp01((smoothY - terroirTrack.offsetTop) / maxT);
      const scaled = p * 3;
      const idx = Math.min(2, Math.floor(scaled));
      const localP = idx === 2 ? clamp01(scaled - 2) : clamp01(scaled - idx);
      setTerroirAct(idx, localP);
    }

    // SCENE 05 — EXPANDING DEEP FOREST CINEMA PORTAL
    if (isDesktopCinema && forestSection) {
      const rect = forestSection.getBoundingClientRect();
      const entry = clamp01((vh - rect.top) / (vh * 0.65));
      const sideInset = ((1 - entry) * 4.2).toFixed(2);
      const rad = Math.round((1 - entry) * 32);
      forestSection.style.clipPath = entry < 0.99 ? `inset(0 ${sideInset}% round ${rad}px)` : 'none';
    }

    // SCENE 05B — DRONE FLYOVER PARALLAX ON SOIL FURROWS
    if (droneWrap && droneImg) {
      const rect = droneWrap.getBoundingClientRect();
      if (rect.top < vh && rect.bottom > 0) {
        const prog = clamp01((vh - rect.top) / (vh + rect.height));
        droneImg.style.transform = `translate3d(0, ${(prog - 0.5) * -16}%, 0) scale(${1.04 + prog * 0.06})`;
      }
    }

    // SCENE 05C — SCROLL-SCRUBBED LASER PIPELINE (01 -> 05)
    if (pipeline && pipelineLaser) {
      const rect = pipeline.getBoundingClientRect();
      const prog = clamp01((vh * 0.85 - rect.top) / (vh * 0.52));
      pipelineLaser.style.width = `${prog * 100}%`;
      pipelineNodes.forEach((node, i) => {
        node.classList.toggle('is-lit', prog >= i * 0.21);
      });
    }

    // SCENE 08 — PINNED HORIZONTAL CINEMA FILMSTRIP GALLERY
    if (isDesktopCinema && reelTrack && reelStrip) {
      const maxR = Math.max(1, reelTrack.offsetHeight - vh);
      const p = clamp01((smoothY - reelTrack.offsetTop) / maxR);
      const maxShift = Math.max(0, reelStrip.scrollWidth - vw);
      reelStrip.style.transform = `translate3d(${-p * maxShift}px, 0, 0)`;

      // Inner counter-parallax on each photograph inside its moving frame
      const innerShift = (p - 0.5) * 14;
      reelImgs.forEach(img => {
        img.style.transform = `translate3d(${innerShift}%, 0, 0)`;
      });

      const currentFrame = Math.min(9, Math.max(1, Math.round(p * 8) + 1));
      if (reelCounter) reelCounter.textContent = `FRAME 0${currentFrame} / 09`;
      if (reelProgressFill) reelProgressFill.style.width = `${11 + p * 89}%`;
    }

    // SCENE 09 — FOUNDER IMAGE PARALLAX
    if (founderSection && founderImg) {
      const rect = founderSection.getBoundingClientRect();
      if (rect.top < vh && rect.bottom > 0) {
        const prog = clamp01((vh - rect.top) / (vh + rect.height));
        founderImg.style.transform = `translate3d(0, ${(prog - 0.5) * -12}%, 0) scale(${1.03 + prog * 0.06})`;
      }
    }

    // OPPOSED DEPTH PARALLAX ON CARDS (Desktop)
    if (isDesktopCinema) {
      parallaxCards.forEach(card => {
        const speed = parseFloat(card.getAttribute('data-parallax-speed') || '0');
        const rect = card.getBoundingClientRect();
        if (rect.top < vh * 1.15 && rect.bottom > -vh * 0.15) {
          const offset = ((rect.top + rect.height * 0.5) - vh * 0.5) * speed;
          card.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
        }
      });
    }

    // FOOTER WORDMARK CLOSING CREDITS LIFT
    if (footer && footerWordmark) {
      const rect = footer.getBoundingClientRect();
      if (rect.top < vh) {
        const prog = clamp01((vh - rect.top) / (rect.height + vh * 0.25));
        footerWordmark.style.transform = `translate3d(0, ${(1 - prog) * 38}px, 0) scale(${0.94 + prog * 0.06})`;
      }
    }

    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);
}

function triggerHeroCountersNow() {
  document.querySelectorAll('#heroActTwo .counter[data-target]').forEach(el => {
    if (el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    runCounterElement(el);
  });
}

/* ==========================================================================
   2. NAVIGATION & ENKO FULLSCREEN MENU
   ========================================================================== */
function initNavigation() {
  const mobileToggle = document.getElementById('mobileToggleBtn');
  const drawer = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const closeBtn = document.getElementById('drawerCloseBtn');
  const navLinks = document.querySelectorAll('.nav-menu a, .drawer-links a');
  const desktopLinks = Array.from(document.querySelectorAll('#desktopNav a[href^="#"]'));
  const backToTopBtn = document.getElementById('backToTopBtn');

  const sections = desktopLinks
    .map(link => ({ link, el: document.querySelector(link.getAttribute('href')) }))
    .filter(item => item.el);

  function updateNavSpy() {
    const y = window.scrollY;
    backToTopBtn?.classList.toggle('visible', y > 450);

    const scrollPos = y + 160;
    let activeLink = sections[0]?.link;
    for (const item of sections) {
      if (item.el.offsetTop <= scrollPos) {
        activeLink = item.link;
      }
    }
    desktopLinks.forEach(l => l.classList.toggle('active', l === activeLink));
  }

  window.addEventListener('scroll', updateNavSpy, { passive: true });
  updateNavSpy();

  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function openDrawer() {
    drawer?.classList.add('open');
    drawer?.setAttribute('aria-hidden', 'false');
    mobileToggle?.setAttribute('aria-expanded', 'true');
    backdrop?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
    mobileToggle?.setAttribute('aria-expanded', 'false');
    backdrop?.classList.remove('active');
    document.body.style.overflow = '';
  }

  mobileToggle?.addEventListener('click', () => {
    if (drawer?.classList.contains('open')) {
      closeDrawer();
    } else {
      openDrawer();
    }
  });
  closeBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('open')) closeDrawer();
  });

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      closeDrawer();
    });
  });
}

/* ==========================================================================
   3. FULL-PAGE TRANSLATION DICTIONARY (ES / EN / PT)
   ========================================================================== */
const FULL_TRANSLATIONS = {
  es: {
    // Top Bar
    top_group_label: "Grupo Pettina Agroexportador:",
    top_link_biocuyo: "<strong>BioCuyo Exportaciones S.A.S.</strong> (Comex)",
    top_link_agro: "Agropettina S.A.S. (Producci&oacute;n en Origen)",

    // Header & Navigation
    nav_home: "Inicio",
    nav_about: "Nosotros",
    nav_valley: "Valle de Uco",
    nav_varieties: "Productos",
    nav_logistics: "Log&iacute;stica",
    nav_calendar: "Calendario",
    nav_facilities: "Plantas &amp; Semilla",
    nav_gallery: "Galer&iacute;a",
    nav_quote: "Cotizador",
    nav_contact: "Contacto",
    nav_cta: "Cotizar",
    drawer_agro_link: "Ir a Finca Agropettina &rarr;",
    drawer_lang_label: "Idioma:",
    drawer_whatsapp: "WhatsApp Comex",

    // Hero
    hero_eyebrow: "Mendoza &bull; Argentina",
    hero_headline: "Nuestro legado al mundo desde el Valle de Uco",
    hero_lead: "Exportamos m&aacute;s de <strong>360.000 cajas de ajo fresco premium al a&ntilde;o</strong>, trazabilidad integral de origen, calidad en empaque y log&iacute;stica internacional directa.",
    hero_btn_quote: "Cotizar FCA / FOB / CIF",
    hero_btn_specs: "Ver Ficha Log&iacute;stica",
    stat_kg: "Cajas al A&ntilde;o",
    stat_ha: "Hect&aacute;reas Propias",
    stat_years_label: "A&ntilde;os de Trayectoria",
    stat_years_unit: " A&ntilde;os",
    stat_virus: "Semilla Gen&eacute;tica Propia",

    // Synergy Banner
    synergy_badge: "Integraci&oacute;n Vertical Agroindustrial",
    synergy_title: "Finca Propia (Agropettina) + Exportaci&oacute;n Directa (BioCuyo)",
    synergy_desc: "Sin intermediarios. Nuestra firma productora <strong>Agropettina S.A.S.</strong> cultiva 350 hect&aacute;reas en los mejores suelos del Valle de Uco, y <strong>BioCuyo Exportaciones S.A.S.</strong> gestiona el comercio exterior, la trazabilidad fitosanitaria y el despacho directo a los principales mercados del mundo.",
    synergy_btn: "Visitar Web de Agropettina",

    // Story & GLOBALG.A.P.
    story_pre: "Nuestra Historia &bull; Desde 2018",
    story_title: "Tradici&oacute;n familiar y vocaci&oacute;n exportadora",
    story_p1: "Fundada en 2018 por la familia Pettina, construimos sobre a&ntilde;os de notable crecimiento y dedicaci&oacute;n.",
    story_p2: "Hemos asumido la responsabilidad de mantener los rigurosos est&aacute;ndares que siempre nos han caracterizado: garantizar una calidad superior de nuestros productos, brindar excelencia en nuestros servicios de exportaci&oacute;n y construir relaciones significativas y duraderas con cada uno de nuestros clientes.",
    story_motto: "&laquo;Cultivado con pasi&oacute;n, exportado con dedicaci&oacute;n&raquo;.",
    cert_pre: "Certificaci&oacute;n Internacional",
    cert_sub: "La Alianza Global para las Buenas Pr&aacute;cticas Agr&iacute;colas",
    cert_p1: "Desde nuestro ingreso a los mercados internacionales, nuestra prioridad ha sido garantizar que nuestros productos sean seguros, sostenibles y aptos para el consumo humano.",
    cert_p2: "Nuestra certificaci&oacute;n <strong>GLOBALG.A.P.</strong> refleja este compromiso inquebrantable con los est&aacute;ndares internacionales de seguridad alimentaria.",

    // Terroir — Valle de Uco
    terroir_pre: "Nuestro Terru&ntilde;o",
    terroir_title: "El poder de nuestro terru&ntilde;o: el Valle de Uco",
    terroir_badge: "Principal regi&oacute;n productora de ajo de Argentina",
    terroir_intro: "Ubicada a los pies de la Cordillera de los Andes, nuestra producci&oacute;n se desarrolla en el coraz&oacute;n del reconocido Valle de Uco, Mendoza. Esta regi&oacute;n excepcional ofrece condiciones naturales &uacute;nicas que definen directamente la calidad superior de nuestros productos:",
    terroir_1_t: "Agua pura del deshielo andino",
    terroir_1_d: "Agua naturalmente filtrada proveniente de las altas cumbres de los Andes, que garantiza un riego puro y sostenible.",
    terroir_2_t: "Microclima privilegiado",
    terroir_2_d: "M&aacute;s de 300 d&iacute;as de sol al a&ntilde;o, acompa&ntilde;ados de una notable amplitud t&eacute;rmica, que potencian el sabor, el color y la estructura natural de nuestros productos.",
    terroir_3_t: "Excelencia de altura",
    terroir_3_d: "Nuestros cultivos se desarrollan a grandes altitudes y se benefician de una intensa radiaci&oacute;n ultravioleta y de suelos aluviales con excelente drenaje.",

    // Products (Oferta Exportable)
    port_pre: "Nuestros Productos",
    port_title: "Oferta Exportable",
    port_sub: "Acondicionado, clasificado y calibrado bajo normas internacionales de inocuidad.",
    var1_badge: "Producto Insignia",
    var1_name: "Ajo",
    var1_botanic: "Nuestro producto de excelencia.",
    var1_desc: "Potenciado por el clima privilegiado del Valle de Uco, ofrecemos dos variedades emblem&aacute;ticas para cada necesidad: nuestro <strong>Ajo Spring Violeta</strong>, reconocido por su sabor ligero, equilibrado y exquisito; y nuestro <strong>Ajo Colorado</strong>, que cautiva por su intensidad, picor caracter&iacute;stico y un color vibrante que enamora.",
    var1_cal: "Desde +45 mm a +70 mm",
    var1_vars: "Chino Morado y Colorado",
    var1_dest: "M&eacute;xico, EE.UU., Brasil, Canad&aacute;, Espa&ntilde;a y Australia",
    var2_badge: "Calidad H&iacute;brida",
    var2_name: "Cebolla",
    var2_botanic: "Calidad h&iacute;brida en constante expansi&oacute;n.",
    var2_desc: "Nuestro segundo producto de mayor relevancia. Trabajamos exclusivamente con variedades h&iacute;bridas que garantizan bulbos m&aacute;s uniformes, mayor firmeza y una excelente vida &uacute;til postcosecha. Lo que comenz&oacute; abasteciendo al mercado local hoy se consolida como una l&iacute;nea en pleno crecimiento y alta demanda.",
    var2_cal: "Desde +50 a 95+ mm",
    var2_vars: "Amarillas y rojas",
    var2_dest: "Brasil, Chile y Europa",
    var3_badge: "Proyecci&oacute;n Regional",
    var3_name: "Zanahoria",
    var3_botanic: "Liderazgo nacional con proyecci&oacute;n regional.",
    var3_desc: "Cultivadas a partir de gen&eacute;tica h&iacute;brida seleccionada, nuestras zanahorias destacan por su color intenso, dulzor natural y una consistencia excepcional. Gracias a la buena experiencia en el mercado dom&eacute;stico, hoy nos encontramos proyectando su exportaci&oacute;n hacia pa&iacute;ses vecinos.",
    var3_dest: "Nacional / Industria local (con potencial de exportaci&oacute;n a Brasil)",
    spec_lbl_cal: "Calibres:",
    spec_lbl_var: "Variedades:",
    spec_lbl_dest: "Destino Principal:",
    btn_req_spec: "Solicitar Cotizaci&oacute;n",
    btn_contact_spec: "Consultar Disponibilidad",

    // Varietal Program & El Cepillo Trials
    prog_pre: "Programa Varietal &amp; Escala Comercial",
    prog_title: "Variedades Comerciales, Vol&uacute;menes y Ensayos a Campo",
    prog_lbl_vol: "Volumen estimado:",
    prog_lbl_win: "Ventana comercial:",
    prog_lbl_load: "Carga por env&iacute;o:",
    prog_c1_desc: "Alta uniformidad de bulbos y gen&eacute;tica de centro &uacute;nico. Piel externa cobrizo dorado, estructura firme y gran potencial de almacenamiento para env&iacute;os internacionales.",
    prog_c1_win: "Febrero a Julio",
    prog_c1_load: "1.200 bolsas de 20 kg (24.000 kg)",
    prog_c2_desc: "Sistema radicular vigoroso y forma globosa redonda y uniforme. Destaca por su piel externa rojo intenso y brillante, intensa coloraci&oacute;n interna y poscosecha confiable para exportaci&oacute;n en fresco.",
    prog_c2_win: "Febrero a Junio",
    prog_c2_load: "1.200 bolsas de 20 kg (24.000 kg)",
    prog_c3_badge: "ENSAYOS &laquo;EL CEPILLO&raquo; &amp; ZANAHORIA",
    prog_c3_desc: "En nuestros lotes de ensayo en <strong>El Cepillo</strong> validamos nuevas generaciones h&iacute;bridas como <strong>Anillo, Sabroso y Oloroso</strong> (Nunhems), evaluando adaptaci&oacute;n regional, rendimiento y poscosecha.",
    prog_c3_lbl1: "Zanahoria (mercado interno):",
    prog_c3_lbl2: "Gen&eacute;tica:",
    prog_c3_val2: "100% h&iacute;brida y semillas certificadas",

    // Logistics & Reefer
    log_pre: "Comercio Exterior",
    log_title: "Log&iacute;stica Internacional y Embarque",
    log_sub: "Cuidamos cada eslab&oacute;n desde el empaque hasta el arribo del puerto convenido.",
    log_item1_t: "Incoterms Operativos: FOB, CIF y FCA",
    log_item1_d: "Operamos despachos mar&iacute;timos desde el puerto de Buenos Aires y San Antonio, Chile, as&iacute; como tr&aacute;nsitos terrestres refrigerados puerta a puerta para todo el mundo.",
    log_item2_t: "Trazabilidad Fitosanitaria Integral (SENASA)",
    log_item2_d: "Cada lote cuenta con c&oacute;digo de trazabilidad georreferenciado, garantizando origen espec&iacute;fico en Valle de Uco, libre de plagas cuarentenarias y apto para los controles m&aacute;s rigurosos.",
    log_item3_t: "Opciones de Embalaje con Marca Propia",
    log_item3_d: "Caja de cart&oacute;n corrugado de <strong>10 kg</strong> con dise&ntilde;o propio exportador y caja de cart&oacute;n corrugado de <strong>13,6 kg (30 libras)</strong> con dise&ntilde;o propio (utilizada para Europa).",
    reefer_card_title: "Ficha T&eacute;cnica Contenedor Reefer 40 pies",
    reefer_card_sub: "Valores est&aacute;ndar y par&aacute;metros configurables por el comprador",
    reefer_pal_lbl: "Capacidad Pallets:",
    reefer_pal_val: "20 pallets (110 cajas c/u)",
    reefer_box_lbl: "Cajas por Contenedor:",
    reefer_box_val: "2.200 cajas de 10 kg",
    reefer_load_lbl: "Carga Neta Aprox.:",
    reefer_cfg_title: "Par&aacute;metros configurables por el comprador",
    reefer_temp_lbl: "Temperatura en Tr&aacute;nsito:",
    reefer_temp_val: "A definir (ej. -2 &deg;C o -3 &deg;C)",
    reefer_hum_lbl: "Humedad Relativa:",
    reefer_hum_val: "A definir (ej. 60%)",
    reefer_air_lbl: "Renovaci&oacute;n de Aire:",
    reefer_air_val: "A definir (ej. 25)",
    reefer_ph_temp: "ej. -2 °C o -3 °C",
    reefer_ph_hum: "ej. 60%",
    reefer_ph_air: "ej. 25",

    // Calendar
    cal_pre: "Disponibilidad Anual",
    cal_title: "Calendario Anual de Cosecha &amp; Exportaci&oacute;n",
    cal_sub: "Planifique sus compras con previsibilidad garantizada.",
    cal_scroll_hint: "Desliza horizontalmente para ver todo el a&ntilde;o &rarr;",
    cal_th_var: "Producto",
    cal_th_stage: "Etapa",
    m1: "Ene", m2: "Feb", m3: "Mar", m4: "Abr", m5: "May", m6: "Jun",
    m7: "Jul", m8: "Ago", m9: "Sep", m10: "Oct", m11: "Nov", m12: "Dic",
    cal_row_harvest: "Cosecha",
    cal_row_export: "Exportaci&oacute;n",
    cal_row_avail: "Disponibilidad",
    cal_bar_harv: "Cosecha",
    cal_bar_exp: "Export",
    cal_bar_avail: "Disp.",
    cal_legend_harvest: "Cosecha",
    cal_legend_export: "Exportaci&oacute;n / Disponibilidad de producto",

    // Infrastructure, Plants & Own Seed (3 columns + Genetics feature)
    fac_pre: "Respaldo Productivo",
    fac_title: "Infraestructura, Plantas &amp; Semilla Propia",
    fac_sub: "Control integral del ciclo productivo: desde nuestra propia semilla hasta el empaque y conservaci&oacute;n final.",
    fac1_tag: "Semilla Propia",
    fac1_name: "Semilla Gen&eacute;tica Propia",
    fac1_desc: "Seleccionamos y reproducimos nuestra propia semilla a partir de gen&eacute;tica exclusiva, asegurando pureza, sanidad, fortaleza y uniformidad en cada cosecha desde el origen.",
    fac2_tag: "Acondicionamiento",
    fac2_name: "Planta de Empaque Tunuy&aacute;n",
    fac2_desc: "Ubicada en Tunuy&aacute;n, cuenta con l&iacute;neas mec&aacute;nicas y manuales de cepillado, corte de ra&iacute;ces y calibrado para acondicionar y empacar cada lote en nuestras cajas con marca propia, listo para exportaci&oacute;n.",
    fac3_tag: "Conservaci&oacute;n Poscosecha",
    fac3_name: "C&aacute;maras de Fr&iacute;o Tunuy&aacute;n",
    fac3_desc: "Nuestras c&aacute;maras de fr&iacute;o se encuentran ubicadas &uacute;nicamente en nuestra planta de Tunuy&aacute;n, con control de humedad relativa y flujo de aire inducido, preservando la vitalidad y consistencia del producto tras la cosecha.",
    gen_tag: "Semilla Propia",
    gen_title: "Gen&eacute;tica propia y trazabilidad completa",
    gen_lead: "Cada bulbo de ajo que producimos proviene exclusivamente de nuestra propia gen&eacute;tica.",
    gen_p0: "Respaldados por nueve a&ntilde;os de investigaci&oacute;n continua en laboratorio y un riguroso desarrollo a campo, seleccionamos y reproducimos nuestra propia semilla, garantizando una pureza, fortaleza y uniformidad del producto sin precedentes en cada cosecha.",
    gen_p1: "Al controlar todo el ciclo productivo, desde la generaci&oacute;n de la semilla hasta la cosecha final, garantizamos una uniformidad, vigor y excelencia del producto inigualables.",
    gen_p2: "Cada env&iacute;o lleva nuestra marca: un sello distintivo construido a trav&eacute;s de a&ntilde;os de trabajo dedicado, innovaci&oacute;n y calidad sin concesiones.",
    gen_community: "Nos enorgullece saber que, a lo largo de todo este recorrido, participan miles de personas: familias cuyo sustento se construye junto al crecimiento de nuestra empresa. Cada cosecha y cada env&iacute;o representan el verdadero logro colectivo de una comunidad comprometida, que trabaja con pasi&oacute;n y prop&oacute;sito.",
    proc_pre: "Trazabilidad de Punta a Punta",
    proc_title: "Paso a paso: desde la semilla hasta el destino final",
    proc_s1: "Desarrollo gen&eacute;tico",
    proc_s2: "Cultivo a campo",
    proc_s3: "Cosecha y almacenamiento",
    proc_s4: "Empaque y acondicionamiento",
    proc_s5: "Distribuci&oacute;n internacional",

    // Gallery
    gal_pre: "Galer&iacute;a BioCuyo",
    gal_title: "Producto, Empaque y Exportaci&oacute;n",
    gal_sub: "Im&aacute;genes reales de nuestra cosecha, selecci&oacute;n de bulbos, empaque y campos en el Valle de Uco.",
    gal_cap1: "Empaque exportador de ajo fresco",
    gal_cap2: "Ajo de excelencia del Valle de Uco",
    gal_cap3: "Firmeza y calidad interna",
    gal_cap4: "Selecci&oacute;n y calibrado",
    gal_cap5: "Cosecha y acopio en bins",
    gal_cap6: "Cebolla h&iacute;brida de alta firmeza",
    gal_cap7: "Zanahoria de gen&eacute;tica h&iacute;brida",
    gal_cap8: "Uniformidad de calibre y color",
    gal_cap9: "Valle de Uco, Mendoza &mdash; Origen",

    // Founder Quote
    founder_quote: "Estamos muy orgullosos de poder ser la segunda generaci&oacute;n que contin&uacute;a con este legado y la primera en convertirse en exportadores directos. Nuestro objetivo ha sido siempre mantener la calidad de nuestra producci&oacute;n de ajo en lo m&aacute;s alto del mercado mundial.",
    founder_title: "Director General &bull; BioCuyo Exportaciones S.A.S.",

    // Calculator
    calc_pre: "Comex Online",
    calc_title: "Cotizador y Simulaci&oacute;n de Embarque",
    calc_sub: "Seleccione producto, empaque e Incoterm para simular su embarque y enviar su solicitud directamente a nuestro WhatsApp comercial.",
    calc_block_load: "Configuraci&oacute;n del Embarque",
    calc_block_reefer: "Par&aacute;metros Reefer solicitados <span class=\"quote-optional\">(opcional)</span>",
    calc_block_buyer: "Datos del Comprador",
    calc_lbl_var: "Producto",
    calc_opt_v1: "Ajo morado",
    calc_opt_v2: "Ajo colorado",
    calc_opt_v3: "Cebolla amarilla",
    calc_opt_v4: "Cebolla roja",
    calc_lbl_pack: "Formato de Empaque",
    calc_lbl_vol: "Volumen Estimado (Toneladas)",
    calc_lbl_inco: "Incoterm",
    calc_opt_fca: "FCA Mendoza",
    calc_lbl_origin: "Origen",
    calc_lbl_port: "Puerto de Destino *",
    calc_ph_port: "Escriba el puerto de destino (ej. Santos, Rotterdam, Manzanillo)",
    calc_lbl_company: "Nombre de la Empresa Importadora *",
    calc_ph_company: "Ej: Importadora del Sur S.A.",
    calc_lbl_contact: "Referente Comercial (Nombre y Apellido) *",
    calc_ph_contact: "Ej: Juan Pérez",
    calc_lbl_email: "Email *",
    calc_ph_email: "correo@empresa.com",
    calc_lbl_phone: "Tel&eacute;fono de Contacto *",
    calc_ph_phone: "+55 11 99999-9999",
    calc_out_cont: "Contenedor:",
    calc_out_boxes: "Capacidad:",
    calc_out_weight: "Producto Aproximado:",
    calc_btn_whatsapp: "Solicitar Cotizaci&oacute;n Formal por WhatsApp Comex",

    // Contact
    contact_pre: "Comercio Exterior",
    contact_title: "Hable con Nuestro Equipo de Exportaci&oacute;n",
    contact_sub: "Estamos a su disposici&oacute;n para coordinar programas de abastecimiento anual y despachos internacionales.",
    contact_card_title: "Sede Central &amp; Operaciones",
    contact_lbl_loc: "Ubicaci&oacute;n:",
    contact_val_loc: "La Argentina 1309, Tunuy&aacute;n &mdash; Valle de Uco (Tunuy&aacute;n &amp; San Carlos), Mendoza, Argentina.",
    contact_lbl_tel: "Tel&eacute;fonos / WhatsApp Comex:",
    contact_val_tel_note: "(Atenci&oacute;n en ES / EN / PT)",
    contact_lbl_mail: "Email Comercio Exterior:",
    contact_lbl_origin: "Producci&oacute;n en Origen:",
    contact_val_origin: "En alianza con",
    contact_form_title: "Mensaje Directo",
    contact_ph_name: "Nombre completo / Cargo",
    contact_ph_mail: "Correo electrónico corporativo",
    contact_ph_comp: "Empresa y País de destino",
    contact_ph_msg: "Especifique requerimiento de producto, calibres y volumen de interés...",
    contact_btn_send: "Enviar Mensaje a Comercio Exterior",
    contact_sending: "Enviando mensaje...",
    contact_alert: "Mensaje enviado con éxito. El departamento de Comercio Exterior de BioCuyo Exportaciones se comunicará a la brevedad.",
    contact_error: "No pudimos enviar el mensaje en este momento. Por favor escribinos directamente por WhatsApp o por email.",
    form_verify_pending: "Completá la verificación de seguridad y volvé a intentarlo.",
    form_rate_limit: "Se realizaron demasiados envíos recientes. Por favor aguardá unos minutos o escribinos directamente por WhatsApp.",

    // Footer
    footer_desc: "BioCuyo Exportaciones S.A.S. &mdash; M&aacute;s de 35 a&ntilde;os cultivando excelencia en el Valle de Uco, Mendoza. Exportaci&oacute;n directa de ajo fresco con semilla gen&eacute;tica propia, trazabilidad garantizada e inocuidad internacional.",
    footer_col_nav: "Navegaci&oacute;n",
    footer_col_eco: "Ecosistema",
    footer_col_comex: "Contacto Comex",
    footer_rights: "&copy; 2026 <strong>BioCuyo Exportaciones S.A.S.</strong> &mdash; Todos los Derechos Reservados.",
    footer_tech: "Desarrollado con Arquitectura Web Est&aacute;tica Ultrarr&aacute;pida y Cero Costo de Servidor.",
    whatsapp_float: "Comex WhatsApp"
  },

  en: {
    // Top Bar
    top_group_label: "Pettina Agribusiness Group:",
    top_link_biocuyo: "<strong>BioCuyo Exportaciones S.A.S.</strong> (Global Trade)",
    top_link_agro: "Agropettina S.A.S. (Single-Origin Farmland)",

    // Header & Navigation
    nav_home: "Home",
    nav_about: "About Us",
    nav_valley: "Uco Valley",
    nav_varieties: "Products",
    nav_logistics: "Logistics",
    nav_calendar: "Seasonality",
    nav_facilities: "Plants &amp; Seed",
    nav_gallery: "Gallery",
    nav_quote: "Estimator",
    nav_contact: "Contact",
    nav_cta: "Get a Quote",
    drawer_agro_link: "Visit Agropettina Farmland &rarr;",
    drawer_lang_label: "Language:",
    drawer_whatsapp: "WhatsApp Comex",

    // Hero
    hero_eyebrow: "Mendoza &bull; Argentina",
    hero_headline: "Our legacy to the world from the Uco Valley",
    hero_lead: "We export over <strong>360,000 boxes of premium fresh garlic per year</strong>, with full traceability from origin, quality packing and direct international logistics.",
    hero_btn_quote: "Request FCA / FOB / CIF Quote",
    hero_btn_specs: "View Logistics Specs",
    stat_kg: "Boxes per Year",
    stat_ha: "Own Hectares",
    stat_years_label: "Years of Heritage",
    stat_years_unit: " Years",
    stat_virus: "Proprietary Seed Genetics",

    // Synergy Banner
    synergy_badge: "Vertical Agribusiness Integration",
    synergy_title: "Own Farmland (Agropettina) + Direct Export (BioCuyo)",
    synergy_desc: "Zero middlemen. Our farming division <strong>Agropettina S.A.S.</strong> cultivates 350 hectares in the premier soils of the Uco Valley, while <strong>BioCuyo Exportaciones S.A.S.</strong> manages international trade, phytosanitary traceability and direct shipping to the world's main markets.",
    synergy_btn: "Visit Agropettina Farmland",

    // Story & GLOBALG.A.P.
    story_pre: "Our Story &bull; Since 2018",
    story_title: "Family heritage and export vocation",
    story_p1: "Founded in 2018 by the Pettina family, we build on years of remarkable growth and dedication.",
    story_p2: "We have taken on the responsibility of upholding the rigorous standards that have always defined us: ensuring superior product quality, delivering excellence in our export services and building meaningful, lasting relationships with every client.",
    story_motto: "&ldquo;Grown with passion, exported with dedication.&rdquo;",
    cert_pre: "International Certification",
    cert_sub: "The Global Partnership for Good Agricultural Practices",
    cert_p1: "Since entering international markets, our top priority has been ensuring our products are safe, sustainable and fit for human consumption.",
    cert_p2: "Our <strong>GLOBALG.A.P.</strong> certification reflects this unwavering commitment to international food safety standards.",

    // Terroir — Valle de Uco
    terroir_pre: "Our Terroir",
    terroir_title: "The power of our terroir: the Uco Valley",
    terroir_badge: "Argentina's leading garlic-producing region",
    terroir_intro: "Located at the foot of the Andes Mountains, our production takes place in the heart of the renowned Uco Valley, Mendoza. This exceptional region offers unique natural conditions that directly define the superior quality of our products:",
    terroir_1_t: "Pure Andean snowmelt water",
    terroir_1_d: "Naturally filtered water from the high peaks of the Andes, guaranteeing pure and sustainable irrigation.",
    terroir_2_t: "Privileged microclimate",
    terroir_2_d: "More than 300 days of sunshine per year, paired with a remarkable day-night temperature range that enhances the flavor, color and natural structure of our products.",
    terroir_3_t: "High-altitude excellence",
    terroir_3_d: "Our crops grow at high altitudes and benefit from intense ultraviolet radiation and well-drained alluvial soils.",

    // Products
    port_pre: "Our Products",
    port_title: "Export Offer",
    port_sub: "Conditioned, graded and sized under international food safety standards.",
    var1_badge: "Flagship Product",
    var1_name: "Garlic",
    var1_botanic: "Our product of excellence.",
    var1_desc: "Enhanced by the privileged climate of the Uco Valley, we offer two signature varieties for every need: our <strong>Spring Violet Garlic</strong>, known for its light, balanced and exquisite flavor; and our <strong>Red Garlic</strong>, which captivates with its intensity, characteristic pungency and vibrant color.",
    var1_cal: "From +45 mm to +70 mm",
    var1_vars: "Chinese Purple and Red",
    var1_dest: "Mexico, USA, Brazil, Canada, Spain and Australia",
    var2_badge: "Hybrid Quality",
    var2_name: "Onion",
    var2_botanic: "Hybrid quality in constant expansion.",
    var2_desc: "Our second most important product. We work exclusively with hybrid varieties that deliver more uniform bulbs, greater firmness and excellent post-harvest shelf life. What began supplying the local market is today a fast-growing, high-demand line.",
    var2_cal: "From +50 to 95+ mm",
    var2_vars: "Yellow and red",
    var2_dest: "Brazil, Chile and Europe",
    var3_badge: "Regional Outlook",
    var3_name: "Carrot",
    var3_botanic: "National leadership with regional reach.",
    var3_desc: "Grown from selected hybrid genetics, our carrots stand out for their intense color, natural sweetness and exceptional consistency. Building on our strong track record in the domestic market, we are now planning exports to neighboring countries.",
    var3_dest: "Domestic / Local industry (with export potential to Brazil)",
    spec_lbl_cal: "Sizes:",
    spec_lbl_var: "Varieties:",
    spec_lbl_dest: "Main Destination:",
    btn_req_spec: "Request a Quote",
    btn_contact_spec: "Check Availability",

    // Varietal Program & El Cepillo Trials
    prog_pre: "Varietal Program &amp; Commercial Scale",
    prog_title: "Commercial Varieties, Volumes &amp; Field Trials",
    prog_lbl_vol: "Estimated volume:",
    prog_lbl_win: "Commercial window:",
    prog_lbl_load: "Load per shipment:",
    prog_c1_desc: "High bulb uniformity and single-center genetics. Attractive copper-golden outer skin, firm structure and strong storage potential for international shipping.",
    prog_c1_win: "February to July",
    prog_c1_load: "1,200 mesh bags of 20 kg (24,000 kg)",
    prog_c2_desc: "Vigorous root system and round, uniform globe shape. Stands out for its bright, deep red outer skin, rich internal color and reliable post-harvest performance for fresh export.",
    prog_c2_win: "February to June",
    prog_c2_load: "1,200 mesh bags of 20 kg (24,000 kg)",
    prog_c3_badge: "EL CEPILLO TRIALS &amp; CARROT",
    prog_c3_desc: "In our <strong>El Cepillo</strong> trial plots we validate next-generation hybrids such as <strong>Anillo, Sabroso and Oloroso</strong> (Nunhems), measuring regional adaptation, yield and storage performance.",
    prog_c3_lbl1: "Carrots (domestic market):",
    prog_c3_lbl2: "Genetics:",
    prog_c3_val2: "100% hybrid &amp; certified seeds",

    // Logistics & Reefer
    log_pre: "International Trade",
    log_title: "International Logistics &amp; Shipping",
    log_sub: "We take care of every link from packing to arrival at the agreed port.",
    log_item1_t: "Operating Incoterms: FOB, CIF &amp; FCA",
    log_item1_d: "We ship by sea from the ports of Buenos Aires and San Antonio, Chile, as well as refrigerated door-to-door overland transport worldwide.",
    log_item2_t: "Full Phytosanitary Traceability (SENASA)",
    log_item2_d: "Every lot carries a geo-referenced traceability code, guaranteeing specific Uco Valley origin, free of quarantine pests and compliant with the strictest inspections.",
    log_item3_t: "Registered-Brand Packaging Options",
    log_item3_d: "<strong>10 kg</strong> corrugated carton box with our own export design and <strong>13.6 kg (30 lb)</strong> corrugated carton box with our own design (used for Europe).",
    reefer_card_title: "40 ft Reefer Container Spec Sheet",
    reefer_card_sub: "Standard load values and buyer-configurable parameters",
    reefer_pal_lbl: "Pallet Capacity:",
    reefer_pal_val: "20 pallets (110 boxes each)",
    reefer_box_lbl: "Boxes per Container:",
    reefer_box_val: "2,200 boxes of 10 kg",
    reefer_load_lbl: "Approx. Net Load:",
    reefer_cfg_title: "Buyer-configurable parameters",
    reefer_temp_lbl: "Transit Temperature:",
    reefer_temp_val: "On request (e.g. -2 &deg;C or -3 &deg;C)",
    reefer_hum_lbl: "Relative Humidity:",
    reefer_hum_val: "On request (e.g. 60%)",
    reefer_air_lbl: "Air Exchange:",
    reefer_air_val: "On request (e.g. 25)",
    reefer_ph_temp: "e.g. -2 °C or -3 °C",
    reefer_ph_hum: "e.g. 60%",
    reefer_ph_air: "e.g. 25",

    // Calendar
    cal_pre: "Year-Round Supply",
    cal_title: "Annual Harvest &amp; Export Calendar",
    cal_sub: "Plan your purchases with guaranteed predictability.",
    cal_scroll_hint: "Swipe horizontally to see the full year &rarr;",
    cal_th_var: "Product",
    cal_th_stage: "Stage",
    m1: "Jan", m2: "Feb", m3: "Mar", m4: "Apr", m5: "May", m6: "Jun",
    m7: "Jul", m8: "Aug", m9: "Sep", m10: "Oct", m11: "Nov", m12: "Dec",
    cal_row_harvest: "Harvest",
    cal_row_export: "Export",
    cal_row_avail: "Availability",
    cal_bar_harv: "Harvest",
    cal_bar_exp: "Export",
    cal_bar_avail: "Avail.",
    cal_legend_harvest: "Harvest",
    cal_legend_export: "Export / Product availability",

    // Infrastructure, Plants & Own Seed
    fac_pre: "Production Backing",
    fac_title: "Infrastructure, Plants &amp; Proprietary Seed",
    fac_sub: "Full control of the production cycle: from our own seed to final packing and cold storage.",
    fac1_tag: "Proprietary Seed",
    fac1_name: "Proprietary Seed Genetics",
    fac1_desc: "We select and reproduce our own seed from exclusive genetics, ensuring purity, health, strength and uniformity in every harvest from the very origin.",
    fac2_tag: "Conditioning &amp; Sizing",
    fac2_name: "Tunuy&aacute;n Packing Plant",
    fac2_desc: "Located in Tunuy&aacute;n, equipped with mechanical and manual brushing, root-trimming and sizing lines to condition and pack every lot in our own branded export boxes.",
    fac3_tag: "Post-Harvest Storage",
    fac3_name: "Tunuy&aacute;n Cold Storage",
    fac3_desc: "Our cold storage rooms are located exclusively at our Tunuy&aacute;n plant, with relative humidity control and induced airflow to preserve product vitality and firmness after harvest.",
    gen_tag: "Proprietary Seed",
    gen_title: "Proprietary genetics and full traceability",
    gen_lead: "Every garlic bulb we produce comes exclusively from our own genetics.",
    gen_p0: "Backed by nine years of continuous laboratory research and rigorous field development, we select and reproduce our own seed, ensuring unprecedented product purity, strength and uniformity in every harvest.",
    gen_p1: "By controlling the entire production cycle, from seed generation to final harvest, we guarantee unmatched product uniformity, vigor and excellence.",
    gen_p2: "Every shipment carries our brand: a distinctive seal built through years of dedicated work, innovation and uncompromising quality.",
    gen_community: "We are proud that thousands of people take part in this journey: families whose livelihoods grow alongside our company. Every harvest and every shipment represents the true collective achievement of a committed community working with passion and purpose.",
    proc_pre: "End-to-End Traceability",
    proc_title: "Step by step: from seed to final destination",
    proc_s1: "Genetic development",
    proc_s2: "Field cultivation",
    proc_s3: "Harvest &amp; storage",
    proc_s4: "Packing &amp; conditioning",
    proc_s5: "International distribution",

    // Gallery
    gal_pre: "BioCuyo Gallery",
    gal_title: "Product, Packing &amp; Export",
    gal_sub: "Real photos of our harvest, bulb selection, packing and fields in the Uco Valley.",
    gal_cap1: "Export packing of fresh garlic",
    gal_cap2: "Excellence garlic from the Uco Valley",
    gal_cap3: "Internal firmness and quality",
    gal_cap4: "Bulb selection and sizing",
    gal_cap5: "Harvest and bin storage",
    gal_cap6: "High-firmness hybrid onions",
    gal_cap7: "Hybrid-genetics carrots",
    gal_cap8: "Uniform size and color",
    gal_cap9: "Uco Valley, Mendoza &mdash; Origin",

    // Founder Quote
    founder_quote: "We are very proud to be the second generation continuing this legacy and the first to become direct exporters. Our goal has always been to keep the quality of our garlic production at the very top of the world market.",
    founder_title: "Managing Director &bull; BioCuyo Exportaciones S.A.S.",

    // Calculator
    calc_pre: "Online Comex",
    calc_title: "Quotation &amp; Shipment Simulator",
    calc_sub: "Choose product, packaging and Incoterm to simulate your shipment and send your request directly to our commercial WhatsApp.",
    calc_block_load: "Shipment Configuration",
    calc_block_reefer: "Requested Reefer Parameters <span class=\"quote-optional\">(optional)</span>",
    calc_block_buyer: "Buyer Details",
    calc_lbl_var: "Product",
    calc_opt_v1: "Purple garlic",
    calc_opt_v2: "Red garlic",
    calc_opt_v3: "Yellow onion",
    calc_opt_v4: "Red onion",
    calc_lbl_pack: "Packaging Format",
    calc_lbl_vol: "Estimated Volume (Tons)",
    calc_lbl_inco: "Incoterm",
    calc_opt_fca: "FCA Mendoza",
    calc_lbl_origin: "Origin",
    calc_lbl_port: "Destination Port *",
    calc_ph_port: "Enter destination port (e.g. Santos, Rotterdam, Manzanillo)",
    calc_lbl_company: "Importing Company Name *",
    calc_ph_company: "e.g. Global Fresh Imports Ltd.",
    calc_lbl_contact: "Sales Contact (Full Name) *",
    calc_ph_contact: "e.g. John Smith",
    calc_lbl_email: "Email *",
    calc_ph_email: "name@company.com",
    calc_lbl_phone: "Contact Phone *",
    calc_ph_phone: "+1 305 555-0199",
    calc_out_cont: "Container:",
    calc_out_boxes: "Capacity:",
    calc_out_weight: "Approx. Product:",
    calc_btn_whatsapp: "Request Formal Quote via WhatsApp Comex",

    // Contact
    contact_pre: "International Trade",
    contact_title: "Talk to Our Export Team",
    contact_sub: "We are at your disposal to coordinate annual supply programs and international shipments.",
    contact_card_title: "Headquarters &amp; Operations",
    contact_lbl_loc: "Location:",
    contact_val_loc: "La Argentina 1309, Tunuy&aacute;n &mdash; Uco Valley (Tunuy&aacute;n &amp; San Carlos), Mendoza, Argentina.",
    contact_lbl_tel: "Phones / WhatsApp Comex:",
    contact_val_tel_note: "(Service in ES / EN / PT)",
    contact_lbl_mail: "International Trade Email:",
    contact_lbl_origin: "Production at Origin:",
    contact_val_origin: "In partnership with",
    contact_form_title: "Direct Message",
    contact_ph_name: "Full name / Position",
    contact_ph_mail: "Corporate email",
    contact_ph_comp: "Company and destination country",
    contact_ph_msg: "Specify product requirement, sizes and volume of interest...",
    contact_btn_send: "Send Message to Export Desk",
    contact_sending: "Sending message...",
    contact_alert: "Message sent successfully. The BioCuyo Exportaciones international trade team will contact you shortly.",
    contact_error: "We could not send your message right now. Please reach out directly via WhatsApp or email.",
    form_verify_pending: "Please complete the security verification and try again.",
    form_rate_limit: "Too many recent requests. Please wait a few minutes or contact us directly via WhatsApp.",

    // Footer
    footer_desc: "BioCuyo Exportaciones S.A.S. &mdash; Over 35 years cultivating excellence in the Uco Valley, Mendoza. Direct export of fresh garlic with proprietary seed genetics, guaranteed traceability and international food safety.",
    footer_col_nav: "Navigation",
    footer_col_eco: "Ecosystem",
    footer_col_comex: "Comex Contact",
    footer_rights: "&copy; 2026 <strong>BioCuyo Exportaciones S.A.S.</strong> &mdash; All Rights Reserved.",
    footer_tech: "Built on an ultra-fast static web architecture with zero server cost.",
    whatsapp_float: "WhatsApp Comex"
  },

  pt: {
    // Top Bar
    top_group_label: "Grupo Pettina Agroexportador:",
    top_link_biocuyo: "<strong>BioCuyo Exportaciones S.A.S.</strong> (Comex)",
    top_link_agro: "Agropettina S.A.S. (Produ&ccedil;&atilde;o na Origem)",

    // Header & Navigation
    nav_home: "In&iacute;cio",
    nav_about: "Sobre N&oacute;s",
    nav_valley: "Vale de Uco",
    nav_varieties: "Produtos",
    nav_logistics: "Log&iacute;stica",
    nav_calendar: "Calend&aacute;rio",
    nav_facilities: "Plantas &amp; Semente",
    nav_gallery: "Galeria",
    nav_quote: "Cotador",
    nav_contact: "Contato",
    nav_cta: "Cotar",
    drawer_agro_link: "Ir para Fazenda Agropettina &rarr;",
    drawer_lang_label: "Idioma:",
    drawer_whatsapp: "WhatsApp Comex",

    // Hero
    hero_eyebrow: "Mendoza &bull; Argentina",
    hero_headline: "Nosso legado ao mundo a partir do Vale de Uco",
    hero_lead: "Exportamos mais de <strong>360.000 caixas de alho fresco premium por ano</strong>, com rastreabilidade integral de origem, qualidade na embalagem e log&iacute;stica internacional direta.",
    hero_btn_quote: "Cotar FCA / FOB / CIF",
    hero_btn_specs: "Ver Ficha Log&iacute;stica",
    stat_kg: "Caixas por Ano",
    stat_ha: "Hectares Pr&oacute;prios",
    stat_years_label: "Anos de Trajet&oacute;ria",
    stat_years_unit: " Anos",
    stat_virus: "Semente Gen&eacute;tica Pr&oacute;pria",

    // Synergy Banner
    synergy_badge: "Integra&ccedil;&atilde;o Vertical Agroindustrial",
    synergy_title: "Fazenda Pr&oacute;pria (Agropettina) + Exporta&ccedil;&atilde;o Direta (BioCuyo)",
    synergy_desc: "Sem intermedi&aacute;rios. Nossa empresa produtora <strong>Agropettina S.A.S.</strong> cultiva 350 hectares nos melhores solos do Vale de Uco, e a <strong>BioCuyo Exportaciones S.A.S.</strong> administra o com&eacute;rcio exterior, a rastreabilidade fitossanit&aacute;ria e o envio direto aos principais mercados do mundo.",
    synergy_btn: "Visitar Site da Agropettina",

    // Story & GLOBALG.A.P.
    story_pre: "Nossa Hist&oacute;ria &bull; Desde 2018",
    story_title: "Tradi&ccedil;&atilde;o familiar e voca&ccedil;&atilde;o exportadora",
    story_p1: "Fundada em 2018 pela fam&iacute;lia Pettina, constru&iacute;mos sobre anos de not&aacute;vel crescimento e dedica&ccedil;&atilde;o.",
    story_p2: "Assumimos a responsabilidade de manter os rigorosos padr&otilde;es que sempre nos caracterizaram: garantir qualidade superior em nossos produtos, oferecer excel&ecirc;ncia em nossos servi&ccedil;os de exporta&ccedil;&atilde;o e construir rela&ccedil;&otilde;es significativas e duradouras com cada cliente.",
    story_motto: "&laquo;Cultivado com paix&atilde;o, exportado com dedica&ccedil;&atilde;o&raquo;.",
    cert_pre: "Certifica&ccedil;&atilde;o Internacional",
    cert_sub: "Alian&ccedil;a Global para as Boas Pr&aacute;ticas Agr&iacute;colas",
    cert_p1: "Desde nossa entrada nos mercados internacionais, nossa prioridade tem sido garantir que nossos produtos sejam seguros, sustent&aacute;veis e aptos para o consumo humano.",
    cert_p2: "Nossa certifica&ccedil;&atilde;o <strong>GLOBALG.A.P.</strong> reflete esse compromisso inabal&aacute;vel com os padr&otilde;es internacionais de seguran&ccedil;a alimentar.",

    // Terroir — Valle de Uco
    terroir_pre: "Nosso Terroir",
    terroir_title: "O poder do nosso terroir: o Vale de Uco",
    terroir_badge: "Principal regi&atilde;o produtora de alho da Argentina",
    terroir_intro: "Localizada ao p&eacute; da Cordilheira dos Andes, nossa produ&ccedil;&atilde;o se desenvolve no cora&ccedil;&atilde;o do renomado Vale de Uco, Mendoza. Esta regi&atilde;o excepcional oferece condi&ccedil;&otilde;es naturais &uacute;nicas que definem diretamente a qualidade superior dos nossos produtos:",
    terroir_1_t: "&Aacute;gua pura do degelo andino",
    terroir_1_d: "&Aacute;gua naturalmente filtrada proveniente dos altos cumes dos Andes, que garante uma irriga&ccedil;&atilde;o pura e sustent&aacute;vel.",
    terroir_2_t: "Microclima privilegiado",
    terroir_2_d: "Mais de 300 dias de sol por ano, acompanhados de uma not&aacute;vel amplitude t&eacute;rmica, que potencializam o sabor, a cor e a estrutura natural dos nossos produtos.",
    terroir_3_t: "Excel&ecirc;ncia de altitude",
    terroir_3_d: "Nossos cultivos se desenvolvem em grandes altitudes e se beneficiam de uma intensa radia&ccedil;&atilde;o ultravioleta e de solos aluviais com excelente drenagem.",

    // Products
    port_pre: "Nossos Produtos",
    port_title: "Oferta Export&aacute;vel",
    port_sub: "Acondicionado, classificado e calibrado sob normas internacionais de inocuidade.",
    var1_badge: "Produto Principal",
    var1_name: "Alho",
    var1_botanic: "Nosso produto de excel&ecirc;ncia.",
    var1_desc: "Potencializado pelo clima privilegiado do Vale de Uco, oferecemos duas variedades emblem&aacute;ticas para cada necessidade: nosso <strong>Alho Spring Violeta</strong>, reconhecido pelo sabor leve, equilibrado e requintado; e nosso <strong>Alho Colorado</strong>, que cativa pela intensidade, pic&acirc;ncia caracter&iacute;stica e uma cor vibrante que encanta.",
    var1_cal: "De +45 mm a +70 mm",
    var1_vars: "Chin&ecirc;s Roxo e Colorado",
    var1_dest: "M&eacute;xico, EUA, Brasil, Canad&aacute;, Espanha e Austr&aacute;lia",
    var2_badge: "Qualidade H&iacute;brida",
    var2_name: "Cebola",
    var2_botanic: "Qualidade h&iacute;brida em constante expans&atilde;o.",
    var2_desc: "Nosso segundo produto de maior relev&acirc;ncia. Trabalhamos exclusivamente com variedades h&iacute;bridas que garantem bulbos mais uniformes, maior firmeza e excelente vida &uacute;til p&oacute;s-colheita. O que come&ccedil;ou abastecendo o mercado local hoje se consolida como uma linha em pleno crescimento e alta demanda.",
    var2_cal: "De +50 a 95+ mm",
    var2_vars: "Amarelas e roxas",
    var2_dest: "Brasil, Chile e Europa",
    var3_badge: "Proje&ccedil;&atilde;o Regional",
    var3_name: "Cenoura",
    var3_botanic: "Lideran&ccedil;a nacional com proje&ccedil;&atilde;o regional.",
    var3_desc: "Cultivadas a partir de gen&eacute;tica h&iacute;brida selecionada, nossas cenouras se destacam pela cor intensa, do&ccedil;ura natural e consist&ecirc;ncia excepcional. Gra&ccedil;as &agrave; &oacute;tima experi&ecirc;ncia no mercado interno, hoje projetamos sua exporta&ccedil;&atilde;o para pa&iacute;ses vizinhos.",
    var3_dest: "Nacional / Ind&uacute;stria local (com potencial de exporta&ccedil;&atilde;o para o Brasil)",
    spec_lbl_cal: "Calibres:",
    spec_lbl_var: "Variedades:",
    spec_lbl_dest: "Destino Principal:",
    btn_req_spec: "Solicitar Cota&ccedil;&atilde;o",
    btn_contact_spec: "Consultar Disponibilidade",

    // Varietal Program & El Cepillo Trials
    prog_pre: "Programa Varietal &amp; Escala Comercial",
    prog_title: "Variedades Comerciais, Volumes e Ensaios a Campo",
    prog_lbl_vol: "Volume estimado:",
    prog_lbl_win: "Janela comercial:",
    prog_lbl_load: "Carga por envio:",
    prog_c1_desc: "Alta uniformidade de bulbos e gen&eacute;tica de centro &uacute;nico. Pele externa cobre dourado, estrutura firme e grande potencial de armazenamento para embarques internacionais.",
    prog_c1_win: "Fevereiro a Julho",
    prog_c1_load: "1.200 sacos de 20 kg (24.000 kg)",
    prog_c2_desc: "Sistema radicular vigoroso e formato redondo uniforme. Destaca-se pela pele externa vermelho intenso e brilhante, colora&ccedil;&atilde;o interna marcante e p&oacute;s-colheita confi&aacute;vel para exporta&ccedil;&atilde;o em fresco.",
    prog_c2_win: "Fevereiro a Junho",
    prog_c2_load: "1.200 sacos de 20 kg (24.000 kg)",
    prog_c3_badge: "ENSAIOS &laquo;EL CEPILLO&raquo; &amp; CENOURA",
    prog_c3_desc: "Em nossos lotes de ensaio em <strong>El Cepillo</strong> validamos novas gera&ccedil;&otilde;es h&iacute;bridas como <strong>Anillo, Sabroso e Oloroso</strong> (Nunhems), avaliando adapta&ccedil;&atilde;o regional, produtividade e p&oacute;s-colheita.",
    prog_c3_lbl1: "Cenoura (mercado interno):",
    prog_c3_lbl2: "Gen&eacute;tica:",
    prog_c3_val2: "100% h&iacute;brida e sementes certificadas",

    // Logistics & Reefer
    log_pre: "Com&eacute;rcio Exterior",
    log_title: "Log&iacute;stica Internacional e Embarque",
    log_sub: "Cuidamos de cada elo desde a embalagem at&eacute; a chegada ao porto combinado.",
    log_item1_t: "Incoterms Operativos: FOB, CIF e FCA",
    log_item1_d: "Operamos embarques mar&iacute;timos a partir do porto de Buenos Aires e de San Antonio, Chile, bem como tr&acirc;nsitos terrestres refrigerados porta a porta para todo o mundo.",
    log_item2_t: "Rastreabilidade Fitossanit&aacute;ria Integral (SENASA)",
    log_item2_d: "Cada lote possui c&oacute;digo de rastreabilidade georreferenciado, garantindo origem espec&iacute;fica no Vale de Uco, livre de pragas quarenten&aacute;rias e apto para os controles mais rigorosos.",
    log_item3_t: "Op&ccedil;&otilde;es de Embalagem com Marca Pr&oacute;pria",
    log_item3_d: "Caixa de papel&atilde;o ondulado de <strong>10 kg</strong> com design pr&oacute;prio exportador e caixa de papel&atilde;o ondulado de <strong>13,6 kg (30 libras)</strong> com design pr&oacute;prio (utilizada para a Europa).",
    reefer_card_title: "Ficha T&eacute;cnica Cont&ecirc;iner Reefer 40 p&eacute;s",
    reefer_card_sub: "Valores padr&atilde;o e par&acirc;metros configur&aacute;veis pelo comprador",
    reefer_pal_lbl: "Capacidade de Pallets:",
    reefer_pal_val: "20 pallets (110 caixas cada)",
    reefer_box_lbl: "Caixas por Cont&ecirc;iner:",
    reefer_box_val: "2.200 caixas de 10 kg",
    reefer_load_lbl: "Carga L&iacute;quida Aprox.:",
    reefer_cfg_title: "Par&acirc;metros configur&aacute;veis pelo comprador",
    reefer_temp_lbl: "Temperatura em Tr&acirc;nsito:",
    reefer_temp_val: "A definir (ex. -2 &deg;C ou -3 &deg;C)",
    reefer_hum_lbl: "Umidade Relativa:",
    reefer_hum_val: "A definir (ex. 60%)",
    reefer_air_lbl: "Renova&ccedil;&atilde;o de Ar:",
    reefer_air_val: "A definir (ex. 25)",
    reefer_ph_temp: "ex. -2 °C ou -3 °C",
    reefer_ph_hum: "ex. 60%",
    reefer_ph_air: "ex. 25",

    // Calendar
    cal_pre: "Disponibilidade Anual",
    cal_title: "Calend&aacute;rio Anual de Colheita &amp; Exporta&ccedil;&atilde;o",
    cal_sub: "Planeje suas compras com previsibilidade garantida.",
    cal_scroll_hint: "Deslize horizontalmente para ver o ano inteiro &rarr;",
    cal_th_var: "Produto",
    cal_th_stage: "Etapa",
    m1: "Jan", m2: "Fev", m3: "Mar", m4: "Abr", m5: "Mai", m6: "Jun",
    m7: "Jul", m8: "Ago", m9: "Set", m10: "Out", m11: "Nov", m12: "Dez",
    cal_row_harvest: "Colheita",
    cal_row_export: "Exporta&ccedil;&atilde;o",
    cal_row_avail: "Disponibilidade",
    cal_bar_harv: "Colheita",
    cal_bar_exp: "Export",
    cal_bar_avail: "Disp.",
    cal_legend_harvest: "Colheita",
    cal_legend_export: "Exporta&ccedil;&atilde;o / Disponibilidade de produto",

    // Infrastructure, Plants & Own Seed
    fac_pre: "Respaldo Produtivo",
    fac_title: "Infraestrutura, Plantas &amp; Semente Pr&oacute;pria",
    fac_sub: "Controle integral do ciclo produtivo: da nossa pr&oacute;pria semente at&eacute; a embalagem e conserva&ccedil;&atilde;o final.",
    fac1_tag: "Semente Pr&oacute;pria",
    fac1_name: "Semente Gen&eacute;tica Pr&oacute;pria",
    fac1_desc: "Selecionamos e reproduzimos nossa pr&oacute;pria semente a partir de gen&eacute;tica exclusiva, garantindo pureza, sanidade, for&ccedil;a e uniformidade em cada colheita desde a origem.",
    fac2_tag: "Processamento &amp; Sele&ccedil;&atilde;o",
    fac2_name: "Planta de Embalagem Tunuy&aacute;n",
    fac2_desc: "Localizada em Tunuy&aacute;n, conta com linhas mec&acirc;nicas e manuais de escova&ccedil;&atilde;o, corte de ra&iacute;zes e calibragem para acondicionar e embalar cada lote em nossas caixas de marca pr&oacute;pria, pronto para exporta&ccedil;&atilde;o.",
    fac3_tag: "Conserva&ccedil;&atilde;o P&oacute;s-Colheita",
    fac3_name: "C&acirc;maras Frias Tunuy&aacute;n",
    fac3_desc: "Nossas c&acirc;maras frias est&atilde;o localizadas unicamente em nossa planta de Tunuy&aacute;n, com controle de umidade relativa e fluxo de ar induzido, preservando a vitalidade e consist&ecirc;ncia do produto ap&oacute;s a colheita.",
    gen_tag: "Semente Pr&oacute;pria",
    gen_title: "Gen&eacute;tica pr&oacute;pria e rastreabilidade completa",
    gen_lead: "Cada bulbo de alho que produzimos prov&eacute;m exclusivamente da nossa pr&oacute;pria gen&eacute;tica.",
    gen_p0: "Respaldados por nove anos de pesquisa cont&iacute;nua em laborat&oacute;rio e um rigoroso desenvolvimento a campo, selecionamos e reproduzimos nossa pr&oacute;pria semente, garantindo uma pureza, for&ccedil;a e uniformidade do produto sem precedentes em cada colheita.",
    gen_p1: "Ao controlar todo o ciclo produtivo, desde a gera&ccedil;&atilde;o da semente at&eacute; a colheita final, garantimos uniformidade, vigor e excel&ecirc;ncia do produto incompar&aacute;veis.",
    gen_p2: "Cada envio leva nossa marca: um selo distintivo constru&iacute;do atrav&eacute;s de anos de trabalho dedicado, inova&ccedil;&atilde;o e qualidade sem concess&otilde;es.",
    gen_community: "Temos orgulho de saber que, ao longo de todo este percurso, participam milhares de pessoas: fam&iacute;lias cujo sustento se constr&oacute;i junto ao crescimento da nossa empresa. Cada colheita e cada envio representam a verdadeira conquista coletiva de uma comunidade comprometida, que trabalha com paix&atilde;o e prop&oacute;sito.",
    proc_pre: "Rastreabilidade de Ponta a Ponta",
    proc_title: "Passo a passo: da semente at&eacute; o destino final",
    proc_s1: "Desenvolvimento gen&eacute;tico",
    proc_s2: "Cultivo a campo",
    proc_s3: "Colheita e armazenamento",
    proc_s4: "Embalagem e acondicionamento",
    proc_s5: "Distribui&ccedil;&atilde;o internacional",

    // Gallery
    gal_pre: "Galeria BioCuyo",
    gal_title: "Produto, Embalagem e Exporta&ccedil;&atilde;o",
    gal_sub: "Imagens reais da nossa colheita, sele&ccedil;&atilde;o de bulbos, embalagem e campos no Vale de Uco.",
    gal_cap1: "Embalagem exportadora de alho fresco",
    gal_cap2: "Alho de excel&ecirc;ncia do Vale de Uco",
    gal_cap3: "Firmeza e qualidade interna",
    gal_cap4: "Sele&ccedil;&atilde;o e calibragem",
    gal_cap5: "Colheita e armazenamento em bins",
    gal_cap6: "Cebola h&iacute;brida de alta firmeza",
    gal_cap7: "Cenoura de gen&eacute;tica h&iacute;brida",
    gal_cap8: "Uniformidade de calibre e cor",
    gal_cap9: "Vale de Uco, Mendoza &mdash; Origem",

    // Founder Quote
    founder_quote: "Temos muito orgulho de ser a segunda gera&ccedil;&atilde;o que continua este legado e a primeira a se tornar exportadora direta. Nosso objetivo sempre foi manter a qualidade da nossa produ&ccedil;&atilde;o de alho no mais alto n&iacute;vel do mercado mundial.",
    founder_title: "Diretor Geral &bull; BioCuyo Exportaciones S.A.S.",

    // Calculator
    calc_pre: "Comex Online",
    calc_title: "Cotador e Simula&ccedil;&atilde;o de Embarque",
    calc_sub: "Selecione produto, embalagem e Incoterm para simular seu embarque e enviar sua solicita&ccedil;&atilde;o diretamente ao nosso WhatsApp comercial.",
    calc_block_load: "Configura&ccedil;&atilde;o do Embarque",
    calc_block_reefer: "Par&acirc;metros Reefer solicitados <span class=\"quote-optional\">(opcional)</span>",
    calc_block_buyer: "Dados do Comprador",
    calc_lbl_var: "Produto",
    calc_opt_v1: "Alho roxo",
    calc_opt_v2: "Alho colorado",
    calc_opt_v3: "Cebola amarela",
    calc_opt_v4: "Cebola roxa",
    calc_lbl_pack: "Formato de Embalagem",
    calc_lbl_vol: "Volume Estimado (Toneladas)",
    calc_lbl_inco: "Incoterm",
    calc_opt_fca: "FCA Mendoza",
    calc_lbl_origin: "Origem",
    calc_lbl_port: "Porto de Destino *",
    calc_ph_port: "Digite o porto de destino (ex. Santos, Itajaí, Roterdã)",
    calc_lbl_company: "Nome da Empresa Importadora *",
    calc_ph_company: "Ex: Importadora Brasil Ltda.",
    calc_lbl_contact: "Contato Comercial (Nome e Sobrenome) *",
    calc_ph_contact: "Ex: Carlos Silva",
    calc_lbl_email: "Email *",
    calc_ph_email: "contato@empresa.com.br",
    calc_lbl_phone: "Telefone de Contato *",
    calc_ph_phone: "+55 11 99999-9999",
    calc_out_cont: "Cont&ecirc;iner:",
    calc_out_boxes: "Capacidade:",
    calc_out_weight: "Produto Aproximado:",
    calc_btn_whatsapp: "Solicitar Cota&ccedil;&atilde;o Formal por WhatsApp Comex",

    // Contact
    contact_pre: "Com&eacute;rcio Exterior",
    contact_title: "Fale com Nossa Equipe de Exporta&ccedil;&atilde;o",
    contact_sub: "Estamos &agrave; disposi&ccedil;&atilde;o para coordenar programas de abastecimento anual e embarques internacionais.",
    contact_card_title: "Sede &amp; Opera&ccedil;&otilde;es",
    contact_lbl_loc: "Localiza&ccedil;&atilde;o:",
    contact_val_loc: "La Argentina 1309, Tunuy&aacute;n &mdash; Vale de Uco (Tunuy&aacute;n &amp; San Carlos), Mendoza, Argentina.",
    contact_lbl_tel: "Telefones / WhatsApp Comex:",
    contact_val_tel_note: "(Atendimento em ES / EN / PT)",
    contact_lbl_mail: "Email Com&eacute;rcio Exterior:",
    contact_lbl_origin: "Produ&ccedil;&atilde;o na Origem:",
    contact_val_origin: "Em alian&ccedil;a com",
    contact_form_title: "Mensagem Direta",
    contact_ph_name: "Nome completo / Cargo",
    contact_ph_mail: "Email corporativo",
    contact_ph_comp: "Empresa e País de destino",
    contact_ph_msg: "Especifique produto, calibres e volume de interesse...",
    contact_btn_send: "Enviar Mensagem ao Com&eacute;rcio Exterior",
    contact_sending: "Enviando mensagem...",
    contact_alert: "Mensagem enviada com sucesso. O departamento de Comércio Exterior da BioCuyo Exportaciones entrará em contato em breve.",
    contact_error: "Não foi possível enviar a mensagem no momento. Por favor, entre em contato diretamente pelo WhatsApp ou email.",
    form_verify_pending: "Conclua a verificação de segurança e tente novamente.",
    form_rate_limit: "Muitos envios recentes. Aguarde alguns minutos ou entre em contato diretamente pelo WhatsApp.",

    // Footer
    footer_desc: "BioCuyo Exportaciones S.A.S. &mdash; Mais de 35 anos cultivando excel&ecirc;ncia no Vale de Uco, Mendoza. Exporta&ccedil;&atilde;o direta de alho fresco com semente gen&eacute;tica pr&oacute;pria, rastreabilidade garantida e inocuidade internacional.",
    footer_col_nav: "Navega&ccedil;&atilde;o",
    footer_col_eco: "Ecossistema",
    footer_col_comex: "Contato Comex",
    footer_rights: "&copy; 2026 <strong>BioCuyo Exportaciones S.A.S.</strong> &mdash; Todos os Direitos Reservados.",
    footer_tech: "Desenvolvido com Arquitetura Web Est&aacute;tica Ultrarr&aacute;pida e Custo Zero de Servidor.",
    whatsapp_float: "WhatsApp Comex"
  }
};

let currentLang = 'es';

function t(key) {
  const dict = FULL_TRANSLATIONS[currentLang] || FULL_TRANSLATIONS.es;
  return dict[key] !== undefined ? dict[key] : (FULL_TRANSLATIONS.es[key] || key);
}

function numberLocale() {
  return currentLang === 'en' ? 'en-US' : (currentLang === 'pt' ? 'pt-BR' : 'es-AR');
}

function initFullLanguageSwitcher() {
  const langBtns = document.querySelectorAll('.lang-btn');
  const savedLang = localStorage.getItem('biocuyo_lang') || 'es';
  applyFullLanguage(savedLang);

  langBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const selected = e.currentTarget.getAttribute('data-lang');
      if (selected && FULL_TRANSLATIONS[selected]) {
        applyFullLanguage(selected);
        localStorage.setItem('biocuyo_lang', selected);
      }
    });
  });
}

function applyFullLanguage(lang) {
  currentLang = FULL_TRANSLATIONS[lang] ? lang : 'es';
  const dict = FULL_TRANSLATIONS[currentLang];
  document.documentElement.setAttribute('lang', currentLang);

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang') === currentLang);
  });

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] !== undefined) {
      el.innerHTML = dict[key];
    }
  });

  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const key = el.getAttribute('data-i18n-ph');
    if (dict[key] !== undefined) {
      el.placeholder = dict[key];
    }
  });

  if (typeof refreshCalculator === 'function') {
    refreshCalculator(false);
  }
  if (typeof splitScrubWords === 'function') {
    splitScrubWords();
  }
}

/* ==========================================================================
   4. CONDITIONAL COMEX SHIPMENT CALCULATOR
   ========================================================================== */
const PRODUCT_RULES = {
  ajo: {
    tons: 22,
    units: 2200,
    unitLabel: { es: 'cajas', en: 'boxes', pt: 'caixas' },
    weightSummary: {
      es: '22 toneladas aproximadas',
      en: 'Approx. 22 metric tons',
      pt: '22 toneladas aproximadas'
    },
    packaging: [
      { value: 'caja10', es: 'Caja de cartón de 10 kg', en: '10 kg carton box', pt: 'Caixa de papelão de 10 kg' },
      { value: 'caja13', es: 'Caja de cartón de 13,6 kg (30 libras)', en: '13.6 kg (30 lb) carton box', pt: 'Caixa de papelão de 13,6 kg (30 libras)' }
    ]
  },
  cebolla: {
    tons: 24,
    units: 1200,
    unitLabel: { es: 'bolsas', en: 'bags', pt: 'sacos' },
    weightSummary: {
      es: '24 toneladas de producto',
      en: '24 metric tons of product',
      pt: '24 toneladas de produto'
    },
    packaging: [
      { value: 'bolsa20', es: 'Bolsa rejilla de 20 kg', en: '20 kg mesh bag', pt: 'Saco de rede de 20 kg' }
    ]
  }
};

function getProductType() {
  const v = document.getElementById('calcVariety')?.value || 'ajo_morado';
  return v.startsWith('cebolla') ? 'cebolla' : 'ajo';
}

function initComexCalculator() {
  const form = document.getElementById('comexCalcForm');
  if (!form) return;

  const varietySelect = document.getElementById('calcVariety');
  const incotermSelect = document.getElementById('calcIncoterm');

  varietySelect?.addEventListener('change', () => refreshCalculator(true));
  incotermSelect?.addEventListener('change', () => refreshCalculator(false));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendQuotation();
  });

  refreshCalculator(true);
}

function refreshCalculator(resetPackaging = false) {
  const packingSelect = document.getElementById('calcPackaging');
  const volumeInput = document.getElementById('calcVolume');
  const incotermSelect = document.getElementById('calcIncoterm');
  const originGroup = document.getElementById('calcOriginGroup');
  const portGroup = document.getElementById('calcPortGroup');
  const portInput = document.getElementById('calcPort');
  if (!packingSelect) return;

  const type = getProductType();
  const rules = PRODUCT_RULES[type];

  // Rebuild allowed packaging options
  const previous = resetPackaging ? null : packingSelect.value;
  packingSelect.innerHTML = '';
  rules.packaging.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.value;
    opt.textContent = p[currentLang] || p.es;
    packingSelect.appendChild(opt);
  });
  if (previous && rules.packaging.some(p => p.value === previous)) {
    packingSelect.value = previous;
  }

  // Fixed non-editable estimated volume
  const tonsWord = currentLang === 'en' ? 'tons' : 'toneladas';
  if (volumeInput) volumeInput.value = `${rules.tons} ${tonsWord}`;

  // Incoterm rule: FCA => fixed origin Mendoza & hide port; FOB/CIF => show free-text destination port
  const isFCA = (incotermSelect?.value || 'FCA') === 'FCA';
  if (originGroup) originGroup.hidden = !isFCA;
  if (portGroup) portGroup.hidden = isFCA;
  if (portInput) portInput.required = !isFCA;

  // Dynamic summary box
  const loc = numberLocale();
  const containerLabel = currentLang === 'en'
    ? '40 ft Container'
    : (currentLang === 'pt' ? 'Contêiner de 40 pés' : 'Contenedor de 40 pies');
  const elCont = document.getElementById('outputContainers');
  const elBoxes = document.getElementById('outputBoxes');
  const elWeight = document.getElementById('outputGrossWeight');

  if (elCont) elCont.textContent = containerLabel;
  if (elBoxes) elBoxes.textContent = `${rules.units.toLocaleString(loc)} ${rules.unitLabel[currentLang] || rules.unitLabel.es}`;
  if (elWeight) elWeight.textContent = rules.weightSummary[currentLang] || rules.weightSummary.es;
}

function sendQuotation() {
  const form = document.getElementById('comexCalcForm');
  const statusEl = document.getElementById('calcStatus');
  if (statusEl) statusEl.hidden = true;

  // Anti-spam honeypot check
  const honey = form.querySelector('input[name="_honey"]');
  if (honey && honey.value.trim() !== '') return;

  const required = Array.from(form.querySelectorAll('[required]')).filter(el => !el.closest('[hidden]'));
  for (const el of required) {
    if (!el.checkValidity()) {
      el.reportValidity();
      el.focus();
      return;
    }
  }

  // Turnstile token check (synchronous so window.open is never blocked by mobile pop-up blockers)
  let turnstileToken = '';
  if (turnstileState.enabled) {
    turnstileToken = getReadyTurnstileToken('quote');
    if (!turnstileToken) {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'form-status-msg is-loading';
        statusEl.textContent = t('form_verify_pending');
      }
      return;
    }
  }

  const val = id => (document.getElementById(id)?.value || '').trim();
  const selText = id => {
    const s = document.getElementById(id);
    return s?.options[s.selectedIndex]?.text || '';
  };

  const type = getProductType();
  const rules = PRODUCT_RULES[type];
  const incoterm = val('calcIncoterm');
  const isFCA = incoterm === 'FCA';
  const units = `${rules.units.toLocaleString(numberLocale())} ${rules.unitLabel[currentLang] || rules.unitLabel.es}`;

  const L = {
    es: {
      hi: 'Hola BioCuyo Exportaciones, solicito cotización formal:',
      prod: 'Producto', pack: 'Formato de empaque', load: 'Resumen de embarque',
      inco: 'Incoterm', origin: 'Origen', port: 'Puerto de destino',
      temp: 'Temperatura en tránsito', hum: 'Humedad relativa', air: 'Renovación de aire',
      company: 'Empresa importadora', contact: 'Referente comercial', email: 'Email', phone: 'Teléfono',
      cont: 'Contenedor de 40 pies'
    },
    en: {
      hi: 'Hello BioCuyo Exportaciones, I request a formal quotation:',
      prod: 'Product', pack: 'Packaging format', load: 'Shipment summary',
      inco: 'Incoterm', origin: 'Origin', port: 'Destination port',
      temp: 'Transit temperature', hum: 'Relative humidity', air: 'Air exchange',
      company: 'Importing company', contact: 'Sales contact', email: 'Email', phone: 'Phone',
      cont: '40 ft container'
    },
    pt: {
      hi: 'Olá BioCuyo Exportaciones, solicito cotação formal:',
      prod: 'Produto', pack: 'Formato de embalagem', load: 'Resumo de embarque',
      inco: 'Incoterm', origin: 'Origem', port: 'Porto de destino',
      temp: 'Temperatura em trânsito', hum: 'Umidade relativa', air: 'Renovação de ar',
      company: 'Empresa importadora', contact: 'Contato comercial', email: 'Email', phone: 'Telefone',
      cont: 'Contêiner de 40 pés'
    }
  }[currentLang] || {};

  const weightSummary = rules.weightSummary[currentLang] || rules.weightSummary.es;
  const lines = [
    L.hi,
    `• ${L.prod}: ${selText('calcVariety')}`,
    `• ${L.pack}: ${selText('calcPackaging')}`,
    `• ${L.load}: ${L.cont}, ${units}, ${weightSummary}`,
    `• ${L.inco}: ${isFCA ? 'FCA Mendoza' : incoterm}`,
    isFCA ? `• ${L.origin}: Mendoza, Argentina` : `• ${L.port}: ${val('calcPort')}`
  ];

  const temp = val('calcTemp');
  const hum = val('calcHum');
  const air = val('calcAir');
  if (temp) lines.push(`• ${L.temp}: ${temp}`);
  if (hum) lines.push(`• ${L.hum}: ${hum}`);
  if (air) lines.push(`• ${L.air}: ${air}`);

  lines.push('');
  lines.push(`• ${L.company}: ${val('calcCompany')}`);
  lines.push(`• ${L.contact}: ${val('calcContact')}`);
  lines.push(`• ${L.email}: ${val('calcEmail')}`);
  lines.push(`• ${L.phone}: ${val('calcPhone')}`);

  // Registrar cotización en servidor seguro (Cloudflare Pages Function -> Sheets + Email corporativo)
  if (window.location.protocol !== 'file:') {
    submitToSecureApi(
      {
        tipo: 'cotizacion',
        _honey: '',
        turnstileToken,
        empresa: val('calcCompany'),
        referente: val('calcContact'),
        email: val('calcEmail'),
        telefono: val('calcPhone'),
        producto: selText('calcVariety'),
        empaque: selText('calcPackaging'),
        resumen: `${L.cont}, ${units}, ${weightSummary}`,
        incoterm: isFCA ? 'FCA Mendoza' : incoterm,
        puerto: isFCA ? 'Mendoza, Argentina' : val('calcPort'),
        temperatura: temp || '-',
        humedad: hum || '-',
        aire: air || '-',
        idioma: currentLang.toUpperCase()
      },
      { keepalive: true }
    )
      .then((result) => {
        if (result.status === 429 && statusEl) {
          statusEl.hidden = false;
          statusEl.className = 'form-status-msg is-error';
          statusEl.textContent = t('form_rate_limit');
        }
      })
      .catch(() => { });

    if (turnstileState.enabled) {
      resetTurnstile('quote');
    }
  }

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(url, '_blank', 'noopener');
}

/* Pre-select product when clicking "Solicitar Cotización" from product cards */
function initProductQuickSelect() {
  document.querySelectorAll('[data-select-product]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetVal = btn.getAttribute('data-select-product');
      const select = document.getElementById('calcVariety');
      if (select && targetVal) {
        select.value = targetVal;
        refreshCalculator(true);
      }
    });
  });
}

/* ==========================================================================
   5. STATS COUNTER ANIMATION
   ========================================================================== */
function runCounterElement(el) {
  const target = parseFloat(el.getAttribute('data-target'));
  const prefix = el.getAttribute('data-prefix') || '';
  const loc = numberLocale();
  const duration = 1500;
  const startTime = performance.now();

  function tick(now) {
    const p = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(2, -10 * p);
    const current = Math.floor(eased * target);
    el.textContent = `${prefix}${current.toLocaleString(loc)}`;
    if (p < 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = `${prefix}${target.toLocaleString(loc)}`;
    }
  }
  requestAnimationFrame(tick);
}

function initCounters() {
  const counters = document.querySelectorAll('.counter[data-target]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        if (el.dataset.counted === '1') {
          obs.unobserve(el);
          return;
        }
        el.dataset.counted = '1';
        runCounterElement(el);
        obs.unobserve(el);
      }
    });
  }, { threshold: 0.25 });

  counters.forEach(c => {
    if (!c.closest('#heroActTwo') || window.innerWidth <= 900) {
      observer.observe(c);
    }
  });
}

/* ==========================================================================
   6. GALLERY LIGHTBOX
   ========================================================================== */
function initGalleryLightbox() {
  const box = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const caption = document.getElementById('lightboxCaption');
  const closeBtn = document.getElementById('lightboxClose');
  if (!box || !img) return;

  const close = () => {
    box.hidden = true;
    img.src = '';
    if (caption) caption.textContent = '';
    document.body.style.overflow = '';
  };

  document.querySelectorAll('.gallery-item').forEach(item => {
    const thumb = item.querySelector('img');
    const figcap = item.querySelector('figcaption');
    if (!thumb) return;
    const openItem = () => {
      img.src = thumb.src;
      img.alt = thumb.alt;
      if (caption) caption.textContent = figcap?.textContent || thumb.alt || '';
      box.hidden = false;
      document.body.style.overflow = 'hidden';
    };
    item.addEventListener('click', openItem);
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openItem();
      }
    });
  });

  closeBtn?.addEventListener('click', close);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
}

/* ==========================================================================
   7. CONTACT FORM (Verified Server Delivery via Cloudflare Pages Function)
   ========================================================================== */
function initContactForm() {
  const form = document.getElementById('contactForm');
  const submitBtn = document.getElementById('contactSubmitBtn');
  const statusEl = document.getElementById('contactStatus');
  if (!form) return;

  const setStatus = (type, text) => {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.className = `form-status-msg is-${type}`;
    statusEl.textContent = text;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Anti-spam honeypot check
    const honey = form.querySelector('input[name="_honey"]');
    if (honey && honey.value.trim() !== '') return;

    if (navigator.onLine === false) {
      setStatus('error', t('contact_error'));
      return;
    }

    const name = document.getElementById('contactName')?.value.trim() || '';
    const email = document.getElementById('contactEmail')?.value.trim() || '';
    const company = document.getElementById('contactCompany')?.value.trim() || '';
    const message = document.getElementById('contactMessage')?.value.trim() || '';

    if (submitBtn) submitBtn.disabled = true;
    setStatus('loading', t('contact_sending'));

    let tokenConsumed = false;
    try {
      let turnstileToken = '';
      if (turnstileState.enabled) {
        turnstileToken = await waitForTurnstileToken('contact', 4000);
        if (!turnstileToken) {
          setStatus('loading', t('form_verify_pending'));
          return;
        }
      }

      tokenConsumed = true;
      const result = await submitToSecureApi({
        tipo: 'mensaje',
        _honey: '',
        turnstileToken,
        nombre: name,
        email,
        empresa: company,
        mensaje: message,
        idioma: currentLang.toUpperCase()
      });

      if (result.ok) {
        form.reset();
        setStatus('success', t('contact_alert'));
      } else if (result.status === 429) {
        setStatus('error', t('form_rate_limit'));
      } else if (result.status === 403 && result.data?.error === 'captcha_failed') {
        setStatus('loading', t('form_verify_pending'));
      } else {
        setStatus('error', t('contact_error'));
      }
    } catch {
      setStatus('error', t('contact_error'));
    } finally {
      if (turnstileState.enabled && tokenConsumed) {
        resetTurnstile('contact');
      }
      if (submitBtn) {
        setTimeout(() => {
          submitBtn.disabled = false;
        }, 1200);
      }
    }
  });
}
