/**
 * Cloudflare Pages Middleware — Agentic Web Layer for Bio Cuyo Exportaciones S.A.S.
 *
 * 1. Markdown Content Negotiation (Accept: text/markdown) with Vary: Accept on all HTML routes
 * 2. Agent-friendly HTTP 404 responses (text/markdown when requested, HTML 404.html for browsers)
 * 3. Discovery Link headers pointing to /llms.txt and /sitemap.xml
 */

const SITE_URL = 'https://www.biocuyoexportaciones.com';

const LINK_HEADER = [
  `<${SITE_URL}/llms.txt>; rel="alternate"; type="text/markdown"; title="LLMs summary"`,
  `<${SITE_URL}/llms-full.txt>; rel="alternate"; type="text/markdown"; title="Full AI export dossier"`,
  `<${SITE_URL}/sitemap.xml>; rel="sitemap"; type="application/xml"`
].join(', ');

/**
 * RFC 9110 Accept header parser for text/markdown negotiation.
 * Returns true only when text/markdown is explicitly requested with quality >= text/html.
 */
function wantsMarkdown(request) {
  const accept = (request.headers.get('Accept') || '').toLowerCase();
  if (!accept || !accept.includes('markdown')) return false;

  let qMarkdown = 0;
  let qHtml = 0;

  for (const rawPart of accept.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    const segments = part.split(';').map(s => s.trim());
    const mediaType = segments[0];
    let q = 1.0;

    for (let i = 1; i < segments.length; i++) {
      if (segments[i].startsWith('q=')) {
        const parsed = parseFloat(segments[i].slice(2));
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }

    if (mediaType === 'text/markdown' || mediaType === 'text/x-markdown') {
      qMarkdown = Math.max(qMarkdown, q);
    } else if (mediaType === 'text/html' || mediaType === 'application/xhtml+xml') {
      qHtml = Math.max(qHtml, q);
    }
  }

  return qMarkdown > 0 && qMarkdown >= qHtml;
}

function appendVaryAccept(headers) {
  const existing = headers.get('Vary');
  if (!existing) {
    headers.set('Vary', 'Accept');
    return;
  }
  const values = existing.split(',').map(v => v.trim().toLowerCase());
  if (!values.includes('accept')) {
    headers.set('Vary', `${existing}, Accept`);
  }
}

function normalizePath(pathname) {
  let p = pathname || '/';
  if (p.endsWith('/index.html')) {
    p = p.slice(0, -'index.html'.length) || '/';
  }
  if (p.length > 1 && p.endsWith('/')) {
    p = p.slice(0, -1);
  }
  return p.toLowerCase();
}

function buildMarkdownResponse(body, status = 200, isHead = false) {
  const headers = new Headers({
    'Content-Type': 'text/markdown; charset=utf-8',
    'Vary': 'Accept',
    'Link': LINK_HEADER,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store'
  });

  if (status === 404) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return new Response(isHead ? null : body, { status, headers });
}

function buildHomeEsMarkdown() {
  return `# Bio Cuyo Exportaciones S.A.S.

> Exportadora directa de ajo fresco prémium, cebolla híbrida y zanahoria híbrida desde el Valle de Uco, Mendoza, Argentina. Más de 360.000 cajas de ajo fresco al año producidas en 350 hectáreas propias con 100% semilla genética propia y certificación GLOBALG.A.P.

- **URL Canónica (ES):** ${SITE_URL}/
- **English Edition:** ${SITE_URL}/en/
- **Versão em Português:** ${SITE_URL}/pt/
- **Resumen para IA:** ${SITE_URL}/llms.txt
- **Dossier completo para IA:** ${SITE_URL}/llms-full.txt
- **Páginas institucionales:** [Productos](${SITE_URL}/productos/) · [Nosotros y Origen](${SITE_URL}/about/) · [Logística, Calendario y FAQ](${SITE_URL}/logistica/) · [Contacto y Cotizador](${SITE_URL}/contact/) · [Privacidad](${SITE_URL}/privacy/)

## Indicadores Clave

- **+360.000** cajas de ajo fresco prémium exportadas al año
- **350** hectáreas propias en el Valle de Uco, Mendoza
- **+35** años de trayectoria familiar (Bio Cuyo fundada en 2018 como exportadora directa del Grupo Pettina)
- **100%** semilla genética propia (respaldada por 9 años de investigación en laboratorio y campo)
- **Certificación:** GLOBALG.A.P. (Alianza Global para las Buenas Prácticas Agrícolas)
- **Integración Vertical:** En sinergia directa con **AgroPettina S.A.S.** (producción en origen — https://agropettina.com)

## Terruño: Valle de Uco, Mendoza

Producción ubicada en **El Cepillo, San Carlos y Tunuyán (Mendoza, Argentina)**, al pie de la Cordillera de los Andes:
1. **Agua pura del deshielo andino:** riego puro y sostenible naturalmente filtrado.
2. **Microclima privilegiado:** más de 300 días de sol al año y marcada amplitud térmica.
3. **Excelencia de altura:** intensa radiación UV y suelos aluviales con excelente drenaje.

## Oferta Exportable

| Producto | Variedades | Calibres | Empaque | Destino Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Ajo Fresco** (Insignia) | Ajo Spring Violeta (Chino Morado) y Ajo Colorado | +45 mm a +70 mm | Cajas cartón corrugado 10 kg y 13,6 kg (30 lb) marca propia | México, EE.UU., Brasil, Canadá, España y Australia |
| **Cebolla Híbrida** | Amarillas y rojas híbridas | +50 mm a 95+ mm | Bolsa rejilla 20 kg | Brasil, Chile y Europa |
| **Zanahoria Híbrida** | Genética híbrida seleccionada | Selección fresca | Mercado nacional / industria | Nacional / Industria local (proyección a Brasil) |

## Logística Internacional y Ficha Contenedor Reefer 40 pies

- **Incoterms operativos:** FCA (Mendoza), FOB y CIF
- **Puertos marítimos:** Puerto de Buenos Aires (Argentina) y Puerto de San Antonio (Chile), más tránsito terrestre refrigerado puerta a puerta
- **Carga estándar Ajo (Reefer 40'):** 20 pallets (110 cajas/pallet) = 2.200 cajas de 10 kg (~22.000 kg / 22 toneladas netas)
- **Carga estándar Cebolla (Reefer 40'):** 1.200 bolsas rejilla de 20 kg (24.000 kg / 24 toneladas netas)
- **Parámetros configurables por el comprador:** temperatura en tránsito (ej. -2 °C o -3 °C), humedad relativa (ej. 60%) y renovación de aire (ej. 25)

## Calendario Anual de Cosecha y Exportación

- **Ajo:** Cosecha Octubre–Noviembre | Exportación Noviembre–Julio (Ene–Jul y Nov–Dic)
- **Cebolla:** Cosecha Febrero y Noviembre | Exportación Febrero–Julio
- **Zanahoria:** Cosecha Marzo y Octubre | Disponibilidad Marzo–Mayo y Octubre–Diciembre

## Trazabilidad de Punta a Punta (Planta de Empaque Tunuyán)

1. Desarrollo genético (semilla propia, 9 años de I+D)
2. Cultivo a campo (350 ha propias en Valle de Uco)
3. Cosecha y almacenamiento en bins
4. Empaque y acondicionamiento (Planta Tunuyán: cepillado, corte de raíces, calibrado y marca propia)
5. Distribución internacional

## Preguntas Frecuentes (FAQ)

- **¿Qué variedades exportan?** Ajo Spring Violeta (Chino Morado) y Ajo Colorado (+45 a +70 mm), cebolla híbrida amarilla y roja (+50 a 95+ mm), y zanahoria híbrida (mercado nacional con proyección a Brasil).
- **¿Qué certificación tienen?** GLOBALG.A.P. con trazabilidad integral desde semilla propia hasta destino.
- **¿Qué capacidad tiene un contenedor Reefer de 40 pies?** Ajo: 20 pallets / 2.200 cajas de 10 kg (~22 t). Cebolla: 1.200 bolsas de 20 kg (24 t).
- **¿Con qué Incoterms y puertos operan?** FCA Mendoza, FOB y CIF desde Buenos Aires (AR) y San Antonio (CL), más transporte terrestre refrigerado.

## Contacto Comercio Exterior (ES / EN / PT)

- **Dirección:** La Argentina 1309, Tunuyán, Valle de Uco, Mendoza, Argentina
- **Email:** sales@biocuyo.company
- **Teléfonos / WhatsApp Comex:** +54 2622 50 6118 / +54 2622 67 9626 (https://wa.me/5492622506118)
- **Director General:** Fabricio Pettina
- **Instagram:** https://www.instagram.com/agropettina/
`;
}

function buildHomeEnMarkdown() {
  return `# Bio Cuyo Exportaciones S.A.S. (English Edition)

> Direct Argentine exporter of premium fresh garlic, hybrid onions, and hybrid carrots grown in the Uco Valley, Mendoza, Argentina. Exporting over 360,000 boxes of fresh garlic per year from 350 own hectares with 100% proprietary seed genetics and GLOBALG.A.P. certification.

- **Canonical URL (EN):** ${SITE_URL}/en/
- **Versión en Español:** ${SITE_URL}/
- **Versão em Português:** ${SITE_URL}/pt/
- **AI Summary:** ${SITE_URL}/llms.txt
- **Full AI Dossier:** ${SITE_URL}/llms-full.txt
- **Company Pages:** [Products](${SITE_URL}/en/productos/) · [About & Origin](${SITE_URL}/en/about/) · [Logistics, Calendar & FAQ](${SITE_URL}/en/logistica/) · [Contact & Estimator](${SITE_URL}/en/contact/) · [Privacy](${SITE_URL}/privacy/)

## Key Metrics

- **360,000+** boxes of premium fresh garlic exported per year
- **350** own hectares in the Uco Valley, Mendoza, Argentina
- **35+** years of family farming heritage (direct exporter founded in 2018 under Grupo Pettina)
- **100%** proprietary seed genetics (backed by 9 years of laboratory and field R&D)
- **Certification:** GLOBALG.A.P. (Good Agricultural Practices)
- **Vertical Integration:** Single-origin farmland operated with sister producer **AgroPettina S.A.S.** (https://agropettina.com)

## Export Offer

| Product | Varieties | Sizes | Packaging | Main Destinations |
| :--- | :--- | :--- | :--- | :--- |
| **Fresh Garlic** (Flagship) | Spring Violet (Chinese Purple) & Red Garlic | +45 mm to +70 mm | 10 kg & 13.6 kg (30 lb) branded corrugated cartons | Mexico, USA, Brazil, Canada, Spain, Australia |
| **Hybrid Onion** | Yellow & red hybrids | +50 mm to 95+ mm | 20 kg mesh bags | Brazil, Chile, Europe |
| **Hybrid Carrot** | Selected hybrid genetics | Fresh grade | Domestic / industrial | Argentina domestic (export outlook to Brazil) |
| **Walnuts** (New line) | Chandler & Hartley (Uco Valley) | In-shell, halves, quarters & pieces | Agreed per destination market | New international markets |
| **Delator de Sueños Wines** (New line) | Malbec, Bonarda, Bequignol, Bequignol Rosé, White (Semillón), Orange (Pedro Ximénez) | Vintages 2022–2025 | Bottle cases (format to be agreed) | Domestic & international distribution |

## International Logistics & 40 ft Reefer Container Specs

- **Incoterms:** FCA (Mendoza), FOB, CIF
- **Ports & Transit:** Maritime shipments from Buenos Aires (Argentina) and San Antonio (Chile), plus door-to-door refrigerated overland transport
- **Garlic 40 ft Reefer Load:** 20 pallets (110 boxes/pallet) = 2,200 boxes of 10 kg (~22 metric tons net)
- **Hybrid Onion 40 ft Reefer Load:** 1,200 mesh bags of 20 kg (24 metric tons net)
- **Buyer-Configurable Parameters:** Transit temperature (e.g. -2 °C or -3 °C), relative humidity (e.g. 60%), air exchange (e.g. 25)

## Annual Harvest & Export Calendar

- **Garlic:** Harvest Oct–Nov | Export Nov–Jul (Jan–Jul & Nov–Dec)
- **Hybrid Onion:** Harvest Feb & Nov | Export Feb–Jul
- **Hybrid Carrot:** Harvest Mar & Oct | Availability Mar–May & Oct–Dec

## Direct Export Desk (ES / EN / PT)

- **Headquarters & Packing Plant:** La Argentina 1309, Tunuyán, Uco Valley, Mendoza, Argentina
- **Email:** sales@biocuyo.company
- **Phone / WhatsApp Comex:** +54 2622 50 6118 / +54 2622 67 9626 (https://wa.me/5492622506118)
- **Managing Director:** Fabricio Pettina
- **Instagram:** https://www.instagram.com/agropettina/
`;
}

function buildHomePtMarkdown() {
  return `# Bio Cuyo Exportaciones S.A.S. (Versão em Português)

> Exportadora direta argentina de alho fresco premium, cebola híbrida e cenoura híbrida cultivados no Vale de Uco, Mendoza, Argentina. Mais de 360.000 caixas de alho fresco por ano produzidas em 350 hectares próprios com 100% semente genética própria e certificação GLOBALG.A.P.

- **URL Canônica (PT):** ${SITE_URL}/pt/
- **Versión en Español:** ${SITE_URL}/
- **English Edition:** ${SITE_URL}/en/
- **Resumo para IA:** ${SITE_URL}/llms.txt
- **Dossiê completo para IA:** ${SITE_URL}/llms-full.txt
- **Páginas institucionais:** [Produtos](${SITE_URL}/pt/productos/) · [Sobre e Origem](${SITE_URL}/pt/about/) · [Logística, Calendário e FAQ](${SITE_URL}/pt/logistica/) · [Contato e Cotador](${SITE_URL}/pt/contact/) · [Privacidade](${SITE_URL}/privacy/)

## Indicadores Principais

- **+360.000** caixas de alho fresco premium exportadas por ano
- **350** hectares próprios no Vale de Uco, Mendoza, Argentina
- **+35** anos de tradição familiar (Bio Cuyo fundada em 2018 no Grupo Pettina)
- **100%** semente genética própria (9 anos de pesquisa contínua em laboratório e campo)
- **Certificação:** GLOBALG.A.P. (Aliança Global para as Boas Práticas Agrícolas)
- **Integração Vertical:** Em sinergia com a **AgroPettina S.A.S.** (produção na origem — https://agropettina.com)

## Oferta Exportável

| Produto | Variedades | Calibres | Embalagem | Destino Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Alho Fresco** | Alho Spring Violeta (Chinês Roxo) e Alho Colorado | +45 mm a +70 mm | Caixas papelão 10 kg e 13,6 kg (30 lb) marca própria | México, EUA, Brasil, Canadá, Espanha e Austrália |
| **Cebola Híbrida** | Amarelas e roxas híbridas | +50 mm a 95+ mm | Saco de rede 20 kg | Brasil, Chile e Europa |
| **Cenoura Híbrida** | Genética híbrida selecionada | Seleção fresca | Mercado interno / indústria | Nacional (projeção de exportação para o Brasil) |

## Logística Internacional e Contêiner Reefer 40 pés

- **Incoterms:** FCA (Mendoza), FOB e CIF
- **Portos e Transporte:** Embarques marítimos por Buenos Aires (Argentina) e San Antonio (Chile), além de transporte rodoviário refrigerado porta a porta
- **Carga padrão Alho (Reefer 40'):** 20 pallets (110 caixas/pallet) = 2.200 caixas de 10 kg (~22 toneladas líquidas)
- **Carga padrão Cebola (Reefer 40'):** 1.200 sacos de rede de 20 kg (24 toneladas líquidas)
- **Parâmetros configuráveis:** temperatura (ex. -2 °C ou -3 °C), umidade relativa (ex. 60%) e renovação de ar (ex. 25)

## Calendário Anual de Colheita e Exportação

- **Alho:** Colheita Outubro–Novembro | Exportação Novembro–Julho (Jan–Jul e Nov–Dez)
- **Cebola:** Colheita Fevereiro e Novembro | Exportação Fevereiro–Julho
- **Cenoura:** Colheita Março e Outubro | Disponibilidade Março–Maio e Outubro–Dezembro

## Contato Comércio Exterior (ES / EN / PT)

- **Endereço:** La Argentina 1309, Tunuyán, Vale de Uco, Mendoza, Argentina
- **Email:** sales@biocuyo.company
- **Telefones / WhatsApp Comex:** +54 2622 50 6118 / +54 2622 67 9626 (https://wa.me/5492622506118)
- **Diretor Geral:** Fabricio Pettina
`;
}

function buildAboutMarkdown() {
  return `# About Bio Cuyo Exportaciones S.A.S. / Nosotros

> Vertically integrated Argentine grower-exporter of fresh garlic, hybrid onions, and hybrid carrots from the Uco Valley, Mendoza, Argentina.

- **URL:** ${SITE_URL}/about/
- **Legal Entity:** Bio Cuyo Exportaciones S.A.S. (Grupo Pettina)
- **Founded:** 2018 (export arm), backed by 35+ years of Pettina family agricultural tradition
- **Managing Director:** Fabricio Pettina
- **Production Partner:** AgroPettina S.A.S. (https://agropettina.com)
- **Headquarters & Packing Plant:** La Argentina 1309, Tunuyán, Valle de Uco, Mendoza, Argentina

## Vertical Integration & Traceability

Bio Cuyo Exportaciones S.A.S. conceives international trade directly from the field. Working as one vertically integrated team alongside sister farming company **AgroPettina S.A.S.**, we control all 350 own hectares in El Cepillo (San Carlos) and Tunuyán, Mendoza, managing all five stages of the supply chain:
1. Proprietary seed genetics (9 years of laboratory research and field selection)
2. Field cultivation irrigated with pure Andean snowmelt water
3. Harvest and bin storage
4. Conditioning, brushing, root-trimming, sizing, and branded packing at our Tunuyán Packing Plant
5. Direct international distribution under FCA, FOB, and CIF terms

## Food Safety & Quality Standards

- **Certification:** International **GLOBALG.A.P.** certification for Good Agricultural Practices and food safety
- **Annual Export Volume:** Over 360,000 boxes of fresh garlic per year
- **Markets Served:** Mexico, United States, Brazil, Canada, Spain, Australia, Chile, and Europe

## Related Links

- [Home (Español)](${SITE_URL}/) · [English](${SITE_URL}/en/) · [Português](${SITE_URL}/pt/)
- [Contact Export Desk](${SITE_URL}/contact/) · [Privacy Policy](${SITE_URL}/privacy/)
- [LLMs Summary](${SITE_URL}/llms.txt)
`;
}

function buildContactMarkdown() {
  return `# Contact Bio Cuyo Exportaciones S.A.S. / Contacto Comex

> Direct International Trade (Comex) desk for B2B fresh garlic and hybrid onion container quotations (FCA Mendoza, FOB, CIF). Multilingual service in Spanish, English, and Portuguese.

- **URL:** ${SITE_URL}/contact/
- **Commercial Email:** sales@biocuyo.company
- **Phones / WhatsApp Comex:** +54 2622 50 6118 / +54 2622 67 9626
- **Direct WhatsApp:** https://wa.me/5492622506118
- **Languages Supported:** Spanish (ES), English (EN), Portuguese (PT)
- **Headquarters & Packing Plant:** La Argentina 1309, Tunuyán, Valle de Uco, Mendoza, Argentina
- **Instagram:** https://www.instagram.com/agropettina/

## What to Include When Requesting a Quote

To receive a formal B2B quotation quickly, please specify:
1. **Product & variety:** Spring Violet Garlic, Red Garlic, Yellow Hybrid Onion, or Red Hybrid Onion
2. **Desired caliber:** Garlic (+45 mm to +70 mm) or Onion (+50 mm to 95+ mm)
3. **Packaging:** 10 kg box, 13.6 kg (30 lb) box for Europe, or 20 kg onion mesh bag
4. **Incoterm & destination:** FCA Mendoza, FOB, or CIF + destination port (e.g., Santos, Rotterdam, Manzanillo, Miami)
5. **Reefer transit preferences (optional):** temperature (e.g., -2 °C / -3 °C), relative humidity (e.g., 60%), air exchange (e.g., 25)
6. **Importer details:** Company name, contact person, corporate email, and phone

## Online Tools & Pages

- [Online Shipment Simulator (ES)](${SITE_URL}/#cotizador) · [EN](${SITE_URL}/en/#cotizador) · [PT](${SITE_URL}/pt/#cotizador)
- [About Bio Cuyo](${SITE_URL}/about/) · [Privacy Policy](${SITE_URL}/privacy/) · [LLMs Summary](${SITE_URL}/llms.txt)
`;
}

function buildPrivacyMarkdown() {
  return `# Privacy Policy / Política de Privacidad — Bio Cuyo Exportaciones S.A.S.

> How Bio Cuyo Exportaciones S.A.S. collects, uses, and protects business contact data submitted through our international trade website.

- **URL:** ${SITE_URL}/privacy/
- **Data Controller:** Bio Cuyo Exportaciones S.A.S. — La Argentina 1309, Tunuyán, Mendoza, Argentina
- **Privacy Contact:** sales@biocuyo.company
- **Last Updated:** 2026-12-21

## 1. Information We Collect

We only collect business contact details voluntarily submitted by prospective importers and commercial partners through our quotation simulator or direct contact form: importing company name, representative name and position, corporate email address, contact phone number, shipment requirements (product, packaging, Incoterm, port, Reefer parameters), and inquiry message.

## 2. Purpose of Processing

Submitted information is used exclusively to respond to commercial inquiries, prepare FCA/FOB/CIF export quotations, coordinate logistics, and manage B2B commercial relationships. We do not sell, rent, or trade personal or corporate data to third parties for advertising.

## 3. Security & Anti-Spam Protection

Forms on our website are protected using **Cloudflare Turnstile** to prevent automated spam and abuse, and submissions are transmitted over HTTPS to server-side Cloudflare Pages Functions. We do not use invasive third-party advertising trackers; language preference is stored locally in the browser (\`localStorage\`).

## 4. Data Retention & Your Rights

In accordance with Argentine Personal Data Protection Law No. 25.326 and applicable international privacy principles, you may request access, rectification, update, or deletion of your contact data at any time by emailing **sales@biocuyo.company**.

## Related Links

- [Home](${SITE_URL}/) · [About](${SITE_URL}/about/) · [Contact](${SITE_URL}/contact/) · [LLMs Summary](${SITE_URL}/llms.txt)
`;
}

function buildLogisticaMarkdown(lang = 'es') {
  if (lang === 'en') {
    return `# Logistics, Seasonality & Export FAQ — Bio Cuyo Exportaciones S.A.S.

> Complete 40 ft Reefer container technical sheet, operating Incoterms (FCA Mendoza, FOB, CIF), 12-month harvest and export calendar, and buyer FAQ.

- **Canonical URL (EN):** ${SITE_URL}/en/logistica/
- **Español:** ${SITE_URL}/logistica/ · **Português:** ${SITE_URL}/pt/logistica/

## Incoterms, Ports & Packaging

- **Operating Incoterms:** FCA (Mendoza), FOB, CIF
- **Maritime Export Ports:** Port of Buenos Aires (Argentina) and Port of San Antonio (Chile), plus refrigerated door-to-door overland shipments
- **Garlic Packaging:** 10 kg corrugated export boxes (own brand) and 13.6 kg (30 lb) branded cartons (Europe)
- **Hybrid Onion Packaging:** 20 kg mesh bags

## 40 ft Reefer Container Technical Sheet

- **Garlic Standard Load:** 20 pallets (110 boxes/pallet) = 2,200 boxes of 10 kg (~22,000 kg / 22 metric tons net)
- **Hybrid Onion Standard Load:** 1,200 mesh bags of 20 kg (24,000 kg / 24 metric tons net)
- **Buyer-Configurable Parameters:** Transit temperature (e.g. -2 °C or -3 °C), relative humidity (e.g. 60%), air exchange (e.g. 25)

## Annual Harvest & Export Calendar

- **Garlic:** Harvest October–November | Export November–July (Jan–Jul & Nov–Dec)
- **Hybrid Onion:** Harvest February & November | Export February–July
- **Hybrid Carrot:** Harvest March & October | Availability March–May & October–December

## Export FAQ Highlights

- **Varieties:** Spring Violet Garlic (Chinese Purple) & Red Garlic (+45 to +70 mm); yellow & red hybrid onions (+50 to 95+ mm); hybrid carrots (domestic, Brazil outlook).
- **Certification:** International **GLOBALG.A.P.** + 100% proprietary garlic seed genetics (9 years of lab & field R&D).
- **Export Desk:** sales@biocuyo.company | +54 2622 50 6118 / +54 2622 67 9626 (ES / EN / PT) | [Online Estimator](${SITE_URL}/en/contact/#cotizador)
`;
  }
  if (lang === 'pt') {
    return `# Logística, Calendário e FAQ — Bio Cuyo Exportaciones S.A.S.

> Ficha técnica completa do contêiner Reefer 40 pés, Incoterms operativos (FCA Mendoza, FOB, CIF), calendário anual de colheita e exportação e perguntas frequentes.

- **URL Canônica (PT):** ${SITE_URL}/pt/logistica/
- **Español:** ${SITE_URL}/logistica/ · **English:** ${SITE_URL}/en/logistica/

## Incoterms, Portos e Embalagem

- **Incoterms:** FCA (Mendoza), FOB e CIF
- **Portos marítimos:** Buenos Aires (Argentina) e San Antonio (Chile), além de transporte rodoviário refrigerado porta a porta
- **Embalagem Alho:** Caixas de papelão ondulado de 10 kg e 13,6 kg (30 lb, Europa) com marca própria
- **Embalagem Cebola Híbrida:** Sacos de rede de 20 kg

## Ficha Técnica Contêiner Reefer 40 pés

- **Carga padrão Alho:** 20 pallets (110 caixas/pallet) = 2.200 caixas de 10 kg (~22 toneladas líquidas)
- **Carga padrão Cebola:** 1.200 sacos de rede de 20 kg (24 toneladas líquidas)
- **Parâmetros configuráveis:** Temperatura em trânsito (ex. -2 °C ou -3 °C), umidade relativa (ex. 60%) e renovação de ar (ex. 25)

## Calendário Anual de Colheita e Exportação

- **Alho:** Colheita Outubro–Novembro | Exportação Novembro–Julho (Jan–Jul e Nov–Dez)
- **Cebola Híbrida:** Colheita Fevereiro e Novembro | Exportação Fevereiro–Julho
- **Cenoura Híbrida:** Colheita Março e Outubro | Disponibilidade Março–Maio e Outubro–Dezembro

## Contato Comex

- **Email:** sales@biocuyo.company | **WhatsApp:** +54 2622 50 6118 / +54 2622 67 9626 (ES / EN / PT) | [Cotador Online](${SITE_URL}/pt/contact/#cotizador)
`;
  }
  return `# Logística, Calendario y Preguntas Frecuentes — Bio Cuyo Exportaciones S.A.S.

> Ficha técnica completa de contenedor Reefer 40 pies, Incoterms operativos (FCA Mendoza, FOB, CIF), calendario anual de cosecha y exportación y preguntas frecuentes de exportación.

- **URL Canónica (ES):** ${SITE_URL}/logistica/
- **English:** ${SITE_URL}/en/logistica/ · **Português:** ${SITE_URL}/pt/logistica/

## Incoterms, Puertos y Embalaje

- **Incoterms:** FCA (Mendoza), FOB y CIF
- **Puertos marítimos:** Puerto de Buenos Aires (Argentina) y Puerto de San Antonio (Chile), más tránsitos terrestres refrigerados puerta a puerta
- **Embalaje Ajo:** Cajas de cartón corrugado de 10 kg y 13,6 kg (30 lb, Europa) con marca propia exportadora
- **Embalaje Cebolla Híbrida:** Bolsas rejilla de 20 kg

## Ficha Técnica Contenedor Reefer 40 pies

- **Carga estándar Ajo:** 20 pallets (110 cajas/pallet) = 2.200 cajas de 10 kg (~22.000 kg / 22 toneladas netas)
- **Carga estándar Cebolla:** 1.200 bolsas rejilla de 20 kg (24.000 kg / 24 toneladas netas)
- **Parámetros configurables por el comprador:** Temperatura en tránsito (ej. -2 °C o -3 °C), humedad relativa (ej. 60%) y renovación de aire (ej. 25)

## Calendario Anual de Cosecha y Exportación

- **Ajo:** Cosecha Octubre–Noviembre | Exportación Noviembre–Julio (Ene–Jul y Nov–Dic)
- **Cebolla Híbrida:** Cosecha Febrero y Noviembre | Exportación Febrero–Julio
- **Zanahoria Híbrida:** Cosecha Marzo y Octubre | Disponibilidad Marzo–Mayo y Octubre–Diciembre

## Preguntas Frecuentes Clave

- **Variedades:** Ajo Spring Violeta (Chino Morado) y Ajo Colorado (+45 a +70 mm); cebolla híbrida amarilla y roja (+50 a 95+ mm); zanahoria híbrida (mercado nacional, proyección a Brasil).
- **Certificación:** GLOBALG.A.P. con 100% semilla genética propia y trazabilidad de punta a punta.
- **Contacto Comex:** sales@biocuyo.company | +54 2622 50 6118 / +54 2622 67 9626 (ES / EN / PT) | [Cotizador Online](${SITE_URL}/contact/#cotizador)
`;
}

function build404Markdown(pathname) {
  return `# 404 — Page Not Found / Página No Encontrada

The requested resource \`${pathname}\` does not exist on **Bio Cuyo Exportaciones S.A.S.** (${SITE_URL}).

## Available Machine-Readable & Public Resources

- **AI Summary (llms.txt):** ${SITE_URL}/llms.txt
- **Full AI Export Dossier:** ${SITE_URL}/llms-full.txt
- **XML Sitemap:** ${SITE_URL}/sitemap.xml
- **Homepage:** [Español](${SITE_URL}/) · [English](${SITE_URL}/en/) · [Português](${SITE_URL}/pt/)
- **Products Catalog:** [ES](${SITE_URL}/productos/) · [EN](${SITE_URL}/en/productos/) · [PT](${SITE_URL}/pt/productos/)
- **About & Origin:** [ES](${SITE_URL}/about/) · [EN](${SITE_URL}/en/about/) · [PT](${SITE_URL}/pt/about/)
- **Logistics, Calendar & FAQ:** [ES](${SITE_URL}/logistica/) · [EN](${SITE_URL}/en/logistica/) · [PT](${SITE_URL}/pt/logistica/)
- **Contact & Estimator:** [ES](${SITE_URL}/contact/) · [EN](${SITE_URL}/en/contact/) · [PT](${SITE_URL}/pt/contact/)
- **Privacy Policy:** ${SITE_URL}/privacy/

If you are trying to reach our International Trade (Comex) team, email **sales@biocuyo.company** or contact **+54 2622 50 6118**.
`;
}

function buildProductosMarkdown(lang = 'es') {
  if (lang === 'en') {
    return `# Export Catalog — Bio Cuyo Exportaciones S.A.S.

> Complete export product portfolio from the Uco Valley, Mendoza, Argentina: fresh vegetables (garlic, hybrid onion, hybrid carrot), Uco Valley walnuts (Chandler & Hartley), and Delator de Sueños high-altitude signature wines.

- **Canonical URL (EN):** ${SITE_URL}/en/productos/
- **Español:** ${SITE_URL}/productos/ · **Português:** ${SITE_URL}/pt/productos/

## 01. Fresh Vegetables
- **Fresh Garlic (Flagship):** Spring Violet (Chinese Purple) & Red Garlic, +45 mm to +70 mm, 10 kg and 13.6 kg (30 lb) branded corrugated cartons. Markets: Mexico, USA, Brazil, Canada, Spain, Australia.
- **Hybrid Onion:** Yellow & red hybrids, +50 mm to 95+ mm, 20 kg mesh bags. Markets: Brazil, Chile, Europe.
- **Hybrid Carrot:** Selected hybrid genetics for Argentine domestic market and local industry, with regional export projection to Brazil.

## 02. Uco Valley Walnuts (New Line)
- **Varieties:** Chandler & Hartley (Uco Valley, Mendoza), Extra Light to Light Amber kernels.
- **Formats:** In-shell walnuts, shelled halves (butterfly), and shelled quarters & pieces.

## 03. Delator de Sueños Wines (New Line)
- **Origin:** High-altitude vineyards in San Carlos, Uco Valley (1,085–1,100 m a.s.l.). Winemaker: Luis Soria. Limited runs (1,200–2,400 bottles).
- **Labels:** Malbec 2025 (13.5%), Bonarda 2022 (13.6%), Bequignol 2025 (12.3%), Bequignol Rosé 2025 (10.8%), White Semillón 2025 (12.5%), Orange Pedro Ximénez 2025 (12.1%).
- **Wine enquiries:** fabricio@biocuyo.company · **Export Desk:** sales@biocuyo.company · [Request a Quote](${SITE_URL}/en/contact/#cotizador)
`;
  }
  if (lang === 'pt') {
    return `# Catálogo Exportável — Bio Cuyo Exportaciones S.A.S.

> Portfólio completo do Vale de Uco, Mendoza, Argentina: hortaliças frescas (alho, cebola híbrida, cenoura híbrida), nozes Chandler e Hartley e vinhos autorais Delator de Sueños.

- **URL Canônica (PT):** ${SITE_URL}/pt/productos/
- **Español:** ${SITE_URL}/productos/ · **English:** ${SITE_URL}/en/productos/

## 01. Hortaliças Frescas
- **Alho Fresco:** Spring Violeta (Chinês Roxo) e Colorado, +45 a +70 mm, caixas de 10 kg e 13,6 kg (30 lb).
- **Cebola Híbrida:** Amarelas e roxas, +50 a 95+ mm, sacos de rede de 20 kg.
- **Cenoura Híbrida:** Genética híbrida selecionada (mercado interno / projeção Brasil).

## 02. Nozes do Vale de Uco (Nova Linha)
- **Variedades:** Chandler e Hartley (Vale de Uco, Mendoza), polpa Extra Light a Light Amber.
- **Apresentações:** Com casca, descascada em borboleta (halves), quartos e pedaços (pieces).

## 03. Vinhos Delator de Sueños (Nova Linha)
- **Origem:** San Carlos, Vale de Uco (1.085–1.100 m). Enólogo: Luis Soria. Produção limitada (1.200–2.400 garrafas).
- **Rótulos:** Malbec 2025 (13,5%), Bonarda 2022 (13,6%), Bequignol 2025 (12,3%), Rosado de Bequignol 2025 (10,8%), Branco Semillón 2025 (12,5%), Naranjo Pedro Ximénez 2025 (12,1%).
- **Consultas:** fabricio@biocuyo.company / sales@biocuyo.company · [Cotador](${SITE_URL}/pt/contact/#cotizador)
`;
  }
  return `# Catálogo Exportable — Bio Cuyo Exportaciones S.A.S.

> Oferta exportable completa desde el Valle de Uco, Mendoza, Argentina: hortalizas frescas (ajo, cebolla híbrida y zanahoria), nueces Chandler y Hartley y vinos de autor Delator de Sueños.

- **URL Canónica (ES):** ${SITE_URL}/productos/
- **English:** ${SITE_URL}/en/productos/ · **Português:** ${SITE_URL}/pt/productos/

## 01. Hortalizas Frescas
- **Ajo Fresco (Insignia):** Ajo Spring Violeta (Chino Morado) y Ajo Colorado, +45 mm a +70 mm, cajas de 10 kg y 13,6 kg (30 lb).
- **Cebolla Híbrida:** Amarillas y rojas, +50 a 95+ mm, bolsas rejilla de 20 kg.
- **Zanahoria Híbrida:** Genética híbrida seleccionada (mercado nacional / proyección Brasil).

## 02. Nueces del Valle de Uco (Nueva Línea)
- **Variedades:** Chandler y Hartley (Valle de Uco, Mendoza), color de pulpa Extra Light a Light Amber.
- **Presentaciones:** Nuez con cáscara, nuez pelada en mariposa (halves), y nuez pelada en cuartos y trozos (pieces).

## 03. Vinos Delator de Sueños (Nueva Línea)
- **Origen:** San Carlos, Valle de Uco (1.085–1.100 msnm). Enólogo: Luis Soria. Producción limitada (1.200–2.400 botellas por vino).
- **Etiquetas:** Malbec 2025 (13,5%), Bonarda 2022 (13,6%), Bequignol 2025 (12,3%), Rosado de Bequignol 2025 (10,8%), Blanco Semillón 2025 (12,5%), Naranjo Pedro Ximénez 2025 (12,1%).
- **Consultas:** fabricio@biocuyo.company / sales@biocuyo.company · [Cotizador](${SITE_URL}/contact/#cotizador)
`;
}

const MARKDOWN_ROUTES = {
  '/': buildHomeEsMarkdown,
  '/en': buildHomeEnMarkdown,
  '/pt': buildHomePtMarkdown,
  '/productos': () => buildProductosMarkdown('es'),
  '/en/productos': () => buildProductosMarkdown('en'),
  '/pt/productos': () => buildProductosMarkdown('pt'),
  '/about': buildAboutMarkdown,
  '/en/about': buildAboutMarkdown,
  '/pt/about': buildAboutMarkdown,
  '/logistica': () => buildLogisticaMarkdown('es'),
  '/en/logistica': () => buildLogisticaMarkdown('en'),
  '/pt/logistica': () => buildLogisticaMarkdown('pt'),
  '/contact': buildContactMarkdown,
  '/en/contact': buildContactMarkdown,
  '/pt/contact': buildContactMarkdown,
  '/privacy': buildPrivacyMarkdown
};

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Never interfere with API endpoints
  if (pathname.startsWith('/api/')) {
    return context.next();
  }

  const isReadMethod = request.method === 'GET' || request.method === 'HEAD';
  const isHead = request.method === 'HEAD';
  const normalized = normalizePath(pathname);
  const preferMarkdown = isReadMethod && wantsMarkdown(request);

  // 1. Direct Markdown content negotiation for known HTML pages
  if (preferMarkdown && Object.prototype.hasOwnProperty.call(MARKDOWN_ROUTES, normalized)) {
    return buildMarkdownResponse(MARKDOWN_ROUTES[normalized](), 200, isHead);
  }

  // 2. Serve static asset / HTML page from Cloudflare Pages
  const response = await context.next();

  // 3. Agent-friendly real HTTP 404
  if (response.status === 404) {
    if (preferMarkdown) {
      return buildMarkdownResponse(build404Markdown(pathname), 404, isHead);
    }
    const headers = new Headers(response.headers);
    appendVaryAccept(headers);
    headers.set('Link', LINK_HEADER);
    return new Response(isHead ? null : response.body, {
      status: 404,
      statusText: 'Not Found',
      headers
    });
  }

  // 4. Add Vary: Accept and discovery Link headers on HTML responses
  const contentType = (response.headers.get('Content-Type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    const headers = new Headers(response.headers);
    appendVaryAccept(headers);
    headers.set('Link', LINK_HEADER);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }

  return response;
}
