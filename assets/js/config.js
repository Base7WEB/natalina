/* ============================================================================
 *  VÉSPER — Campanha de Fim de Ano · CONFIGURAÇÃO CENTRAL
 * ----------------------------------------------------------------------------
 *  Tudo que muda de campanha para campanha está NESTE arquivo.
 *
 *  ⚠️  PLACEHOLDERS — substituir pelo material real da cliente:
 *      • CHECKOUT.url ............ link do checkout externo
 *      • PRICING ................. valores "de / por" e parcelamento
 *      • BRAND.name / logo ....... nome e logotipo reais
 *      • TRUST (prazo, WhatsApp, CNPJ, política)
 *      • TESTIMONIALS ............ depoimentos ilustrativos — trocar por reais
 *
 *  As IMAGENS reais já estão em assets/img/ e ligadas abaixo.
 *  Atributos do produto (210 cm, pé de ferro, montagem prática, cheia e
 *  realista, kit com ornamentos/guirlanda/luzes) vêm das artes enviadas.
 * ========================================================================== */

const CHECKOUT = {
  url: "https://checkoutseguro.info/checkout/cmtpvcd0t0wku01prt7pfh6cj?offer=Q1ZUIGA",
  newTab: false,
};

const BRAND = {
  name: "CHARM DECOR",                 // nome da marca (usado no alt do logo e no rodapé legal)
  tagline: "Árvores & Ornamentos",    // « placeholder
  year: 2026,

  /* -------------------------------------------------------------------------
   *  LOGO DA CLIENTE
   *  1) Coloque o arquivo do logo dentro da pasta:  assets/img/
   *  2) Escreva AQUI só o nome do arquivo. Exemplos que funcionam:
   *
   *        logo: "logo.png"
   *        logo: "charm-decor.svg"
   *        logo: "img/logo.webp"
   *        logo: "/img/logo.png"
   *
   *  Deixe  logo: ""  (vazio) para mostrar o nome da marca em texto.
   *  Dica: use PNG ou SVG com fundo transparente. O logo aparece no
   *        cabeçalho (claro) e no rodapé (escuro) — se ele for escuro
   *        demais para o rodapé, ajuste `logoInvertNoRodape` para true.
   * ---------------------------------------------------------------------- */
  logo: "logo.png",

  /* -------------------------------------------------------------------------
   *  TAMANHO DO LOGO (em pixels)
   *  Regras simples:
   *   • Preencheu SÓ a altura  -> a largura se ajusta sozinha (não distorce).
   *   • Preencheu SÓ a largura -> a altura se ajusta sozinha (não distorce).
   *   • Preencheu as DUAS      -> o logo cabe dentro desse retângulo.
   *   • Use 0 para "deixar automático".
   * ---------------------------------------------------------------------- */
  logoAlturaHeader:  57,       // altura do logo no cabeçalho
  logoLarguraHeader: 390,        // largura do logo no cabeçalho

  logoAlturaFooter:  63,       // altura do logo no rodapé
  logoLarguraFooter: 20,        // largura do logo no rodapé

  logoInvertNoRodape: false,   // true = deixa o logo branco no rodapé escuro
};

const OFFER = {
  label: "Edição de fim de ano",
  /* Prazo REAL da oferta em ISO (ex.: "2026-12-20T23:59:59-03:00").
     null = não exibe contagem (não inventamos urgência). */
  deadline: null,
};

/* Preço — placeholder até a cliente definir ------------------------------ */
const PRICING = {
  from: "R$ 299,90",
  to: "R$ 49,90",
  installments: "em até 12x no cartão",   // « placeholder condição
  pixNote: "ou à vista no Pix",            // « placeholder condição
};

/* Produto protagonista (dados das artes enviadas) ----------------------- */
const PRODUCT = {
  name: "Árvore de Natal 210 cm",
  size: "210 cm",
  short: "Cheia e realista, com pé de ferro",
};

const COPY = {
  nav: { offer: "A oferta", cta: "Quero a minha" },

  hero: {
    kicker: "Promoção de fim de ano",
    // headline em blocos (o CSS trata cada linha)
    lineTop: "Árvore de Natal",
    size: "210",
    sizeUnit: "cm",
    tagline: "Cheia e realista",
    lead:
      "O verde clássico que enche a sala, monta em minutos e volta pra caixa " +
      "todo ano. Pé de ferro que segura firme — sem árvore torta na ceia.",
    cta: "Quero a minha",
    scroll: "role para ver",
    badges: [
      { icon: "tree", text: "Cor verde clássica" },
      { icon: "shield", text: "Pé de ferro resistente" },
      { icon: "tools", text: "Montagem prática" },
    ],
  },

  manifesto:
    "Todo dezembro a cena se repete: alguém abre a caixa, e a casa inteira " +
    "para pra ver a árvore nascer de novo. A gente faz a árvore que merece " +
    "essa cena — e que continua igual no Natal seguinte.",

  showcase: {
    title: "A protagonista da sala",
    body:
      "Galhos densos, ponta a ponta, sem falha no meio. Um verde profundo de " +
      "pinheiro de verdade. Quando acende, é ela que muda o ambiente inteiro.",
  },

  reel: {
    title: "Cada detalhe pensado para durar",
    items: [
      { k: "Galhos", v: "Densos e cheios — cobrem bem de qualquer ângulo." },
      { k: "Pé de ferro", v: "Base cruzada que segura firme no piso." },
      { k: "Montagem", v: "Três seções que encaixam. Abre e arma." },
      { k: "Guarda", v: "Recolhe e volta pra caixa original." },
    ],
  },

  details: {
    title: "Por que ela dura tantos natais",
    items: [
      { k: "Cheia e realista", v: "Folhagem farta do topo à base, sem buracos." },
      { k: "Verde clássico", v: "Tom fechado de pinheiro, combina com qualquer decoração." },
      { k: "Pé de ferro", v: "Estrutura metálica cruzada — nada de plástico frágil." },
      { k: "Montagem prática", v: "Seções numeradas. Poucos minutos e está de pé." },
    ],
  },

  kit: {
    title: "Tem versão que já vem decorada",
    body:
      "Bolas douradas e vermelhas, guirlanda, laços, pinhas, ponteira em " +
      "estrela e cordão de luzes — tudo junto, pronto pra montar a árvore " +
      "completa numa tarde.",
    note: "Itens conforme a arte da cliente — confirmar composição do kit.",
  },

  offer: {
    label: "A oferta de fim de ano",
    product: PRODUCT.name,
    cta: "Quero garantir a minha",
    fine: "🔒 Pagamento seguro e processado em ambiente protegido.",
  },

  social: {
    title: "Quem já montou",
    note: "Depoimentos Reais Extraído das nossas Redes Sociais",
  },

  trust: {
    title: "Sem letra miúda",
    items: [
      { k: "Compra segura", v: "Checkout externo com pagamento protegido." },
      { k: "Entrega Brasil", v: "Enviamos para todo o país — prazo no checkout." },  // « placeholder prazo
      { k: "Garantia 12 meses", v: "Contra defeito de fabricação." },
      { k: "Troca em 7 dias", v: "Direito de arrependimento previsto em lei." },
      { k: "Atendimento", v: "WhatsApp (11) 99568-7427." },                          // « placeholder
    ],
  },

  faq: {
    title: "Perguntas antes de comprar",
    items: [
      {
        q: "Qual altura devo escolher?",
        a: "A de 210 cm ocupa bem uma sala com pé-direito padrão (2,50 m a " +
           "2,80 m) sem encostar no teto. Há também a versão de 240 cm / 800 " +
           "galhos para ambientes mais amplos.",
      },
      {
        q: "A árvore vem com enfeites?",
        a: "A árvore padrão vem sem enfeites. Existe a versão kit, que já " +
           "inclui bolas, guirlanda, laços, pinhas, ponteira e cordão de luzes.",
      },
      {
        q: "Como é a montagem?",
        a: "A árvore vem em seções que encaixam no pé de ferro. Sem ferramenta: " +
           "monta e desmonta em poucos minutos.",
      },
      {
        q: "Como funciona a entrega?",
        a: "Enviamos para todo o Brasil. O prazo e o frete aparecem no " +
           "checkout, depois que você informa o CEP.",
      },
      {
        q: "E se eu não gostar?",
        a: "Você tem 7 dias corridos após o recebimento para devolver e " +
           "receber o valor de volta, conforme o Código de Defesa do Consumidor.",
      },
      {
        q: "O pagamento é feito nesta página?",
        a: "Não. Ao clicar em qualquer botão de compra você vai para o nosso " +
           "checkout seguro, fora desta página, onde escolhe a forma de " +
           "pagamento e informa o endereço.",
      },
    ],
  },

  finalCta: {
    lineTop: "Dezembro",
    lineBottom: "chega rápido",
    body: "Escolha a sua árvore agora e receba a tempo de montar com calma.",
    cta: "Quero a minha árvore",
  },

  footer: {
    lines: [
      "Charm Decor | CNPJ: 33.901.688/0001-30 | Avenida Prefeito José Juvenal Mafra, N° 7514, Sala 02, Bairro Gravatá, Navegantes/SC | CEP 88372-506",   // « placeholder
      "",           // « placeholder
    ],
    links: [
      { label: "Trocas e devoluções", href: "#" },      // « placeholder
      { label: "Política de privacidade", href: "#" },   // « placeholder
      { label: "Termos de uso", href: "#" },             // « placeholder
    ],
  },
};

/* Depoimentos — ILUSTRATIVOS, trocar por reais -------------------------- */
const TESTIMONIALS = [
  {
    quote: "Montei sozinha em vinte minutos e não caiu uma agulha. Parece que custou o triplo.",
    name: "Marina R.",
    place: "Curitiba",
  },
  {
    quote: "Terceiro Natal com a mesma árvore. O pé de ferro segura firme, nem com gato em casa entortou.",
    name: "Rafael e Aline",
    place: "São Paulo",
  },
  {
    quote: "Comprei a versão com kit. Chegou tudo junto e a sala ficou pronta numa tarde.",
    name: "Juliana M.",
    place: "Belo Horizonte",
  },
];

/* Imagens -------------------------------------------------------------------
   Fotos reais da cliente já ligadas. Para trocar: coloque o arquivo em
   assets/img/ e ajuste o caminho aqui. null = entra um SVG de referência. */
const IMAGES = {
  "hero-photo":      "assets/img/tree-cozy.webp",          // sala decorada, luz quente (hero)
  "manifesto-bg":    "assets/img/sala-elegante.webp",      // ambiente ao fundo do manifesto
  "showcase-bg":     "assets/img/tree-product.webp",       // fundo fixo da seção "protagonista"
  "showcase-room":   "assets/img/ambiente-decorada.webp",  // ambiente emoldurado
  "showcase-tree":   "assets/img/arvore-vertical.webp",    // retrato com parallax (se move)
  "reel-photo-a":    "assets/img/tree-festive.webp",       // foto grande que desliza
  "reel-photo-b":    "assets/img/ambiente-decorada.webp",  // foto grande que desliza
  "kit-photo":       "assets/img/tree-cozy.webp",          // imagem grande da seção do kit
  "offer-scene":     "assets/img/cena-aconchego.webp",     // cena atrás do painel da oferta
  "final-scene":     "assets/img/ambiente-decorada.webp",  // cena do encerramento (nítida, full-bleed)
};

/* ------------------------------------------------------------------------- */
window.LP = { CHECKOUT, BRAND, OFFER, PRICING, PRODUCT, COPY, TESTIMONIALS, IMAGES };
