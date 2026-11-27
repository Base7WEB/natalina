# VÉSPER — Landing page · Árvore de Natal (campanha de fim de ano)

Experiência de campanha premium inspirada na identidade da arte `base.webp`
(creme quente + dourado em filigrana + bordô + verde pinheiro, tipografia
condensada pesada + serifada elegante). Objetivo: **venda direta → checkout
EXTERNO** (sem carrinho, sem pagamento na página).

```
natal/
├── index.html
├── assets/
│   ├── css/style.css
│   ├── js/config.js   ← ÚNICO arquivo que você edita
│   ├── js/svg.js       ← arte vetorial (ornamentos, guirlanda, laço, laurel…)
│   └── js/main.js       ← motor de animação / hidratação
│   └── img/            ← fotos reais da cliente (já ligadas)
└── README.md
```

Sem build. Suba a pasta `natal/` inteira para qualquer hospedagem estática.

---

## 1. Link do checkout (obrigatório antes de publicar)

`assets/js/config.js`:

```js
const CHECKOUT = {
  url: "INSERIR_LINK_DO_CHECKOUT_AQUI",   // ← cole o link real
  newTab: false,                           // true = abre em nova aba
};
```

Todos os botões de compra usam essa constante. Enquanto for placeholder, o
clique é bloqueado e mostra um aviso.

## 2. Logo da cliente

1. Coloque o arquivo do logo em **`assets/img/`** (PNG ou SVG com fundo transparente).
2. Em `config.js` → `BRAND.logo`, escreva **só o nome do arquivo**:

```js
const BRAND = {
  name: "Charm Decor",
  logo: "logo.png",            // ← o arquivo está em assets/img/logo.png

  logoAlturaHeader:  52,        // altura (px) no cabeçalho
  logoLarguraHeader: 0,         // largura (px) no cabeçalho
  logoAlturaFooter:  58,        // altura (px) no rodapé
  logoLarguraFooter: 0,         // largura (px) no rodapé

  logoInvertNoRodape: false,    // true = deixa o logo branco no rodapé escuro
};
```

- Preencheu **só a altura** → a largura se ajusta sozinha (não distorce).
- Preencheu **só a largura** → a altura se ajusta sozinha.
- Preencheu **as duas** → o logo cabe dentro desse retângulo, sem distorcer.
- Use `0` para "automático".

Aceita `"img/logo.png"` ou `"/img/logo.png"`. `logo: ""` usa o nome em texto.
Se o arquivo faltar ou o nome estiver errado, volta pro texto sozinho.

## 3. Preço

`config.js` → `PRICING` (`from`, `to`, `installments`, `pixNote`). Tudo placeholder.

## 3. Textos, produto, depoimentos, FAQ

`config.js` → `COPY`, `PRODUCT`, `TESTIMONIALS`.
Os depoimentos são **ilustrativos** — trocar pelos reais.
Onde há `[INSERIR …]` (WhatsApp, CNPJ, prazo de entrega, políticas) é placeholder.
Os atributos do produto (210 cm, verde clássico, pé de ferro, montagem prática,
versão kit com ornamentos/guirlanda/luzes) vieram das artes enviadas.

## 4. Imagens

Já ligadas em `config.js` → `IMAGES`:

| chave | arquivo | uso |
|---|---|---|
| `hero-photo` | `tree-cozy.webp` | foto principal do hero (moldura) |
| `manifesto-bg` | `sala-elegante.webp` | ambiente ao fundo do manifesto (bem sutil) |
| `showcase-bg` | `tree-product.webp` | **fundo fixo** da seção "protagonista da sala" (árvore sem enfeites) |
| `showcase-room` | `ambiente-decorada.webp` | ambiente emoldurado |
| `showcase-tree` | `arvore-vertical.webp` | retrato emoldurado — **com parallax** (a que se move) |
| `reel-photo-a` | `tree-festive.webp` | foto grande que desliza no trecho horizontal |
| `reel-photo-b` | `ambiente-decorada.webp` | foto grande que desliza no trecho horizontal |
| `kit-photo` | `tree-cozy.webp` | imagem grande da seção "tem versão que já vem decorada" |
| `offer-scene` | `cena-aconchego.webp` | cena atrás do painel da oferta (borrada/mascarada) |
| `final-scene` | `ambiente-decorada.webp` | cena do encerramento (nítida, full-bleed) |

`cena-aconchego.webp` e `sala-elegante.webp` têm baixa resolução (351px) — só são
usadas borradas/mascaradas onde isso não aparece. `tree-*.webp` são 736px. Se a
cliente enviar versões maiores, é só substituir o arquivo mantendo o nome.

Para trocar uma foto: coloque o arquivo em `assets/img/` e ajuste o caminho.
`null` numa chave = entra a arte SVG de referência no lugar.

## 5. Prazo da oferta (opcional)

`config.js` → `OFFER.deadline` (ISO com fuso, ex. `"2026-12-20T23:59:59-03:00"`).
`null` = não exibe contagem (não inventamos urgência).

---

## Seções (ordem)

Header · Hero · Manifesto · Showcase · Marquee · Reel (parallax horizontal) ·
Diferenciais · Kit · **Oferta (clímax)** · Depoimentos · Confiança · FAQ ·
CTA final · Footer · CTA fixo no mobile.

## Animações / "movimento reduzido"

A página respeita a config **"Reduzir movimento"** do sistema (Windows:
_Configurações → Acessibilidade → Efeitos visuais → Animações_). Com ela
**desligada**, o visitante vê a versão estática (sem parallax, partículas ou
entrada cinematográfica) — tudo continua legível.

Forçar a versão completa:
- Botão **"✦ animações"** no cabeçalho (fica salvo no navegador).
- URL com `?fx=1`.

## Preview local

```
cd natal
python -m http.server 8777
# http://localhost:8777/index.html?fx=1
```

## Publicar na Vercel

O projeto é 100% estático (sem build). Já tem `vercel.json` e `.vercelignore`
prontos. Com a Vercel CLI instalada:

```
cd natal
vercel login          # só na 1ª vez (abre o navegador)
vercel                # publica uma versão de teste (preview)
vercel --prod         # publica em produção
```

Na 1ª vez o `vercel` pergunta: **Set up and deploy? → y** · escolha a conta ·
**Link to existing project? → n** · nome do projeto (ex.: `charm-decor`) ·
**directory? → ./** · **Override settings? → n**.

No fim ele mostra a URL (ex.: `charm-decor.vercel.app`).
Depois disso, cada `vercel --prod` republica com as mudanças do `config.js`.

Domínio próprio: painel da Vercel → Project → Settings → Domains.

---

## Painel de métricas (`/admin`)

Dashboard 1st-party (tempo real + histórico) hospedado no mesmo domínio:
`https://<seu-site>/admin`. Mede visitas, visitantes online, funil (viu a oferta →
rolou até o fim → clicou no checkout), conversão, origem do tráfego (Instagram,
Google, WhatsApp…), UTMs, país/estado/cidade (por IP, sem pop-up), aparelho/
navegador/sistema, seções vistas, profundidade de rolagem, qual botão converte
mais, FAQ mais aberta, e um feed de eventos ao vivo.

**Arquivos:** `api/track.js` (recebe eventos), `api/stats.js` (agrega, protegido),
`api/_lib.js` (helpers + schema SQL), `assets/js/track.js` (rastreamento na LP),
`admin.html` + `assets/js/admin.js` + `assets/css/admin.css` (o painel).
`package.json` traz a única dependência (`@libsql/client`). Backend = **Turso**
(SQLite na nuvem); as tabelas se criam sozinhas na 1ª requisição.

### Ligar (uma vez)

1. **Banco (Turso, grátis):** criar conta em [turso.tech](https://turso.tech) →
   **Create Database** (escolha a região mais perto de São Paulo). Depois:
   - copie a **Database URL** (`libsql://...`)
   - **Create Token** e copie o token
2. **Variáveis na Vercel** → projeto → **Settings → Environment Variables**
   (marcar Production + Preview):
   - `TURSO_DATABASE_URL` = a URL `libsql://...`
   - `TURSO_AUTH_TOKEN` = o token
   - `ADMIN_TOKEN` = uma senha forte à sua escolha (é a senha do `/admin`)
3. Republicar: `cd natal && vercel --prod`.

### Opcional
- `TRACK_LITE=1` (env var) → grava só o essencial (menos escritas no banco). Perde
  UTM detalhado, idioma e cidade; mantém país, funil, checkout e online.
- Para **não** contar suas próprias visitas: abra a LP com `?notrack` uma vez
  (fica salvo nesse navegador).

### Notas
- Sem as variáveis do Turso o site funciona normal, só o painel fica sem dados
  (o `track.js` falha em silêncio, não afeta a LP).
- O painel se auto-cacheia (tempo real 30s, resto 3min) e pausa o auto-refresh
  após 5min sem interação — dá pra deixar aberto o dia todo sem estourar o plano
  grátis do Turso.
- Números são aproximados na medida certa de analytics (bloqueadores de anúncio
  barram parte dos eventos). "Online agora" = sessões com evento nos últimos ~2min.
- Só guarda cidade/país aproximados e um id anônimo — sem dados pessoais. Vale
  citar isso na Política de Privacidade.
