/**
 * BIO CUYO EXPORTACIONES S.A.S. — Editorial Agritech Interactive Engine
 * Signature Preloader, Scroll Chrome, Full-Page Multilingual Engine (ES / EN / PT),
 * Conditional Comex Calculator, Editorial Gallery Lightbox & AgroPettina Redesign Modal.
 */

// Número de WhatsApp comercial oficial
const WHATSAPP_NUMBER = '5492622506118';

// Cambiar a false cuando agropettina.com esté publicado para abrir el sitio directamente
const AGROPETTINA_UNDER_REDESIGN = true;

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
  if (!document.getElementById('quoteTurnstile') && !document.getElementById('contactTurnstile')) return;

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

  const slots = [
    { key: 'quote', el: document.getElementById('quoteTurnstile') },
    { key: 'contact', el: document.getElementById('contactTurnstile') }
  ];

  slots.forEach(({ key, el }) => {
    if (!el || turnstileState.widgets[key] !== null) return;
    turnstileState.widgets[key] = window.turnstile.render(el, {
      sitekey: turnstileState.siteKey,
      theme: 'light',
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
  triggerHeroReveals();
  initScrollChrome();
  initMobileDrawer();
  initScrollReveals();
  initTurnstile();
  initFullLanguageSwitcher();
  initComexCalculator();
  initProductQuickSelect();
  initCounters();
  initGalleryLightbox();
  initAgroRedesignModal();
  initContactForm();
});

/* ==========================================================================
   00. INSTANT HERO EDITORIAL ENTRANCE
   ========================================================================== */
function triggerHeroReveals() {
  const heroEls = document.querySelectorAll('.hero-section [data-reveal]');
  if (!heroEls.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    heroEls.forEach(el => el.classList.add('is-visible'));
    return;
  }

  requestAnimationFrame(() => {
    heroEls.forEach(el => {
      const rawDelay = parseInt(el.getAttribute('data-delay') || '0', 10);
      const delay = Math.min(Math.round(rawDelay * 0.55), 160);
      if (delay > 0) {
        setTimeout(() => el.classList.add('is-visible'), delay);
      } else {
        el.classList.add('is-visible');
      }
    });
  });
}

/* ==========================================================================
   01. SCROLL CHROME: HEADER STATE, PROGRESS BAR, PARALLAX & ACTIVE NAV
   ========================================================================== */
function initScrollChrome() {
  const header = document.getElementById('topHeader');
  const progressBar = document.getElementById('scrollProgressBar');
  const heroImg = document.getElementById('heroParallaxImg');
  const backToTopBtn = document.getElementById('backToTopBtn');
  const navLinks = Array.from(document.querySelectorAll('#desktopNav a[href^="#"]'));
  const sections = navLinks
    .map(link => ({ link, el: document.querySelector(link.getAttribute('href')) }))
    .filter(item => item.el);

  let ticking = false;

  function onScroll() {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    header?.classList.toggle('scrolled', scrollY > 70);
    backToTopBtn?.classList.toggle('visible', scrollY > 450);

    if (progressBar && docHeight > 0) {
      const pct = Math.min((scrollY / docHeight) * 100, 100);
      progressBar.style.width = `${pct}%`;
    }

    if (heroImg && scrollY < window.innerHeight * 1.25) {
      heroImg.style.transform = `translate3d(0, ${scrollY * 0.16}px, 0) scale(1.03)`;
    }

    const probe = scrollY + 170;
    let activeLink = null;
    for (const item of sections) {
      if (item.el.offsetTop <= probe) {
        activeLink = item.link;
      }
    }
    navLinks.forEach(l => l.classList.toggle('active', l === activeLink));

    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });

  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  onScroll();
}

/* ==========================================================================
   02. MOBILE FULLSCREEN DRAWER & SCROLL REVEALS
   ========================================================================== */
function initMobileDrawer() {
  const toggleBtn = document.getElementById('mobileMenuToggle');
  const drawer = document.getElementById('mobileDrawer');
  const header = document.getElementById('topHeader');
  if (!toggleBtn || !drawer) return;

  function setDrawer(open) {
    toggleBtn.classList.toggle('is-open', open);
    drawer.classList.toggle('is-open', open);
    header?.classList.toggle('drawer-active', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('drawer-open', open);
  }

  toggleBtn.addEventListener('click', () => {
    setDrawer(!drawer.classList.contains('is-open'));
  });

  drawer.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setDrawer(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      setDrawer(false);
    }
  });
}

function initScrollReveals() {
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]')).filter(
    el => !el.closest('.hero-section')
  );
  if (!revealEls.length) return;

  const showEl = (el) => {
    if (el.classList.contains('is-visible')) return;
    const delay = Math.min(parseInt(el.getAttribute('data-delay') || '0', 10), 140);
    if (delay > 0) {
      setTimeout(() => el.classList.add('is-visible'), delay);
    } else {
      el.classList.add('is-visible');
    }
  };

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        showEl(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '0px 0px 100px 0px' });

  revealEls.forEach(el => observer.observe(el));

  // Failsafe for fast anchor jumps so no visible or above-viewport section stays hidden
  const revealInOrAboveViewport = () => {
    const limit = window.innerHeight + 100;
    revealEls.forEach(el => {
      if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top <= limit) {
        el.classList.add('is-visible');
        observer.unobserve(el);
      }
    });
  };

  window.addEventListener('scroll', revealInOrAboveViewport, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(revealInOrAboveViewport, 60));
  revealInOrAboveViewport();
}

/* ==========================================================================
   03. FULL-PAGE TRANSLATION DICTIONARY (ES / EN / PT)
   ========================================================================== */
const FULL_TRANSLATIONS = {
  es: {
    // Top & Navigation
    top_link_biocuyo: "Bio Cuyo Exportaciones S.A.S. (Comex)",
    top_link_agro: "Agropettina S.A.S. (Producci&oacute;n en Origen) &#8599;",
    nav_home: "Inicio",
    nav_about: "Nosotros",
    nav_valley: "Valle de Uco",
    nav_varieties: "Productos",
    nav_logistics: "Log&iacute;stica",
    nav_calendar: "Calendario",
    nav_facilities: "Plantas &amp; Semilla",
    nav_gallery: "Galer&iacute;a",
    nav_quote: "Cotizador",
    nav_faq: "Preguntas Frecuentes",
    nav_contact: "Contacto",
    nav_cta: "Cotizar",
    drawer_agro_link: "Ir a Finca Agropettina &rarr;",

    // Hero
    hero_eyebrow: "Mendoza &bull; Argentina",
    hero_headline_1: "Nuestro legado al mundo",
    hero_headline_2: "desde el Valle de Uco",
    hero_lead: "Exportamos m&aacute;s de <strong>360.000 cajas de ajo fresco premium al a&ntilde;o</strong>, trazabilidad integral de origen, calidad en empaque y log&iacute;stica internacional directa.",
    hero_btn_quote: "Cotizar FCA / FOB / CIF",
    hero_btn_specs: "Ver Ficha Log&iacute;stica",
    stat_kg: "Cajas al A&ntilde;o",
    stat_ha: "Hect&aacute;reas Propias",
    stat_years_label: "A&ntilde;os de Trayectoria",
    stat_virus: "Semilla Gen&eacute;tica Propia",

    // Stage I: Nosotros, Sinergia, Historia & GLOBALG.A.P.
    about_idx: "[ 01 &mdash; NOSOTROS ]",
    synergy_badge: "Integraci&oacute;n Vertical Agroindustrial",
    synergy_title: "Un equipo desde origen junto con AgroPettina SAS",
    synergy_desc: "En <strong>Bio Cuyo</strong> concebimos la exportaci&oacute;n desde el origen. Trabajamos en sinergia con nuestra empresa productora para planificar, desde la cosecha, exactamente qu&eacute; mercader&iacute;a ofrecer a nuestros clientes y lo que est&aacute; buscando el comercio.",
    synergy_btn: "Visitar Web de Agropettina",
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
    terroir_idx: "[ 02 &mdash; NUESTRO TERRU&Ntilde;O ]",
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
    port_idx: "[ 01 &mdash; NUESTROS PRODUCTOS ]",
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

    // Nuevas líneas: Nueces + Vinos Delator de Sueños
    nl_badge: "Nuevo",
    nl_title: "Nuevos productos, nuevos mercados",
    nl_sub: "Sumamos a nuestra oferta exportable dos nuevas líneas que llevan la identidad del Valle de Uco a nuevos destinos: <strong>nueces</strong> y <strong>vinos de autor</strong>.",
    nut_kicker: "Nueva línea &bull; Frutos secos",
    nut_title: "Nueces del Valle de Uco",
    nut_desc1: "Ampliamos nuestra oferta exportable incorporando la comercialización internacional de nueces producidas en el Valle de Uco, Mendoza, una región reconocida por su tradición y potencial agrícola.",
    nut_desc2: "Trabajamos con variedades regionales como <strong>Chandler</strong> y <strong>Hartley</strong>, seleccionadas de acuerdo con la disponibilidad y las características de la producción local.",
    nut_pres_title: "Presentaciones adaptadas a cada mercado",
    nut_pres1: "Nuez con cáscara <em>(in-shell)</em>",
    nut_pres2: "Nuez pelada en mariposa <em>(halves)</em>",
    nut_pres3: "Nuez pelada en cuartos y trozos <em>(pieces)</em>",
    nut_vars: "Chandler y Hartley",
    nut_lbl_color: "Color de pulpa:",
    nut_color: "Extra Light a Light Amber",
    nut_lbl_origin: "Origen:",
    nut_origin: "Valle de Uco, Mendoza",
    nut_desc3: "A través de esta incorporación, buscamos acercar la calidad y el trabajo de los productores del Valle de Uco a nuevos destinos internacionales, generando oportunidades comerciales y ampliando la presencia de los productos de nuestra región en el mundo.",
    nut_fig1: "Variedades, calibres y formatos",
    nut_fig2: "Pulpa: color, forma y textura",
    fig_open: "Ampliar &#8599;",
    wine_kicker: "Nueva línea &bull; Vinos de autor",
    wine_desc1: "Nuestra historia nació entre cultivos de ajo, con la pasión de quienes trabajan la tierra. Hoy esa misma pasión se complementa con un producto que representa el corazón de Mendoza: <strong>el vino</strong>.",
    wine_desc2: "Incorporamos <strong>Delator de Sueños</strong> a nuestra propuesta comercial internacional: vinos de altura de San Carlos, Valle de Uco, de producción limitada, que invitan a descubrir en cada copa la esencia de nuestra región.",
    wine_lbl_origin: "Origen:",
    wine_origin: "San Carlos, Valle de Uco",
    wine_lbl_alt: "Altitud:",
    wine_alt: "1.085 a 1.100 msnm",
    wine_lbl_prod: "Producción:",
    wine_prod: "1.200 a 2.400 botellas por vino",
    wine_lbl_maker: "Enólogo:",
    wine_lbl_market: "Comercialización:",
    wine_market: "Nacional e internacional",
    wine_btn_quote: "Cotizar Vinos",
    wine_note: "Consultas sobre la línea Delator de Sueños: <a href=\"mailto:fabricio@biocuyo.company\">fabricio@biocuyo.company</a> &middot; Instagram <a href=\"https://www.instagram.com/delator_de_suenos/\" target=\"_blank\" rel=\"noopener\">@delator_de_suenos</a>",
    wl_origin: "Origen",
    wl_alt: "Altitud",
    wl_alc: "Alcohol",
    wl_make: "Elaboración",
    wl_sheet: "Ficha técnica PDF &#8599;",
    w_malbec_alt: "1.085 msnm",
    w_malbec_alc: "13,5% vol.",
    w_malbec_make: "12 meses en concreto",
    w_bonarda_alt: "1.100 msnm",
    w_bonarda_alc: "13,6% vol.",
    w_bonarda_make: "5 meses en roble neutro",
    w_bequignol_alt: "1.085 msnm",
    w_bequignol_alc: "12,3% vol.",
    w_bequignol_make: "6 meses en concreto",
    w_rosado_alt: "1.085 msnm",
    w_rosado_alc: "10,8% vol.",
    w_rosado_make: "Inoxidable, fermentado a 13&ndash;15 &deg;C",
    w_blanco_alt: "1.100 msnm",
    w_blanco_alc: "12,5% vol.",
    w_blanco_make: "5 meses en concreto sobre lías finas",
    w_naranjo_alt: "1.100 msnm",
    w_naranjo_alc: "12,1% vol.",
    w_naranjo_make: "4 meses con pieles + 3 en barrica",

    // Logistics & Reefer
    log_pre: "Comercio Exterior",
    log_idx: "[ 01 &mdash; COMERCIO EXTERIOR ]",
    log_title: "Log&iacute;stica Internacional y Embarque",
    log_sub: "Cuidamos cada eslab&oacute;n desde el empaque hasta el arribo del puerto convenido.",
    log_item1_t: "Incoterms Operativos: FOB, CIF y FCA",
    log_item1_d: "Operamos despachos mar&iacute;timos desde el puerto de Buenos Aires y San Antonio, Chile, as&iacute; como tr&aacute;nsitos terrestres refrigerados puerta a puerta para todo el mundo.",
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
    cal_idx: "[ 02 &mdash; DISPONIBILIDAD ANUAL ]",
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

    // Infrastructure, Plants & Own Seed
    fac_idx: "[ 03 &mdash; RESPALDO PRODUCTIVO ]",
    fac_title: "Infraestructura, Plantas &amp; Semilla Propia",
    fac_sub: "Control integral del ciclo productivo: desde nuestra propia semilla hasta el empaque y conservaci&oacute;n final.",
    fac1_tag: "Semilla Propia",
    fac1_name: "Semilla Gen&eacute;tica Propia",
    fac1_desc: "Seleccionamos y reproducimos nuestra propia semilla a partir de gen&eacute;tica exclusiva, asegurando pureza, sanidad, fortaleza y uniformidad en cada cosecha desde el origen.",
    fac2_tag: "Acondicionamiento",
    fac2_name: "Planta de Empaque Tunuy&aacute;n",
    fac2_desc: "Ubicada en Tunuy&aacute;n, cuenta con l&iacute;neas mec&aacute;nicas y manuales de cepillado, corte de ra&iacute;ces y calibrado para acondicionar y empacar cada lote en nuestras cajas con marca propia, listo para exportaci&oacute;n.",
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

    // Gallery & Founder Quote
    gal_idx: "[ 04 &mdash; GALER&Iacute;A BIO CUYO ]",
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
    founder_quote: "Estamos muy orgullosos de poder ser la segunda generaci&oacute;n que contin&uacute;a con este legado y la primera en convertirse en exportadores directos. Nuestro objetivo ha sido siempre mantener la calidad de nuestra producci&oacute;n de ajo en lo m&aacute;s alto del mercado mundial.",
    founder_title: "Director General &bull; Bio Cuyo Exportaciones S.A.S.",

    // Calculator
    calc_idx: "[ 02 &mdash; COMEX ONLINE ]",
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
    calc_opt_v5: "Nuez con cáscara",
    calc_opt_v6: "Nuez mariposa (halves)",
    calc_opt_v7: "Nuez cuartos y trozos (pieces)",
    calc_opt_v8: "Vinos Delator de Sueños",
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
    contact_idx: "[ 01 &mdash; COMERCIO EXTERIOR ]",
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
    contact_lbl_name: "Nombre y Cargo *",
    contact_lbl_comp: "Empresa / Pa&iacute;s *",
    contact_lbl_msg: "Consulta *",
    contact_ph_name: "Nombre completo / Cargo",
    contact_ph_mail: "Correo electrónico corporativo",
    contact_ph_comp: "Empresa y País de destino",
    contact_ph_msg: "Especifique requerimiento de producto, calibres y volumen de interés...",
    contact_btn_send: "Enviar Mensaje a Comercio Exterior",
    contact_sending: "Enviando mensaje...",
    contact_alert: "Mensaje enviado con éxito. El departamento de Comercio Exterior de Bio Cuyo Exportaciones se comunicará a la brevedad.",
    contact_error: "No pudimos enviar el mensaje en este momento. Por favor escribinos directamente por WhatsApp o por email.",
    form_verify_pending: "Completá la verificación de seguridad y volvé a intentarlo.",
    form_rate_limit: "Se realizaron demasiados envíos recientes. Por favor aguardá unos minutos o escribinos directamente por WhatsApp.",

    // FAQ
    faq_idx: "[ 03 &mdash; PREGUNTAS FRECUENTES ]",
    faq_title: "Preguntas Frecuentes sobre Exportaci&oacute;n",
    faq_sub: "Respuestas directas sobre variedades, certificaciones, capacidad de contenedor Reefer 40 pies, Incoterms y estacionalidad.",
    faq_q1: "&iquest;Qu&eacute; variedades de ajo fresco y hortalizas exporta Bio Cuyo Exportaciones S.A.S.?",
    faq_a1: "Exportamos principalmente <strong>ajo fresco pr&eacute;mium</strong> en dos variedades emblem&aacute;ticas &mdash;<strong>Ajo Spring Violeta (Chino Morado)</strong> y <strong>Ajo Colorado</strong>&mdash; en calibres desde <strong>+45 mm hasta +70 mm</strong>. Tambi&eacute;n producimos y exportamos <strong>cebolla h&iacute;brida</strong> (amarilla y roja, calibres +50 a 95+ mm) y cultivamos <strong>zanahoria h&iacute;brida</strong> para el mercado nacional con proyecci&oacute;n de exportaci&oacute;n a Brasil.",
    faq_q2: "&iquest;D&oacute;nde se produce la mercader&iacute;a y qu&eacute; relaci&oacute;n tiene Bio Cuyo con AgroPettina S.A.S.?",
    faq_a2: "Toda la producci&oacute;n proviene de <strong>350 hect&aacute;reas propias</strong> en el <strong>Valle de Uco, Mendoza, Argentina</strong> (El Cepillo, San Carlos y Tunuy&aacute;n), al pie de la Cordillera de los Andes. Bio Cuyo Exportaciones S.A.S. (comercio exterior) opera en integraci&oacute;n vertical directa con <strong>AgroPettina S.A.S.</strong> (producci&oacute;n en origen) dentro del Grupo Pettina, con m&aacute;s de 35 a&ntilde;os de trayectoria familiar y 100% semilla gen&eacute;tica propia.",
    faq_q3: "&iquest;Con qu&eacute; certificaciones internacionales de inocuidad cuentan?",
    faq_a3: "Contamos con certificaci&oacute;n internacional <strong>GLOBALG.A.P.</strong> (Alianza Global para las Buenas Pr&aacute;cticas Agr&iacute;colas) y trazabilidad integral de punta a punta: desde el desarrollo de nuestra semilla gen&eacute;tica propia (respaldado por 9 a&ntilde;os de investigaci&oacute;n en laboratorio y campo) hasta el acondicionamiento en nuestra planta de empaque en Tunuy&aacute;n y la distribuci&oacute;n internacional.",
    faq_q4: "&iquest;En qu&eacute; meses del a&ntilde;o hay disponibilidad de ajo y cebolla para exportaci&oacute;n?",
    faq_a4: "El <strong>ajo fresco</strong> se cosecha en <strong>octubre y noviembre</strong> y se exporta de <strong>noviembre a julio</strong> (enero a julio y noviembre a diciembre). La <strong>cebolla h&iacute;brida</strong> se cosecha en <strong>febrero y noviembre</strong> con exportaci&oacute;n de <strong>febrero a julio</strong>. La <strong>zanahoria h&iacute;brida</strong> se cosecha en <strong>marzo y octubre</strong> con disponibilidad de <strong>marzo a mayo</strong> y de <strong>octubre a diciembre</strong>.",
    faq_q5: "&iquest;Cu&aacute;l es la capacidad est&aacute;ndar de un contenedor Reefer de 40 pies?",
    faq_a5: "Para <strong>ajo fresco</strong>, un contenedor Reefer de 40 pies carga <strong>20 pallets</strong> (110 cajas por pallet), equivalentes a <strong>2.200 cajas de 10 kg</strong> o aproximadamente <strong>22 toneladas netas</strong>. Para <strong>cebolla h&iacute;brida</strong>, la carga est&aacute;ndar es de <strong>1.200 bolsas rejilla de 20 kg</strong> (<strong>24 toneladas</strong>). La temperatura en tr&aacute;nsito (ej. -2 &deg;C o -3 &deg;C), humedad relativa (ej. 60%) y renovaci&oacute;n de aire (ej. 25) son configurables por el comprador.",
    faq_q6: "&iquest;Qu&eacute; formatos de empaque y opciones de marca ofrecen?",
    faq_a6: "Para ajo de exportaci&oacute;n ofrecemos <strong>cajas de cart&oacute;n corrugado de 10 kg</strong> con dise&ntilde;o y marca propia exportadora, y <strong>cajas de cart&oacute;n corrugado de 13,6 kg (30 libras)</strong> con dise&ntilde;o propio utilizadas habitualmente para Europa. Para cebolla h&iacute;brida despachamos en <strong>bolsas rejilla de 20 kg</strong>.",
    faq_q7: "&iquest;Con qu&eacute; Incoterms y puertos operan los env&iacute;os internacionales?",
    faq_a7: "Operamos bajo los Incoterms <strong>FCA (Mendoza)</strong>, <strong>FOB</strong> y <strong>CIF</strong>. Realizamos despachos mar&iacute;timos desde el <strong>Puerto de Buenos Aires (Argentina)</strong> y el <strong>Puerto de San Antonio (Chile)</strong>, adem&aacute;s de tr&aacute;nsitos terrestres refrigerados puerta a puerta hacia mercados regionales e internacionales.",
    faq_q8: "&iquest;A qu&eacute; pa&iacute;ses exportan y c&oacute;mo se solicita una cotizaci&oacute;n formal?",
    faq_a8: "Exportamos m&aacute;s de <strong>360.000 cajas de ajo al a&ntilde;o</strong> a <strong>M&eacute;xico, Estados Unidos, Brasil, Canad&aacute;, Espa&ntilde;a y Australia</strong>, y cebolla h&iacute;brida a <strong>Brasil, Chile y Europa</strong>. Puede simular su embarque en nuestro <a href=\"/contact/#cotizador\">cotizador online</a> o contactar al equipo de Comercio Exterior (atenci&oacute;n en <strong>ES / EN / PT</strong>) por email a <a href=\"mailto:sales@biocuyo.company\">sales@biocuyo.company</a> o por WhatsApp/tel&eacute;fono al <strong>+54 2622 50 6118 / +54 2622 67 9626</strong>.",

    // Home Compact Summaries & Subpage Headers
    home_origin_idx: "[ 02 &mdash; RESPALDO Y ORIGEN ]",
    home_origin_title: "Integraci&oacute;n vertical desde el Valle de Uco",
    home_origin_sub: "Controlamos todo el ciclo junto a <strong>AgroPettina S.A.S.</strong>: desde nuestra propia semilla hasta la caja de exportaci&oacute;n.",
    home_p1_t: "Alianza AgroPettina",
    home_p1_d: "350 hect&aacute;reas propias y +35 a&ntilde;os de tradici&oacute;n familiar agr&iacute;cola en el Valle de Uco.",
    home_p2_t: "Certificaci&oacute;n GLOBALG.A.P.",
    home_p2_d: "Est&aacute;ndares internacionales de inocuidad alimentaria, sostenibilidad y trazabilidad integral.",
    home_p3_t: "100% Semilla Propia",
    home_p3_d: "9 a&ntilde;os de investigaci&oacute;n en laboratorio y campo para lograr m&aacute;xima sanidad y uniformidad.",
    home_p4_t: "Terru&ntilde;o Andino &amp; Planta",
    home_p4_d: "Riego de deshielo andino, +300 d&iacute;as de sol y planta de empaque propia en Tunuy&aacute;n.",
    home_origin_cta: "Ver historia, terru&ntilde;o, plantas y galer&iacute;a",
    home_log_idx: "[ 03 &mdash; COMERCIO EXTERIOR ]",
    home_log_title: "Log&iacute;stica directa y calendario previsible",
    home_log_sub: "Embarques mar&iacute;timos desde Buenos Aires y San Antonio (Chile) y tr&aacute;nsitos terrestres refrigerados puerta a puerta.",
    home_log_k1_l: "Contenedor Reefer 40'",
    home_log_k1_v: "2.200 cajas &middot; ~22 t",
    home_log_k1_d: "20 pallets de ajo (110 cajas de 10 kg c/u). Cebolla: 1.200 bolsas de 20 kg (24 t).",
    home_log_k2_l: "Incoterms Operativos",
    home_log_k2_v: "FCA &middot; FOB &middot; CIF",
    home_log_k2_d: "Despacho mar&iacute;timo y terrestre con par&aacute;metros Reefer configurables por el comprador.",
    home_log_k3_l: "Empaque Marca Propia",
    home_log_k3_v: "10 kg y 13,6 kg",
    home_log_k3_d: "Cajas de cart&oacute;n corrugado exportador (30 lb para Europa) y bolsas rejilla de 20 kg.",
    home_log_k4_l: "Temporada de Exportaci&oacute;n",
    home_log_k4_v: "Ajo Nov&ndash;Jul",
    home_log_k4_d: "Cosecha de ajo Oct&ndash;Nov. Cebolla h&iacute;brida: exportaci&oacute;n Feb&ndash;Jul.",
    home_log_note: "Consulte la ficha t&eacute;cnica completa del Reefer 40 pies, el calendario mes a mes y las preguntas frecuentes de exportaci&oacute;n.",
    home_log_cta: "Ver ficha Reefer, calendario y FAQ",
    home_quote_idx: "[ 02 &mdash; COTIZADOR COMEX ]",
    home_quote_alt: "&iquest;Prefer&iacute;s escribirnos un mensaje directo? <a href=\"/contact/\">Ir a Contacto Comex &rarr;</a>",
    page_prod_eyebrow: "[ CAT&Aacute;LOGO EXPORTABLE ]",
    page_prod_title: "Productos del Valle de Uco para el mundo",
    page_prod_lead: "Nuestra oferta exportable integra hortalizas frescas producidas en fincas propias, nueces regionales y vinos de altura de San Carlos, Mendoza.",
    prod_jump_1: "Hortalizas frescas",
    prod_jump_2: "Nueces del Valle de Uco",
    prod_jump_3: "Vinos Delator de Sue&ntilde;os",
    cat_veg_idx: "[ 01 &mdash; HORTALIZAS FRESCAS ]",
    cat_veg_title: "Ajo, Cebolla y Zanahoria",
    cat_nut_idx: "[ 02 &mdash; FRUTOS SECOS ]",
    cat_nut_title: "Nueces del Valle de Uco",
    cat_nut_sub: "Variedades Chandler y Hartley en presentaciones con c&aacute;scara, mariposa (halves), cuartos y trozos (pieces).",
    cat_wine_idx: "[ 03 &mdash; VINOS DE AUTOR ]",
    cat_wine_title: "Vinos Delator de Sue&ntilde;os",
    cat_wine_sub: "Seis etiquetas de producci&oacute;n limitada nacidas en fincas de altura de San Carlos, Valle de Uco.",
    hp_sub: "Hortalizas frescas, frutos secos y vinos de altura del Valle de Uco bajo est&aacute;ndares internacionales.",
    hp_ajo_kicker: "Spring Violeta y Colorado",
    hp_ajo_desc: "Ajo fresco de semilla gen&eacute;tica propia y certificaci&oacute;n GLOBALG.A.P., exportado en cajas de 10 kg y 13,6 kg.",
    hp_ajo_spec: "+45 a +70 mm",
    hp_ceb_kicker: "H&iacute;bridas amarillas y rojas",
    hp_ceb_desc: "Bulbos uniformes de alta firmeza y larga vida postcosecha, acondicionados en bolsas rejilla de 20 kg.",
    hp_ceb_spec: "+50 a 95+ mm",
    hp_zan_kicker: "Gen&eacute;tica h&iacute;brida seleccionada",
    hp_zan_desc: "Color intenso, dulzor natural y consistencia pareja para mercado nacional e industria, con proyecci&oacute;n regional.",
    hp_zan_spec: "Valle de Uco",
    hp_new_badge: "Nueva L&iacute;nea",
    hp_nut_photo_wait: "Fotograf&iacute;a en espera",
    hp_nut_photo_sub: "Imagen real pr&oacute;ximamente &middot; Valle de Uco",
    hp_nut_name: "Nueces del Valle de Uco",
    hp_nut_kicker: "Variedades Chandler y Hartley",
    hp_nut_desc: "Comercializaci&oacute;n internacional en formatos con c&aacute;scara, mariposa (halves), cuartos y trozos (pieces) adaptados a cada destino.",
    hp_nut_spec: "C&aacute;scara &middot; Halves &middot; Pieces",
    hp_wine_name: "Vinos Delator de Sue&ntilde;os",
    hp_wine_kicker: "San Carlos, Valle de Uco &middot; 1.085&ndash;1.100 msnm",
    hp_wine_desc: "L&iacute;nea de vinos de altura y edici&oacute;n limitada: Malbec, Bonarda, Bequignol, Rosado de Bequignol, Blanco Semill&oacute;n y Naranjo Pedro Xim&eacute;nez.",
    hp_wine_spec: "6 etiquetas &middot; Fichas PDF",
    hp_link_spec: "Ver ficha",
    hp_link_line: "Ver l&iacute;nea",
    hp_link_wines: "Ver 6 etiquetas",
    hp_catalog_note: "Consulte calibres completos, comparativas de variedades de nuez, especificaciones y fichas t&eacute;cnicas en PDF de cada etiqueta.",
    hp_catalog_cta: "Ver cat&aacute;logo completo",
    page_about_eyebrow: "[ NOSOTROS Y ORIGEN ]",
    page_about_title: "Tradici&oacute;n familiar, terru&ntilde;o andino e integraci&oacute;n vertical",
    page_about_lead: "Conozca nuestra historia junto a <strong>AgroPettina S.A.S.</strong>, la certificaci&oacute;n GLOBALG.A.P., el Valle de Uco, nuestra semilla gen&eacute;tica propia y la planta de empaque en Tunuy&aacute;n.",
    page_log_eyebrow: "[ LOG&Iacute;STICA, CALENDARIO Y FAQ ]",
    page_log_title: "Log&iacute;stica internacional, disponibilidad anual y respuestas clave",
    page_log_lead: "Especificaciones completas de contenedor Reefer 40 pies, Incoterms operativos (FCA, FOB, CIF), calendario de 12 meses y preguntas frecuentes para importadores.",
    page_contact_eyebrow: "[ COMERCIO EXTERIOR ]",
    page_contact_title: "Contacto directo y simulaci&oacute;n de embarque",
    page_contact_lead: "Atenci&oacute;n comercial en <strong>Espa&ntilde;ol, Ingl&eacute;s y Portugu&eacute;s</strong> para coordinar programas anuales y cotizaciones FCA, FOB y CIF.",

    // Footer & Modals
    footer_desc: "Bio Cuyo Exportaciones S.A.S. &mdash; M&aacute;s de 35 a&ntilde;os cultivando excelencia en el Valle de Uco, Mendoza. Exportaci&oacute;n directa de ajo fresco con semilla gen&eacute;tica propia, trazabilidad garantizada e inocuidad internacional.",
    footer_col_nav: "Navegaci&oacute;n",
    footer_col_eco: "Ecosistema",
    footer_col_comex: "Contacto Comex",
    footer_rights: "&copy; 2026 <strong>Bio Cuyo Exportaciones S.A.S.</strong> &mdash; Todos los Derechos Reservados.",
    footer_privacy: "Privacidad",
    whatsapp_float: "COMEX WHATSAPP",
    lightbox_close: "CERRAR &#10005;",
    agro_modal_badge: "Sitio en redise&ntilde;o",
    agro_modal_title: "Pr&oacute;ximamente en agropettina.com",
    agro_modal_desc: "Estamos renovando el sitio web de <strong>AgroPettina S.A.S.</strong>, nuestra empresa productora en el Valle de Uco. Muy pronto estar&aacute; disponible en <strong>agropettina.com</strong>.",
    agro_modal_ig: "Seguir en @agropettina",
    agro_modal_close: "Entendido"
  },

  en: {
    // Top & Navigation
    top_link_biocuyo: "Bio Cuyo Exportaciones S.A.S. (Global Trade)",
    top_link_agro: "Agropettina S.A.S. (Single-Origin Farmland) &#8599;",
    nav_home: "Home",
    nav_about: "About Us",
    nav_valley: "Uco Valley",
    nav_varieties: "Products",
    nav_logistics: "Logistics",
    nav_calendar: "Seasonality",
    nav_facilities: "Plants &amp; Seed",
    nav_gallery: "Gallery",
    nav_quote: "Estimator",
    nav_faq: "Export FAQ",
    nav_contact: "Contact",
    nav_cta: "Get a Quote",
    drawer_agro_link: "Visit Agropettina Farmland &rarr;",

    // Hero
    hero_eyebrow: "Mendoza &bull; Argentina",
    hero_headline_1: "Our legacy to the world",
    hero_headline_2: "from the Uco Valley",
    hero_lead: "We export over <strong>360,000 boxes of premium fresh garlic per year</strong>, with full traceability from origin, quality packing and direct international logistics.",
    hero_btn_quote: "Request FCA / FOB / CIF Quote",
    hero_btn_specs: "View Logistics Specs",
    stat_kg: "Boxes per Year",
    stat_ha: "Own Hectares",
    stat_years_label: "Years of Heritage",
    stat_virus: "Proprietary Seed Genetics",

    // Stage I: Nosotros, Sinergia, Historia & GLOBALG.A.P.
    about_idx: "[ 01 &mdash; ABOUT US ]",
    synergy_badge: "Vertical Agribusiness Integration",
    synergy_title: "One team from origin together with AgroPettina SAS",
    synergy_desc: "At <strong>Bio Cuyo</strong>, we conceive exporting from the very origin. We work in synergy with our farming company to plan, right from the harvest, exactly what produce to offer our clients and what the market is looking for.",
    synergy_btn: "Visit Agropettina Farmland",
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
    terroir_idx: "[ 02 &mdash; OUR TERROIR ]",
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
    port_idx: "[ 01 &mdash; OUR PRODUCTS ]",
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

    // Nuevas líneas: Nueces + Vinos Delator de Sueños
    nl_badge: "New",
    nl_title: "New products, new markets",
    nl_sub: "We are expanding our export offer with two new lines that carry the identity of the Uco Valley to new destinations: <strong>walnuts</strong> and <strong>signature wines</strong>.",
    nut_kicker: "New line &bull; Tree nuts",
    nut_title: "Uco Valley Walnuts",
    nut_desc1: "We have expanded our export offer to include the international sale of walnuts grown in the Uco Valley, Mendoza, a region renowned for its agricultural tradition and potential.",
    nut_desc2: "We work with regional varieties such as <strong>Chandler</strong> and <strong>Hartley</strong>, selected according to availability and the characteristics of local production.",
    nut_pres_title: "Formats tailored to each market",
    nut_pres1: "In-shell walnuts",
    nut_pres2: "Shelled walnut halves <em>(butterfly)</em>",
    nut_pres3: "Shelled walnut quarters &amp; pieces",
    nut_vars: "Chandler and Hartley",
    nut_lbl_color: "Kernel color:",
    nut_color: "Extra Light to Light Amber",
    nut_lbl_origin: "Origin:",
    nut_origin: "Uco Valley, Mendoza",
    nut_desc3: "Through this addition, we aim to bring the quality and work of Uco Valley growers to new international destinations, creating business opportunities and expanding our region's presence around the world.",
    nut_fig1: "Varieties, sizes and formats",
    nut_fig2: "Kernel: color, shape and texture",
    fig_open: "Enlarge &#8599;",
    wine_kicker: "New line &bull; Signature wines",
    wine_desc1: "Our story began among garlic fields, driven by the passion of those who work the land. Today, that same passion is complemented by a product that represents the heart of Mendoza: <strong>wine</strong>.",
    wine_desc2: "We have added <strong>Delator de Sueños</strong> to our international portfolio: high-altitude, limited-production wines from San Carlos, Uco Valley, that invite you to discover the essence of our region in every glass.",
    wine_lbl_origin: "Origin:",
    wine_origin: "San Carlos, Uco Valley",
    wine_lbl_alt: "Altitude:",
    wine_alt: "1,085 to 1,100 m a.s.l.",
    wine_lbl_prod: "Production:",
    wine_prod: "1,200 to 2,400 bottles per wine",
    wine_lbl_maker: "Winemaker:",
    wine_lbl_market: "Distribution:",
    wine_market: "Domestic and international",
    wine_btn_quote: "Request Wine Quote",
    wine_note: "Enquiries about the Delator de Sueños line: <a href=\"mailto:fabricio@biocuyo.company\">fabricio@biocuyo.company</a> &middot; Instagram <a href=\"https://www.instagram.com/delator_de_suenos/\" target=\"_blank\" rel=\"noopener\">@delator_de_suenos</a>",
    wl_origin: "Origin",
    wl_alt: "Altitude",
    wl_alc: "Alcohol",
    wl_make: "Winemaking",
    wl_sheet: "Tech sheet PDF &#8599;",
    w_malbec_alt: "1,085 m a.s.l.",
    w_malbec_alc: "13.5% vol.",
    w_malbec_make: "12 months in concrete",
    w_bonarda_alt: "1,100 m a.s.l.",
    w_bonarda_alc: "13.6% vol.",
    w_bonarda_make: "5 months in neutral oak",
    w_bequignol_alt: "1,085 m a.s.l.",
    w_bequignol_alc: "12.3% vol.",
    w_bequignol_make: "6 months in concrete",
    w_rosado_alt: "1,085 m a.s.l.",
    w_rosado_alc: "10.8% vol.",
    w_rosado_make: "Stainless steel, fermented at 13&ndash;15 &deg;C",
    w_blanco_alt: "1,100 m a.s.l.",
    w_blanco_alc: "12.5% vol.",
    w_blanco_make: "5 months in concrete on fine lees",
    w_naranjo_alt: "1,100 m a.s.l.",
    w_naranjo_alc: "12.1% vol.",
    w_naranjo_make: "4 months on skins + 3 in barrel",

    // Logistics & Reefer
    log_pre: "International Trade",
    log_idx: "[ 01 &mdash; INTERNATIONAL TRADE ]",
    log_title: "International Logistics &amp; Shipping",
    log_sub: "We take care of every link from packing to arrival at the agreed port.",
    log_item1_t: "Operating Incoterms: FOB, CIF &amp; FCA",
    log_item1_d: "We ship by sea from the ports of Buenos Aires and San Antonio, Chile, as well as refrigerated door-to-door overland transport worldwide.",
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
    cal_idx: "[ 02 &mdash; YEAR-ROUND SUPPLY ]",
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
    fac_idx: "[ 03 &mdash; PRODUCTION BACKING ]",
    fac_title: "Infrastructure, Plants &amp; Proprietary Seed",
    fac_sub: "Full control of the production cycle: from our own seed to final packing and cold storage.",
    fac1_tag: "Proprietary Seed",
    fac1_name: "Proprietary Seed Genetics",
    fac1_desc: "We select and reproduce our own seed from exclusive genetics, ensuring purity, health, strength and uniformity in every harvest from the very origin.",
    fac2_tag: "Conditioning &amp; Sizing",
    fac2_name: "Tunuy&aacute;n Packing Plant",
    fac2_desc: "Located in Tunuy&aacute;n, equipped with mechanical and manual brushing, root-trimming and sizing lines to condition and pack every lot in our own branded export boxes.",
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

    // Gallery & Founder Quote
    gal_idx: "[ 04 &mdash; BIO CUYO GALLERY ]",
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
    founder_quote: "We are very proud to be the second generation continuing this legacy and the first to become direct exporters. Our goal has always been to keep the quality of our garlic production at the very top of the world market.",
    founder_title: "Managing Director &bull; Bio Cuyo Exportaciones S.A.S.",

    // Calculator
    calc_idx: "[ 02 &mdash; ONLINE COMEX ]",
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
    calc_opt_v5: "In-shell walnuts",
    calc_opt_v6: "Walnut halves",
    calc_opt_v7: "Walnut quarters &amp; pieces",
    calc_opt_v8: "Delator de Sueños wines",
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
    contact_idx: "[ 01 &mdash; INTERNATIONAL TRADE ]",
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
    contact_lbl_name: "Name &amp; Position *",
    contact_lbl_comp: "Company / Country *",
    contact_lbl_msg: "Inquiry *",
    contact_ph_name: "Full name / Position",
    contact_ph_mail: "Corporate email",
    contact_ph_comp: "Company and destination country",
    contact_ph_msg: "Specify product requirement, sizes and volume of interest...",
    contact_btn_send: "Send Message to Export Desk",
    contact_sending: "Sending message...",
    contact_alert: "Message sent successfully. The Bio Cuyo Exportaciones international trade team will contact you shortly.",
    contact_error: "We could not send your message right now. Please reach out directly via WhatsApp or email.",
    form_verify_pending: "Please complete the security verification and try again.",
    form_rate_limit: "Too many recent requests. Please wait a few minutes or contact us directly via WhatsApp.",

    // FAQ
    faq_idx: "[ 03 &mdash; EXPORT FAQ ]",
    faq_title: "Frequently Asked Export Questions",
    faq_sub: "Direct answers on varieties, GLOBALG.A.P. certification, 40 ft Reefer container loads, Incoterms and seasonal supply.",
    faq_q1: "Which fresh garlic varieties and vegetables does Bio Cuyo Exportaciones S.A.S. export?",
    faq_a1: "We primarily export <strong>premium fresh garlic</strong> in two flagship varieties &mdash;<strong>Spring Violet Garlic (Chinese Purple)</strong> and <strong>Red Garlic</strong>&mdash; in sizes from <strong>+45 mm to +70 mm</strong>. We also export <strong>hybrid onions</strong> (yellow and red, +50 mm to 95+ mm) and grow <strong>hybrid carrots</strong> for the Argentine domestic market with regional export projection to Brazil.",
    faq_q2: "Where are the crops grown and how is Bio Cuyo connected to AgroPettina S.A.S.?",
    faq_a2: "All crops are grown on <strong>350 own hectares</strong> in the <strong>Uco Valley, Mendoza, Argentina</strong> (El Cepillo, San Carlos and Tunuy&aacute;n), at the foot of the Andes Mountains. Bio Cuyo Exportaciones S.A.S. (international trade) operates in direct vertical integration with sister producer <strong>AgroPettina S.A.S.</strong> under Grupo Pettina, combining over 35 years of family heritage with 100% proprietary seed genetics.",
    faq_q3: "What international food safety certifications do you hold?",
    faq_a3: "We hold international <strong>GLOBALG.A.P.</strong> certification (Global Partnership for Good Agricultural Practices) together with end-to-end traceability: from our proprietary seed genetics (backed by 9 years of laboratory and field research) through conditioning at our Tunuy&aacute;n packing plant to international delivery.",
    faq_q4: "During which months are fresh garlic and onions available for export?",
    faq_a4: "<strong>Fresh garlic</strong> is harvested in <strong>October and November</strong> and exported from <strong>November to July</strong> (January&ndash;July and November&ndash;December). <strong>Hybrid onions</strong> are harvested in <strong>February and November</strong> with export availability from <strong>February to July</strong>. <strong>Hybrid carrots</strong> are harvested in <strong>March and October</strong> with availability in <strong>March&ndash;May</strong> and <strong>October&ndash;December</strong>.",
    faq_q5: "What is the standard load capacity of a 40 ft Reefer container?",
    faq_a5: "For <strong>fresh garlic</strong>, a 40 ft Reefer container holds <strong>20 pallets</strong> (110 boxes per pallet), totaling <strong>2,200 boxes of 10 kg</strong> or approximately <strong>22 metric tons net</strong>. For <strong>hybrid onions</strong>, a standard container holds <strong>1,200 mesh bags of 20 kg</strong> (<strong>24 metric tons</strong>). Transit temperature (e.g. -2 &deg;C or -3 &deg;C), relative humidity (e.g. 60%) and air exchange (e.g. 25) are buyer-configurable.",
    faq_q6: "What packaging formats and branding options do you offer?",
    faq_a6: "For export garlic we offer <strong>10 kg corrugated carton boxes</strong> with our own export brand design and <strong>13.6 kg (30 lb) corrugated carton boxes</strong> with our own design (commonly used for Europe). For hybrid onions we pack in <strong>20 kg mesh bags</strong>.",
    faq_q7: "Which Incoterms and shipping ports do you operate with?",
    faq_a7: "We operate under <strong>FCA (Mendoza)</strong>, <strong>FOB</strong> and <strong>CIF</strong> Incoterms. We dispatch ocean freight from the <strong>Port of Buenos Aires (Argentina)</strong> and the <strong>Port of San Antonio (Chile)</strong>, as well as refrigerated door-to-door overland transport.",
    faq_q8: "Which countries do you export to and how can importers request a formal quote?",
    faq_a8: "We export over <strong>360,000 boxes of fresh garlic per year</strong> to <strong>Mexico, the United States, Brazil, Canada, Spain and Australia</strong>, and hybrid onions to <strong>Brazil, Chile and Europe</strong>. Importers can simulate a container load in our <a href=\"/en/contact/#cotizador\">online estimator</a> or contact our Export Desk (service in <strong>ES / EN / PT</strong>) at <a href=\"mailto:sales@biocuyo.company\">sales@biocuyo.company</a> or WhatsApp/phone <strong>+54 2622 50 6118 / +54 2622 67 9626</strong>.",

    // Home Compact Summaries & Subpage Headers
    home_origin_idx: "[ 02 &mdash; ORIGIN &amp; BACKING ]",
    home_origin_title: "Vertical integration from the Uco Valley",
    home_origin_sub: "We control the entire cycle alongside <strong>AgroPettina S.A.S.</strong>: from our own seed genetics to every export carton.",
    home_p1_t: "AgroPettina Synergy",
    home_p1_d: "350 own hectares and 35+ years of family farming heritage in the Uco Valley, Mendoza.",
    home_p2_t: "GLOBALG.A.P. Certified",
    home_p2_d: "International food safety, sustainability and end-to-end lot traceability standards.",
    home_p3_t: "100% Proprietary Seed",
    home_p3_d: "9 years of laboratory and field research ensuring superior health, vigor and uniformity.",
    home_p4_t: "Andean Terroir &amp; Plant",
    home_p4_d: "Pure Andean snowmelt irrigation, 300+ sunny days and our own Tunuy&aacute;n packing facility.",
    home_origin_cta: "Explore our story, terroir, plants &amp; gallery",
    home_log_idx: "[ 03 &mdash; INTERNATIONAL TRADE ]",
    home_log_title: "Direct logistics &amp; predictable supply",
    home_log_sub: "Ocean freight from Buenos Aires and San Antonio (Chile), plus refrigerated door-to-door overland transport.",
    home_log_k1_l: "40 ft Reefer Container",
    home_log_k1_v: "2,200 boxes &middot; ~22 t",
    home_log_k1_d: "20 garlic pallets (110 boxes of 10 kg each). Hybrid onion: 1,200 bags of 20 kg (24 t).",
    home_log_k2_l: "Operating Incoterms",
    home_log_k2_v: "FCA &middot; FOB &middot; CIF",
    home_log_k2_d: "Ocean and overland dispatches with buyer-configurable transit temperature and humidity.",
    home_log_k3_l: "Branded Packaging",
    home_log_k3_v: "10 kg &amp; 13.6 kg",
    home_log_k3_d: "Export corrugated cartons (30 lb format for Europe) and 20 kg mesh bags for onions.",
    home_log_k4_l: "Export Season",
    home_log_k4_v: "Garlic Nov&ndash;Jul",
    home_log_k4_d: "Garlic harvest Oct&ndash;Nov. Hybrid onion export availability Feb&ndash;Jul.",
    home_log_note: "Review the complete 40 ft Reefer technical sheet, 12-month harvest calendar and export FAQ.",
    home_log_cta: "View Reefer specs, calendar &amp; FAQ",
    home_quote_idx: "[ 02 &mdash; ONLINE COMEX ]",
    home_quote_alt: "Prefer to send a direct message? <a href=\"/en/contact/\">Go to Export Contact &rarr;</a>",
    page_prod_eyebrow: "[ EXPORT CATALOG ]",
    page_prod_title: "Uco Valley products for the world",
    page_prod_lead: "Our export portfolio brings together estate-grown fresh vegetables, regional walnuts and high-altitude wines from San Carlos, Mendoza.",
    prod_jump_1: "Fresh vegetables",
    prod_jump_2: "Uco Valley walnuts",
    prod_jump_3: "Delator de Sue&ntilde;os wines",
    cat_veg_idx: "[ 01 &mdash; FRESH VEGETABLES ]",
    cat_veg_title: "Garlic, Onion &amp; Carrot",
    cat_nut_idx: "[ 02 &mdash; TREE NUTS ]",
    cat_nut_title: "Uco Valley Walnuts",
    cat_nut_sub: "Chandler and Hartley varieties in in-shell, halves, quarters and pieces formats.",
    cat_wine_idx: "[ 03 &mdash; SIGNATURE WINES ]",
    cat_wine_title: "Delator de Sue&ntilde;os Wines",
    cat_wine_sub: "Six limited-production labels crafted from high-altitude vineyards in San Carlos, Uco Valley.",
    hp_sub: "Fresh vegetables, tree nuts and high-altitude wines from the Uco Valley under international standards.",
    hp_ajo_kicker: "Spring Violet &amp; Red Garlic",
    hp_ajo_desc: "Fresh garlic from 100% proprietary seed genetics and GLOBALG.A.P. certification, packed in 10 kg and 13.6 kg cartons.",
    hp_ajo_spec: "+45 to +70 mm",
    hp_ceb_kicker: "Yellow &amp; red hybrids",
    hp_ceb_desc: "Uniform bulbs with high firmness and long post-harvest shelf life, packed in 20 kg mesh bags.",
    hp_ceb_spec: "+50 to 95+ mm",
    hp_zan_kicker: "Selected hybrid genetics",
    hp_zan_desc: "Intense color, natural sweetness and firm consistency for domestic markets and industry, with regional outlook.",
    hp_zan_spec: "Uco Valley",
    hp_new_badge: "New Line",
    hp_nut_photo_wait: "Photo coming soon",
    hp_nut_photo_sub: "Real photography coming soon &middot; Uco Valley",
    hp_nut_name: "Uco Valley Walnuts",
    hp_nut_kicker: "Chandler &amp; Hartley varieties",
    hp_nut_desc: "International supply in in-shell, halves, quarters and pieces formats tailored to each destination market.",
    hp_nut_spec: "In-shell &middot; Halves &middot; Pieces",
    hp_wine_name: "Delator de Sue&ntilde;os Wines",
    hp_wine_kicker: "San Carlos, Uco Valley &middot; 1,085&ndash;1,100 m a.s.l.",
    hp_wine_desc: "Limited-edition high-altitude wine portfolio: Malbec, Bonarda, Bequignol, Bequignol Ros&eacute;, White Semill&oacute;n and Orange Pedro Xim&eacute;nez.",
    hp_wine_spec: "6 labels &middot; Tech sheets",
    hp_link_spec: "View details",
    hp_link_line: "Explore line",
    hp_link_wines: "View 6 labels",
    hp_catalog_note: "Explore full sizing tables, walnut variety comparisons, specifications and downloadable PDF technical sheets for every wine.",
    hp_catalog_cta: "Explore full catalog",
    page_about_eyebrow: "[ ABOUT &amp; ORIGIN ]",
    page_about_title: "Family heritage, Andean terroir &amp; vertical integration",
    page_about_lead: "Discover our story with <strong>AgroPettina S.A.S.</strong>, GLOBALG.A.P. certification, the Uco Valley terroir, proprietary seed genetics and our Tunuy&aacute;n packing plant.",
    page_log_eyebrow: "[ LOGISTICS, SEASONALITY &amp; FAQ ]",
    page_log_title: "International logistics, annual supply &amp; buyer FAQ",
    page_log_lead: "Complete 40 ft Reefer container specifications, operating Incoterms (FCA, FOB, CIF), 12-month harvest calendar and frequently asked export questions.",
    page_contact_eyebrow: "[ INTERNATIONAL TRADE DESK ]",
    page_contact_title: "Direct contact &amp; shipment estimator",
    page_contact_lead: "Multilingual commercial service in <strong>Spanish, English and Portuguese</strong> for annual supply programs and FCA, FOB and CIF quotations.",

    // Footer & Modals
    footer_desc: "Bio Cuyo Exportaciones S.A.S. &mdash; Over 35 years cultivating excellence in the Uco Valley, Mendoza. Direct export of fresh garlic with proprietary seed genetics, guaranteed traceability and international food safety.",
    footer_col_nav: "Navigation",
    footer_col_eco: "Ecosystem",
    footer_col_comex: "Comex Contact",
    footer_rights: "&copy; 2026 <strong>Bio Cuyo Exportaciones S.A.S.</strong> &mdash; All Rights Reserved.",
    footer_privacy: "Privacy",
    whatsapp_float: "WHATSAPP COMEX",
    lightbox_close: "CLOSE &#10005;",
    agro_modal_badge: "Website under redesign",
    agro_modal_title: "Coming soon at agropettina.com",
    agro_modal_desc: "We are redesigning the website of <strong>AgroPettina S.A.S.</strong>, our farming company in the Uco Valley. It will be live soon at <strong>agropettina.com</strong>.",
    agro_modal_ig: "Follow @agropettina",
    agro_modal_close: "Got it"
  },

  pt: {
    // Top & Navigation
    top_link_biocuyo: "Bio Cuyo Exportaciones S.A.S. (Comex)",
    top_link_agro: "Agropettina S.A.S. (Produ&ccedil;&atilde;o na Origem) &#8599;",
    nav_home: "In&iacute;cio",
    nav_about: "Sobre N&oacute;s",
    nav_valley: "Vale de Uco",
    nav_varieties: "Produtos",
    nav_logistics: "Log&iacute;stica",
    nav_calendar: "Calend&aacute;rio",
    nav_facilities: "Plantas &amp; Semente",
    nav_gallery: "Galeria",
    nav_quote: "Cotador",
    nav_faq: "Perguntas Frequentes",
    nav_contact: "Contato",
    nav_cta: "Cotar",
    drawer_agro_link: "Ir para Fazenda Agropettina &rarr;",

    // Hero
    hero_eyebrow: "Mendoza &bull; Argentina",
    hero_headline_1: "Nosso legado ao mundo",
    hero_headline_2: "a partir do Vale de Uco",
    hero_lead: "Exportamos mais de <strong>360.000 caixas de alho fresco premium por ano</strong>, com rastreabilidade integral de origem, qualidade na embalagem e log&iacute;stica internacional direta.",
    hero_btn_quote: "Cotar FCA / FOB / CIF",
    hero_btn_specs: "Ver Ficha Log&iacute;stica",
    stat_kg: "Caixas por Ano",
    stat_ha: "Hectares Pr&oacute;prios",
    stat_years_label: "Anos de Trajet&oacute;ria",
    stat_virus: "Semente Gen&eacute;tica Pr&oacute;pria",

    // Stage I: Nosotros, Sinergia, Historia & GLOBALG.A.P.
    about_idx: "[ 01 &mdash; SOBRE N&Oacute;S ]",
    synergy_badge: "Integra&ccedil;&atilde;o Vertical Agroindustrial",
    synergy_title: "Uma equipe desde a origem junto com a AgroPettina SAS",
    synergy_desc: "Na <strong>Bio Cuyo</strong>, concebemos a exporta&ccedil;&atilde;o desde a origem. Trabalhamos em sinergia com nossa empresa produtora para planejar, desde a colheita, exatamente qual mercadoria oferecer aos nossos clientes e o que o mercado est&aacute; buscando.",
    synergy_btn: "Visitar Site da Agropettina",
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
    terroir_idx: "[ 02 &mdash; NOSSO TERROIR ]",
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
    port_idx: "[ 01 &mdash; NOSSOS PRODUTOS ]",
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

    // Nuevas líneas: Nueces + Vinos Delator de Sueños
    nl_badge: "Novo",
    nl_title: "Novos produtos, novos mercados",
    nl_sub: "Ampliamos nossa oferta exportável com duas novas linhas que levam a identidade do Vale de Uco a novos destinos: <strong>nozes</strong> e <strong>vinhos autorais</strong>.",
    nut_kicker: "Nova linha &bull; Oleaginosas",
    nut_title: "Nozes do Vale de Uco",
    nut_desc1: "Ampliamos nossa oferta exportável incorporando a comercialização internacional de nozes produzidas no Vale de Uco, Mendoza, uma região reconhecida por sua tradição e potencial agrícola.",
    nut_desc2: "Trabalhamos com variedades regionais como <strong>Chandler</strong> e <strong>Hartley</strong>, selecionadas de acordo com a disponibilidade e as características da produção local.",
    nut_pres_title: "Apresentações adaptadas a cada mercado",
    nut_pres1: "Noz com casca <em>(in-shell)</em>",
    nut_pres2: "Noz descascada em borboleta <em>(halves)</em>",
    nut_pres3: "Noz descascada em quartos e pedaços <em>(pieces)</em>",
    nut_vars: "Chandler e Hartley",
    nut_lbl_color: "Cor da polpa:",
    nut_color: "Extra Light a Light Amber",
    nut_lbl_origin: "Origem:",
    nut_origin: "Vale de Uco, Mendoza",
    nut_desc3: "Com esta incorporação, buscamos aproximar a qualidade e o trabalho dos produtores do Vale de Uco de novos destinos internacionais, gerando oportunidades comerciais e ampliando a presença dos produtos da nossa região no mundo.",
    nut_fig1: "Variedades, calibres e formatos",
    nut_fig2: "Polpa: cor, forma e textura",
    fig_open: "Ampliar &#8599;",
    wine_kicker: "Nova linha &bull; Vinhos autorais",
    wine_desc1: "Nossa história nasceu entre plantações de alho, com a paixão de quem trabalha a terra. Hoje, essa mesma paixão se complementa com um produto que representa o coração de Mendoza: <strong>o vinho</strong>.",
    wine_desc2: "Incorporamos <strong>Delator de Sueños</strong> à nossa proposta comercial internacional: vinhos de altitude de San Carlos, Vale de Uco, de produção limitada, que convidam a descobrir em cada taça a essência da nossa região.",
    wine_lbl_origin: "Origem:",
    wine_origin: "San Carlos, Vale de Uco",
    wine_lbl_alt: "Altitude:",
    wine_alt: "1.085 a 1.100 m de altitude",
    wine_lbl_prod: "Produção:",
    wine_prod: "1.200 a 2.400 garrafas por vinho",
    wine_lbl_maker: "Enólogo:",
    wine_lbl_market: "Comercialização:",
    wine_market: "Nacional e internacional",
    wine_btn_quote: "Cotar Vinhos",
    wine_note: "Consultas sobre a linha Delator de Sueños: <a href=\"mailto:fabricio@biocuyo.company\">fabricio@biocuyo.company</a> &middot; Instagram <a href=\"https://www.instagram.com/delator_de_suenos/\" target=\"_blank\" rel=\"noopener\">@delator_de_suenos</a>",
    wl_origin: "Origem",
    wl_alt: "Altitude",
    wl_alc: "Álcool",
    wl_make: "Elaboração",
    wl_sheet: "Ficha técnica PDF &#8599;",
    w_malbec_alt: "1.085 m",
    w_malbec_alc: "13,5% vol.",
    w_malbec_make: "12 meses em concreto",
    w_bonarda_alt: "1.100 m",
    w_bonarda_alc: "13,6% vol.",
    w_bonarda_make: "5 meses em carvalho neutro",
    w_bequignol_alt: "1.085 m",
    w_bequignol_alc: "12,3% vol.",
    w_bequignol_make: "6 meses em concreto",
    w_rosado_alt: "1.085 m",
    w_rosado_alc: "10,8% vol.",
    w_rosado_make: "Inox, fermentado a 13&ndash;15 &deg;C",
    w_blanco_alt: "1.100 m",
    w_blanco_alc: "12,5% vol.",
    w_blanco_make: "5 meses em concreto sobre borras finas",
    w_naranjo_alt: "1.100 m",
    w_naranjo_alc: "12,1% vol.",
    w_naranjo_make: "4 meses com cascas + 3 em barrica",

    // Logistics & Reefer
    log_pre: "Com&eacute;rcio Exterior",
    log_idx: "[ 01 &mdash; COM&Eacute;RCIO EXTERIOR ]",
    log_title: "Log&iacute;stica Internacional e Embarque",
    log_sub: "Cuidamos de cada elo desde a embalagem at&eacute; a chegada ao porto combinado.",
    log_item1_t: "Incoterms Operativos: FOB, CIF e FCA",
    log_item1_d: "Operamos embarques mar&iacute;timos a partir do porto de Buenos Aires e de San Antonio, Chile, bem como tr&acirc;nsitos terrestres refrigerados porta a porta para todo o mundo.",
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
    cal_idx: "[ 02 &mdash; DISPONIBILIDADE ANUAL ]",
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
    fac_idx: "[ 03 &mdash; RESPALDO PRODUTIVO ]",
    fac_title: "Infraestrutura, Plantas &amp; Semente Pr&oacute;pria",
    fac_sub: "Controle integral do ciclo produtivo: da nossa pr&oacute;pria semente at&eacute; a embalagem e conserva&ccedil;&atilde;o final.",
    fac1_tag: "Semente Pr&oacute;pria",
    fac1_name: "Semente Gen&eacute;tica Pr&oacute;pria",
    fac1_desc: "Selecionamos e reproduzimos nossa pr&oacute;pria semente a partir de gen&eacute;tica exclusiva, garantindo pureza, sanidade, for&ccedil;a e uniformidade em cada colheita desde a origem.",
    fac2_tag: "Processamento &amp; Sele&ccedil;&atilde;o",
    fac2_name: "Planta de Embalagem Tunuy&aacute;n",
    fac2_desc: "Localizada em Tunuy&aacute;n, conta com linhas mec&acirc;nicas e manuais de escova&ccedil;&atilde;o, corte de ra&iacute;zes e calibragem para acondicionar e embalar cada lote em nossas caixas de marca pr&oacute;pria, pronto para exporta&ccedil;&atilde;o.",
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

    // Gallery & Founder Quote
    gal_idx: "[ 04 &mdash; GALERIA BIO CUYO ]",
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
    founder_quote: "Temos muito orgulho de ser a segunda gera&ccedil;&atilde;o que continua este legado e a primeira a se tornar exportadora direta. Nosso objetivo sempre foi manter a qualidade da nossa produ&ccedil;&atilde;o de alho no mais alto n&iacute;vel do mercado mundial.",
    founder_title: "Diretor Geral &bull; Bio Cuyo Exportaciones S.A.S.",

    // Calculator
    calc_idx: "[ 02 &mdash; COMEX ONLINE ]",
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
    calc_opt_v5: "Noz com casca",
    calc_opt_v6: "Noz borboleta (halves)",
    calc_opt_v7: "Noz quartos e pedaços (pieces)",
    calc_opt_v8: "Vinhos Delator de Sueños",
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
    contact_idx: "[ 01 &mdash; COM&Eacute;RCIO EXTERIOR ]",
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
    contact_lbl_name: "Nome e Cargo *",
    contact_lbl_comp: "Empresa / Pa&iacute;s *",
    contact_lbl_msg: "Mensagem *",
    contact_ph_name: "Nome completo / Cargo",
    contact_ph_mail: "Email corporativo",
    contact_ph_comp: "Empresa e País de destino",
    contact_ph_msg: "Especifique produto, calibres e volume de interesse...",
    contact_btn_send: "Enviar Mensagem ao Com&eacute;rcio Exterior",
    contact_sending: "Enviando mensagem...",
    contact_alert: "Mensagem enviada com sucesso. O departamento de Comércio Exterior da Bio Cuyo Exportaciones entrará em contato em breve.",
    contact_error: "Não foi possível enviar a mensagem no momento. Por favor, entre em contato diretamente pelo WhatsApp ou email.",
    form_verify_pending: "Conclua a verificação de segurança e tente novamente.",
    form_rate_limit: "Muitos envios recentes. Aguarde alguns minutos ou entre em contato diretamente pelo WhatsApp.",

    // FAQ
    faq_idx: "[ 03 &mdash; PERGUNTAS FREQUENTES ]",
    faq_title: "Perguntas Frequentes sobre Exporta&ccedil;&atilde;o",
    faq_sub: "Respostas diretas sobre variedades, certifica&ccedil;&atilde;o GLOBALG.A.P., capacidade do cont&ecirc;iner Reefer 40 p&eacute;s, Incoterms e sazonalidade.",
    faq_q1: "Quais variedades de alho fresco e hortali&ccedil;as a Bio Cuyo Exportaciones S.A.S. exporta?",
    faq_a1: "Exportamos principalmente <strong>alho fresco premium</strong> em duas variedades emblem&aacute;ticas &mdash;<strong>Alho Spring Violeta (Chin&ecirc;s Roxo)</strong> e <strong>Alho Colorado</strong>&mdash; nos calibres de <strong>+45 mm a +70 mm</strong>. Tamb&eacute;m exportamos <strong>cebola h&iacute;brida</strong> (amarela e roxa, calibres +50 a 95+ mm) e cultivamos <strong>cenoura h&iacute;brida</strong> para o mercado argentino com proje&ccedil;&atilde;o de exporta&ccedil;&atilde;o para o Brasil.",
    faq_q2: "Onde os produtos s&atilde;o cultivados e qual &eacute; a rela&ccedil;&atilde;o da Bio Cuyo com a AgroPettina S.A.S.?",
    faq_a2: "Toda a produ&ccedil;&atilde;o vem de <strong>350 hectares pr&oacute;prios</strong> no <strong>Vale de Uco, Mendoza, Argentina</strong> (El Cepillo, San Carlos e Tunuy&aacute;n), ao p&eacute; da Cordilheira dos Andes. A Bio Cuyo Exportaciones S.A.S. (com&eacute;rcio exterior) opera em integra&ccedil;&atilde;o vertical direta com a <strong>AgroPettina S.A.S.</strong> (produ&ccedil;&atilde;o na origem) dentro do Grupo Pettina, com mais de 35 anos de tradi&ccedil;&atilde;o familiar e 100% semente gen&eacute;tica pr&oacute;pria.",
    faq_q3: "Quais certifica&ccedil;&otilde;es internacionais de inocuidade voc&ecirc;s possuem?",
    faq_a3: "Possu&iacute;mos certifica&ccedil;&atilde;o internacional <strong>GLOBALG.A.P.</strong> (Alian&ccedil;a Global para as Boas Pr&aacute;ticas Agr&iacute;colas) e rastreabilidade integral de ponta a ponta: desde o desenvolvimento da nossa semente gen&eacute;tica pr&oacute;pria (com 9 anos de pesquisa em laborat&oacute;rio e campo) at&eacute; o processamento na planta de embalagem em Tunuy&aacute;n e a distribui&ccedil;&atilde;o internacional.",
    faq_q4: "Em quais meses do ano h&aacute; disponibilidade de alho e cebola para exporta&ccedil;&atilde;o?",
    faq_a4: "O <strong>alho fresco</strong> &eacute; colhido em <strong>outubro e novembro</strong> e exportado de <strong>novembro a julho</strong> (janeiro a julho e novembro a dezembro). A <strong>cebola h&iacute;brida</strong> &eacute; colhida em <strong>fevereiro e novembro</strong> com exporta&ccedil;&atilde;o de <strong>fevereiro a julho</strong>. A <strong>cenoura h&iacute;brida</strong> &eacute; colhida em <strong>mar&ccedil;o e outubro</strong> com disponibilidade de <strong>mar&ccedil;o a maio</strong> e de <strong>outubro a dezembro</strong>.",
    faq_q5: "Qual &eacute; a capacidade padr&atilde;o de um cont&ecirc;iner Reefer de 40 p&eacute;s?",
    faq_a5: "Para <strong>alho fresco</strong>, um cont&ecirc;iner Reefer de 40 p&eacute;s comporta <strong>20 pallets</strong> (110 caixas por pallet), totalizando <strong>2.200 caixas de 10 kg</strong> ou aproximadamente <strong>22 toneladas l&iacute;quidas</strong>. Para <strong>cebola h&iacute;brida</strong>, a carga padr&atilde;o &eacute; de <strong>1.200 sacos de rede de 20 kg</strong> (<strong>24 toneladas</strong>). Temperatura em tr&acirc;nsito (ex. -2 &deg;C ou -3 &deg;C), umidade relativa (ex. 60%) e renova&ccedil;&atilde;o de ar (ex. 25) s&atilde;o configur&aacute;veis pelo comprador.",
    faq_q6: "Quais formatos de embalagem e op&ccedil;&otilde;es de marca voc&ecirc;s oferecem?",
    faq_a6: "Para alho de exporta&ccedil;&atilde;o oferecemos <strong>caixas de papel&atilde;o ondulado de 10 kg</strong> com marca e design pr&oacute;prio exportador e <strong>caixas de papel&atilde;o ondulado de 13,6 kg (30 libras)</strong> com design pr&oacute;prio (utilizadas normalmente para a Europa). Para cebola h&iacute;brida despachamos em <strong>sacos de rede de 20 kg</strong>.",
    faq_q7: "Com quais Incoterms e portos voc&ecirc;s operam os embarques internacionais?",
    faq_a7: "Operamos sob os Incoterms <strong>FCA (Mendoza)</strong>, <strong>FOB</strong> e <strong>CIF</strong>. Realizamos embarques mar&iacute;timos pelos portos de <strong>Buenos Aires (Argentina)</strong> e <strong>San Antonio (Chile)</strong>, al&eacute;m de transporte rodovi&aacute;rio refrigerado porta a porta para mercados regionais e internacionais.",
    faq_q8: "Para quais pa&iacute;ses voc&ecirc;s exportam e como solicitar uma cota&ccedil;&atilde;o formal?",
    faq_a8: "Exportamos mais de <strong>360.000 caixas de alho por ano</strong> para <strong>M&eacute;xico, Estados Unidos, Brasil, Canad&aacute;, Espanha e Austr&aacute;lia</strong>, e cebola h&iacute;brida para <strong>Brasil, Chile e Europa</strong>. Os importadores podem simular a carga no nosso <a href=\"/pt/contact/#cotizador\">cotador online</a> ou contatar nossa equipe de Com&eacute;rcio Exterior (atendimento em <strong>ES / EN / PT</strong>) pelo email <a href=\"mailto:sales@biocuyo.company\">sales@biocuyo.company</a> ou WhatsApp/telefone <strong>+54 2622 50 6118 / +54 2622 67 9626</strong>.",

    // Home Compact Summaries & Subpage Headers
    home_origin_idx: "[ 02 &mdash; RESPALDO E ORIGEM ]",
    home_origin_title: "Integra&ccedil;&atilde;o vertical a partir do Vale de Uco",
    home_origin_sub: "Controlamos todo o ciclo junto &agrave; <strong>AgroPettina S.A.S.</strong>: da nossa semente pr&oacute;pria at&eacute; cada caixa exportada.",
    home_p1_t: "Alian&ccedil;a AgroPettina",
    home_p1_d: "350 hectares pr&oacute;prios e mais de 35 anos de tradi&ccedil;&atilde;o agr&iacute;cola familiar no Vale de Uco.",
    home_p2_t: "Certifica&ccedil;&atilde;o GLOBALG.A.P.",
    home_p2_d: "Padr&otilde;es internacionais de seguran&ccedil;a alimentar, sustentabilidade e rastreabilidade integral.",
    home_p3_t: "100% Semente Pr&oacute;pria",
    home_p3_d: "9 anos de pesquisa em laborat&oacute;rio e campo garantindo sanidade, vigor e uniformidade.",
    home_p4_t: "Terroir Andino &amp; Planta",
    home_p4_d: "Irriga&ccedil;&atilde;o de degelo andino, +300 dias de sol e planta de embalagem pr&oacute;pria em Tunuy&aacute;n.",
    home_origin_cta: "Ver hist&oacute;ria, terroir, plantas e galeria",
    home_log_idx: "[ 03 &mdash; COM&Eacute;RCIO EXTERIOR ]",
    home_log_title: "Log&iacute;stica direta e calend&aacute;rio previs&iacute;vel",
    home_log_sub: "Embarques mar&iacute;timos por Buenos Aires e San Antonio (Chile) e transporte rodovi&aacute;rio refrigerado porta a porta.",
    home_log_k1_l: "Cont&ecirc;iner Reefer 40'",
    home_log_k1_v: "2.200 caixas &middot; ~22 t",
    home_log_k1_d: "20 pallets de alho (110 caixas de 10 kg cada). Cebola: 1.200 sacos de 20 kg (24 t).",
    home_log_k2_l: "Incoterms Operativos",
    home_log_k2_v: "FCA &middot; FOB &middot; CIF",
    home_log_k2_d: "Embarques mar&iacute;timos e rodovi&aacute;rios com par&acirc;metros Reefer configur&aacute;veis pelo comprador.",
    home_log_k3_l: "Embalagem Marca Pr&oacute;pria",
    home_log_k3_v: "10 kg e 13,6 kg",
    home_log_k3_d: "Caixas de papel&atilde;o exportador (30 lb para a Europa) e sacos de rede de 20 kg.",
    home_log_k4_l: "Temporada de Exporta&ccedil;&atilde;o",
    home_log_k4_v: "Alho Nov&ndash;Jul",
    home_log_k4_d: "Colheita do alho Out&ndash;Nov. Cebola h&iacute;brida: exporta&ccedil;&atilde;o Fev&ndash;Jul.",
    home_log_note: "Consulte a ficha t&eacute;cnica completa do Reefer 40 p&eacute;s, o calend&aacute;rio m&ecirc;s a m&ecirc;s e as perguntas frequentes.",
    home_log_cta: "Ver ficha Reefer, calend&aacute;rio e FAQ",
    home_quote_idx: "[ 02 &mdash; COTADOR COMEX ]",
    home_quote_alt: "Prefere enviar uma mensagem direta? <a href=\"/pt/contact/\">Ir para Contato Comex &rarr;</a>",
    page_prod_eyebrow: "[ CAT&Aacute;LOGO EXPORT&Aacute;VEL ]",
    page_prod_title: "Produtos do Vale de Uco para o mundo",
    page_prod_lead: "Nossa oferta export&aacute;vel re&uacute;ne hortali&ccedil;as frescas de produ&ccedil;&atilde;o pr&oacute;pria, nozes regionais e vinhos de altitude de San Carlos, Mendoza.",
    prod_jump_1: "Hortali&ccedil;as frescas",
    prod_jump_2: "Nozes do Vale de Uco",
    prod_jump_3: "Vinhos Delator de Sue&ntilde;os",
    cat_veg_idx: "[ 01 &mdash; HORTALI&Ccedil;AS FRESCAS ]",
    cat_veg_title: "Alho, Cebola e Cenoura",
    cat_nut_idx: "[ 02 &mdash; OLEAGINOSAS ]",
    cat_nut_title: "Nozes do Vale de Uco",
    cat_nut_sub: "Variedades Chandler e Hartley nas apresenta&ccedil;&otilde;es com casca, borboleta (halves), quartos e peda&ccedil;os (pieces).",
    cat_wine_idx: "[ 03 &mdash; VINHOS AUTORAIS ]",
    cat_wine_title: "Vinhos Delator de Sue&ntilde;os",
    cat_wine_sub: "Seis r&oacute;tulos de produ&ccedil;&atilde;o limitada nascidos em vinhedos de altitude em San Carlos, Vale de Uco.",
    hp_sub: "Hortali&ccedil;as frescas, oleaginosas e vinhos de altitude do Vale de Uco sob padr&otilde;es internacionais.",
    hp_ajo_kicker: "Spring Violeta e Colorado",
    hp_ajo_desc: "Alho fresco de semente gen&eacute;tica pr&oacute;pria e certifica&ccedil;&atilde;o GLOBALG.A.P., exportado em caixas de 10 kg e 13,6 kg.",
    hp_ajo_spec: "+45 a +70 mm",
    hp_ceb_kicker: "H&iacute;bridas amarelas e roxas",
    hp_ceb_desc: "Bulbos uniformes de alta firmeza e longa vida p&oacute;s-colheita, embalados em sacos de rede de 20 kg.",
    hp_ceb_spec: "+50 a 95+ mm",
    hp_zan_kicker: "Gen&eacute;tica h&iacute;brida selecionada",
    hp_zan_desc: "Cor intensa, do&ccedil;ura natural e consist&ecirc;ncia firme para mercado interno e ind&uacute;stria, com proje&ccedil;&atilde;o regional.",
    hp_zan_spec: "Vale de Uco",
    hp_new_badge: "Nova Linha",
    hp_nut_photo_wait: "Foto em espera",
    hp_nut_photo_sub: "Foto real em breve &middot; Vale de Uco",
    hp_nut_name: "Nozes do Vale de Uco",
    hp_nut_kicker: "Variedades Chandler e Hartley",
    hp_nut_desc: "Comercializa&ccedil;&atilde;o internacional nos formatos com casca, borboleta (halves), quartos e peda&ccedil;os (pieces) adaptados a cada mercado.",
    hp_nut_spec: "Casca &middot; Halves &middot; Pieces",
    hp_wine_name: "Vinhos Delator de Sue&ntilde;os",
    hp_wine_kicker: "San Carlos, Vale de Uco &middot; 1.085&ndash;1.100 m",
    hp_wine_desc: "Linha de vinhos de altitude e edi&ccedil;&atilde;o limitada: Malbec, Bonarda, Bequignol, Rosado de Bequignol, Branco Semill&oacute;n e Naranjo Pedro Xim&eacute;nez.",
    hp_wine_spec: "6 r&oacute;tulos &middot; Fichas PDF",
    hp_link_spec: "Ver ficha",
    hp_link_line: "Ver linha",
    hp_link_wines: "Ver 6 r&oacute;tulos",
    hp_catalog_note: "Consulte calibres completos, comparativos de variedades de nozes, especifica&ccedil;&otilde;es e fichas t&eacute;cnicas em PDF de cada r&oacute;tulo.",
    hp_catalog_cta: "Ver cat&aacute;logo completo",
    page_about_eyebrow: "[ SOBRE N&Oacute;S E ORIGEM ]",
    page_about_title: "Tradi&ccedil;&atilde;o familiar, terroir andino e integra&ccedil;&atilde;o vertical",
    page_about_lead: "Conhe&ccedil;a nossa hist&oacute;ria junto &agrave; <strong>AgroPettina S.A.S.</strong>, a certifica&ccedil;&atilde;o GLOBALG.A.P., o Vale de Uco, nossa semente gen&eacute;tica pr&oacute;pria e a planta de embalagem em Tunuy&aacute;n.",
    page_log_eyebrow: "[ LOG&Iacute;STICA, CALEND&Aacute;RIO E FAQ ]",
    page_log_title: "Log&iacute;stica internacional, disponibilidade anual e perguntas frequentes",
    page_log_lead: "Especifica&ccedil;&otilde;es completas de cont&ecirc;iner Reefer 40 p&eacute;s, Incoterms operativos (FCA, FOB, CIF), calend&aacute;rio de 12 meses e respostas para importadores.",
    page_contact_eyebrow: "[ COM&Eacute;RCIO EXTERIOR ]",
    page_contact_title: "Contato direto e simula&ccedil;&atilde;o de embarque",
    page_contact_lead: "Atendimento comercial em <strong>Espanhol, Ingl&ecirc;s e Portugu&ecirc;s</strong> para coordenar programas anuais e cota&ccedil;&otilde;es FCA, FOB e CIF.",

    // Footer & Modals
    footer_desc: "Bio Cuyo Exportaciones S.A.S. &mdash; Mais de 35 anos cultivando excel&ecirc;ncia no Vale de Uco, Mendoza. Exporta&ccedil;&atilde;o direta de alho fresco com semente gen&eacute;tica pr&oacute;pria, rastreabilidade garantida e inocuidade internacional.",
    footer_col_nav: "Navega&ccedil;&atilde;o",
    footer_col_eco: "Ecossistema",
    footer_col_comex: "Contato Comex",
    footer_rights: "&copy; 2026 <strong>Bio Cuyo Exportaciones S.A.S.</strong> &mdash; Todos os Direitos Reservados.",
    footer_privacy: "Privacidade",
    whatsapp_float: "WHATSAPP COMEX",
    lightbox_close: "FECHAR &#10005;",
    agro_modal_badge: "Site em reformula&ccedil;&atilde;o",
    agro_modal_title: "Em breve em agropettina.com",
    agro_modal_desc: "Estamos renovando o site da <strong>AgroPettina S.A.S.</strong>, nossa empresa produtora no Vale de Uco. Muito em breve estar&aacute; dispon&iacute;vel em <strong>agropettina.com</strong>.",
    agro_modal_ig: "Seguir @agropettina",
    agro_modal_close: "Entendido"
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

function detectPageLanguage() {
  const path = (window.location.pathname || '').toLowerCase();
  if (path === '/en' || path.startsWith('/en/')) return 'en';
  if (path === '/pt' || path.startsWith('/pt/')) return 'pt';
  const htmlLang = (document.documentElement.getAttribute('lang') || 'es').slice(0, 2).toLowerCase();
  return FULL_TRANSLATIONS[htmlLang] ? htmlLang : 'es';
}

function initFullLanguageSwitcher() {
  const langBtns = document.querySelectorAll('.lang-btn');
  const pageLang = detectPageLanguage();
  const isFileProtocol = window.location.protocol === 'file:';

  if (isFileProtocol) {
    const savedLang = localStorage.getItem('biocuyo_lang') || pageLang;
    applyFullLanguage(savedLang);
  } else {
    currentLang = pageLang;
    document.documentElement.setAttribute('lang', currentLang);
    localStorage.setItem('biocuyo_lang', currentLang);
    langBtns.forEach(btn => {
      const isActive = btn.getAttribute('data-lang') === currentLang;
      btn.classList.toggle('active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
    if (typeof refreshCalculator === 'function') {
      refreshCalculator(false);
    }
  }

  langBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const selected = e.currentTarget.getAttribute('data-lang');
      if (!selected || !FULL_TRANSLATIONS[selected]) return;

      if (isFileProtocol || e.currentTarget.tagName !== 'A') {
        e.preventDefault();
        applyFullLanguage(selected);
        localStorage.setItem('biocuyo_lang', selected);
        return;
      }

      localStorage.setItem('biocuyo_lang', selected);
      if (selected === currentLang) {
        e.preventDefault();
        return;
      }

      const targetHref = e.currentTarget.getAttribute('href');
      if (targetHref && window.location.hash) {
        e.preventDefault();
        window.location.href = `${targetHref}${window.location.hash}`;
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

  // Update formatted numbers on completed counters for active locale
  const loc = numberLocale();
  document.querySelectorAll('.counter[data-target][data-done="1"]').forEach(el => {
    const target = parseFloat(el.getAttribute('data-target'));
    const prefix = el.getAttribute('data-prefix') || '';
    if (!Number.isNaN(target)) {
      el.textContent = `${prefix}${target.toLocaleString(loc)}`;
    }
  });

  if (typeof refreshCalculator === 'function') {
    refreshCalculator(false);
  }
}

/* ==========================================================================
   04. CONDITIONAL COMEX SHIPMENT CALCULATOR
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
  },
  // New lines: volume and packaging are agreed per destination market with the sales team
  nuez: {
    custom: true,
    volumeText: { es: 'A definir con el comprador', en: 'To be agreed with buyer', pt: 'A definir com o comprador' },
    containerText: { es: "Contenedor 20' / 40' (a definir)", en: "20' / 40' container (TBD)", pt: "Contêiner 20' / 40' (a definir)" },
    unitsText: { es: 'Según presentación', en: 'Per presentation', pt: 'Conforme apresentação' },
    weightSummary: {
      es: 'Volumen a confirmar con el área comercial',
      en: 'Volume to be confirmed with our sales team',
      pt: 'Volume a confirmar com a área comercial'
    },
    packaging: [
      { value: 'nuez_mercado', es: 'Empaque a convenir según mercado de destino', en: 'Packaging agreed per destination market', pt: 'Embalagem a combinar conforme o mercado de destino' }
    ]
  },
  vino: {
    custom: true,
    volumeText: { es: 'A definir con el comprador', en: 'To be agreed with buyer', pt: 'A definir com o comprador' },
    containerText: { es: 'Carga consolidada o contenedor completo', en: 'Consolidated cargo or full container', pt: 'Carga consolidada ou contêiner completo' },
    unitsText: { es: 'Según volumen de pedido', en: 'Per order volume', pt: 'Conforme volume do pedido' },
    weightSummary: {
      es: 'Volumen a confirmar con el área comercial',
      en: 'Volume to be confirmed with our sales team',
      pt: 'Volume a confirmar com a área comercial'
    },
    packaging: [
      { value: 'vino_cajas', es: 'Cajas de botellas (formato a convenir)', en: 'Bottle cases (format to be agreed)', pt: 'Caixas de garrafas (formato a combinar)' }
    ]
  }
};

function getProductType() {
  const v = document.getElementById('calcVariety')?.value || 'ajo_morado';
  if (v.startsWith('cebolla')) return 'cebolla';
  if (v.startsWith('nuez')) return 'nuez';
  if (v.startsWith('vino')) return 'vino';
  return 'ajo';
}

function getShipmentSummary(rules) {
  const pick = obj => obj[currentLang] || obj.es;
  if (rules.custom) {
    return {
      container: pick(rules.containerText),
      units: pick(rules.unitsText),
      weight: pick(rules.weightSummary),
      volume: pick(rules.volumeText)
    };
  }
  const tonsWord = currentLang === 'en' ? 'tons' : 'toneladas';
  const container = currentLang === 'en'
    ? '40 ft Container'
    : (currentLang === 'pt' ? 'Contêiner de 40 pés' : 'Contenedor de 40 pies');
  return {
    container,
    units: `${rules.units.toLocaleString(numberLocale())} ${pick(rules.unitLabel)}`,
    weight: pick(rules.weightSummary),
    volume: `${rules.tons} ${tonsWord}`
  };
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

  const params = new URLSearchParams(window.location.search);
  const presetProduct = params.get('producto');
  if (presetProduct && varietySelect && Array.from(varietySelect.options).some(o => o.value === presetProduct)) {
    varietySelect.value = presetProduct;
  }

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

  const summary = getShipmentSummary(rules);
  if (volumeInput) volumeInput.value = summary.volume;

  const isFCA = (incotermSelect?.value || 'FCA') === 'FCA';
  if (originGroup) originGroup.hidden = !isFCA;
  if (portGroup) portGroup.hidden = isFCA;
  if (portInput) portInput.required = !isFCA;

  const elCont = document.getElementById('outputContainers');
  const elBoxes = document.getElementById('outputBoxes');
  const elWeight = document.getElementById('outputGrossWeight');

  if (elCont) elCont.textContent = summary.container;
  if (elBoxes) elBoxes.textContent = summary.units;
  if (elWeight) elWeight.textContent = summary.weight;
}

function sendQuotation() {
  const form = document.getElementById('comexCalcForm');
  const statusEl = document.getElementById('calcStatus');
  if (statusEl) statusEl.hidden = true;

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
  const summary = getShipmentSummary(rules);
  const units = summary.units;

  const L = {
    es: {
      hi: 'Hola Bio Cuyo Exportaciones, solicito cotización formal:',
      prod: 'Producto', pack: 'Formato de empaque', load: 'Resumen de embarque',
      inco: 'Incoterm', origin: 'Origen', port: 'Puerto de destino',
      temp: 'Temperatura en tránsito', hum: 'Humedad relativa', air: 'Renovación de aire',
      company: 'Empresa importadora', contact: 'Referente comercial', email: 'Email', phone: 'Teléfono',
      cont: 'Contenedor de 40 pies'
    },
    en: {
      hi: 'Hello Bio Cuyo Exportaciones, I request a formal quotation:',
      prod: 'Product', pack: 'Packaging format', load: 'Shipment summary',
      inco: 'Incoterm', origin: 'Origin', port: 'Destination port',
      temp: 'Transit temperature', hum: 'Relative humidity', air: 'Air exchange',
      company: 'Importing company', contact: 'Sales contact', email: 'Email', phone: 'Phone',
      cont: '40 ft container'
    },
    pt: {
      hi: 'Olá Bio Cuyo Exportaciones, solicito cotação formal:',
      prod: 'Produto', pack: 'Formato de embalagem', load: 'Resumo de embarque',
      inco: 'Incoterm', origin: 'Origem', port: 'Porto de destino',
      temp: 'Temperatura em trânsito', hum: 'Umidade relativa', air: 'Renovação de ar',
      company: 'Empresa importadora', contact: 'Contato comercial', email: 'Email', phone: 'Telefone',
      cont: 'Contêiner de 40 pés'
    }
  }[currentLang] || {};

  const weightSummary = summary.weight;
  const lines = [
    L.hi,
    `• ${L.prod}: ${selText('calcVariety')}`,
    `• ${L.pack}: ${selText('calcPackaging')}`,
    `• ${L.load}: ${summary.container}, ${units}, ${weightSummary}`,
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
        resumen: `${summary.container}, ${units}, ${weightSummary}`,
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
   05. ANIMATED KPI COUNTERS
   ========================================================================== */
function initCounters() {
  const counters = document.querySelectorAll('.counter[data-target]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseFloat(el.getAttribute('data-target'));
        const prefix = el.getAttribute('data-prefix') || '';
        const duration = 1400;
        const startTime = performance.now();

        function step(now) {
          const progress = Math.min((now - startTime) / duration, 1);
          const eased = 1 - Math.pow(2, -10 * progress);
          const current = Math.floor(eased * target);
          const loc = numberLocale();
          el.textContent = `${prefix}${current.toLocaleString(loc)}`;
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = `${prefix}${target.toLocaleString(loc)}`;
            el.setAttribute('data-done', '1');
          }
        }

        requestAnimationFrame(step);
        obs.unobserve(el);
      }
    });
  }, { threshold: 0.25 });

  counters.forEach(c => observer.observe(c));
}

/* ==========================================================================
   06. EDITORIAL GALLERY LIGHTBOX (WITH PREV / NEXT / KEYBOARD)
   ========================================================================== */
function initGalleryLightbox() {
  const box = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const caption = document.getElementById('lightboxCaption');
  const counterEl = document.getElementById('lightboxCounter');
  const closeBtn = document.getElementById('lightboxClose');
  const prevBtn = document.getElementById('lightboxPrev');
  const nextBtn = document.getElementById('lightboxNext');
  const items = Array.from(document.querySelectorAll('.gallery-item'));
  if (!box || !img || !items.length) return;

  let currentIndex = 0;

  const show = (index) => {
    currentIndex = (index + items.length) % items.length;
    const item = items[currentIndex];
    const thumb = item.querySelector('img');
    const figcap = item.querySelector('figcaption');
    if (!thumb) return;

    img.src = thumb.src;
    img.alt = thumb.alt;
    if (caption) caption.textContent = figcap?.textContent || thumb.alt || '';
    if (counterEl) {
      const label = currentLang === 'en' ? 'GALLERY' : (currentLang === 'pt' ? 'GALERIA' : 'GALERÍA');
      counterEl.textContent = `${label} · ${String(currentIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    }
    box.hidden = false;
    document.body.classList.add('modal-open');
  };

  const close = () => {
    box.hidden = true;
    img.src = '';
    if (caption) caption.textContent = '';
    document.body.classList.remove('modal-open');
  };

  items.forEach((item, idx) => {
    item.addEventListener('click', () => show(idx));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        show(idx);
      }
    });
  });

  prevBtn?.addEventListener('click', () => show(currentIndex - 1));
  nextBtn?.addEventListener('click', () => show(currentIndex + 1));
  closeBtn?.addEventListener('click', close);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });

  document.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(currentIndex - 1);
    if (e.key === 'ArrowRight') show(currentIndex + 1);
  });
}

/* ==========================================================================
   06b. AGROPETTINA REDESIGN NOTICE MODAL
   ========================================================================== */
function initAgroRedesignModal() {
  if (!AGROPETTINA_UNDER_REDESIGN) return;
  const modal = document.getElementById('agroModal');
  const closeBtn = document.getElementById('agroModalClose');
  const okBtn = document.getElementById('agroModalOk');
  const triggers = document.querySelectorAll('[data-agro-link]');
  if (!modal || !triggers.length) return;

  let lastTrigger = null;

  const open = (trigger) => {
    lastTrigger = trigger || null;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    closeBtn?.focus();
  };

  const close = () => {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    lastTrigger?.focus();
  };

  triggers.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      open(link);
    });
  });

  closeBtn?.addEventListener('click', close);
  okBtn?.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });
}

/* ==========================================================================
   07. CONTACT FORM (VERIFIED SERVER DELIVERY VIA CLOUDFLARE PAGES FUNCTION)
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
