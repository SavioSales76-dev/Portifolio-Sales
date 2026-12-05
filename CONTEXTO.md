# Portfólio Sávio Sales — contexto para implementação

Landing page de portfólio pessoal do **Sávio Sales, web designer**, inspirada no site e no design system do **GSAP (gsap.com)**, com identidade própria (shapes do shapes.gallery, paleta coral → rosa). Este arquivo resume tudo o que foi decidido no design; o Figma é a fonte da verdade visual.

> Fora do escopo por enquanto: Three.js / elementos 3D (ainda em avaliação). Tudo abaixo é HTML/CSS/SVG + GSAP.

---

## 0. Estado atual e como trabalhar (atualizado em 2026-12-03)

**No ar**: https://portifolio-sales-lake.vercel.app (projeto Vercel `portifolio-sales`, time `creative-space`; o domínio `portifolio-sales.vercel.app` NÃO é o do projeto). Repositório: github.com/SavioSales76-dev/Portifolio-Sales.

**Pronto**: header fixo (some ao descer, volta ao subir) + menu · hero · Sobre · faixa horizontal · Projetos (lista vertical em WebGL, 4 projetos) · Contato · footer revelado com física · páginas de case dos 4 projetos (`/projetos/resilience`, `rastro`, `lutra`, `pressets`) · perfis de movimento · ícones animados (lucide-animated portado).

**Fluxo de trabalho combinado com o Sávio**
- Trabalhar na branch `feat/projetos-lista-webgl` (é ela que está em produção). Commit a cada pedido, mensagens em português.
- **Mostrar no localhost antes de subir.** Deploy só quando ele pedir ("deploy"/"sobe"): `git push` da branch e `git push origin feat/projetos-lista-webgl:main` (fast-forward; o `main` gera o deploy de produção na Vercel). Cada deploy precisa de um pedido próprio.
- Localhost: `npm run dev` (porta 5173; 5174 se ocupada). Para medir desempenho real, build de produção: `npm run build` + `npx vite preview --port 4317` (a 4173 é de outro projeto do Sávio).
- Medir fps no painel do navegador do app só vale com ele visível e em foco; oculto, ele roda a ~1 fps (e a 30 fps sem foco) — use a duração de tarefas longas ou cronometre as operações direto.

**Próximo passo**: textos definitivos dos cases e os endereços dos sites (botão "Visitar site"), quando o Sávio mandar. Feitos em 2026-12-03: Lutra (marca e site de LUTs; capa 16:9 + 7 telas 16:10 do protótipo — landing, checkout Pix, compra aprovada, login, Minhas LUTs —, Figma `YlOWcPl7VZO6YbChIdpWZt`), Rastro (sistema de gestão documental; 4 slides do guia + 4 telas desktop 16:10, Figma `EkNlXI9IkcTro1d91GQRta`) e Pressets (marca Sales; 6 slides do guia de marca + topo da home e da página de preset, Figma `Aa4otwxiM47PiWJgrauJIo`). Textos dos cases ainda são provisórios.

---

## 1. Fontes de referência

| O quê | Onde |
|---|---|
| Figma do protótipo | https://www.figma.com/design/slWAg8thH6Jqq7UJUBLHe0/Portif%C3%B3lio-Sales — página **protótipo** (`3:5`) = telas e notas; página **ui** (`3:324`) = componentes |
| Design system do GSAP (extraído do gsap.com) | https://claude.ai/artifact/JvZUrZjizW6ytJXXkWyGic |
| Shapes | https://www.shapes.gallery/ (by Mo) — creditar no footer |
| Referência secundária | https://miguelrecio.es/ |

### Frames no Figma (página protótipo)
| Seção | Node ID |
|---|---|
| Hero — estilo GSAP | `7:49` |
| Sobre | `19:66` |
| Transição — scroll horizontal (trilho completo) | `22:63` |
| Projetos — showcase | `26:127` |
| Contato | `28:84` |
| Footer — revelado | `29:104` |
| Menu — aberto | `15:37` |

Cada seção tem ao lado uma **nota com borda coral** descrevendo as animações — ler antes de implementar.

---

## 2. Regras de design inegociáveis

1. **Cantos concêntricos sempre.** Raio interno = `max(4px, raio externo − distância até a borda)`. Vale por canto (só cantos próximos ao canto do pai). Implementar via CSS custom properties, nunca números soltos:
   ```css
   .card { --r: 32px; --p: 12px; border-radius: var(--r); padding: var(--p); }
   .card > .media { border-radius: max(4px, calc(var(--r) - var(--p))); } /* 20px */
   ```
   Casos no projeto: card de mídia 32/12 → 20; card de contato 32, botão a 16px do canto → 16.
2. **Shapes do shapes.gallery**, nunca os do GSAP. Sempre com gradiente coral → rosa (ou lilás → rosa).
3. **Rótulo de seção entre chaves**: `{ Sobre }`, `{ Projetos }`, `{ Contato }` — chaves Geist Light 44px + texto 20px.
4. **Alternância de fundo**: hero escuro → sobre creme → transição escura → projetos creme → contato escuro → footer creme.
5. Ele se apresenta como **"web designer"** (não "designer multidisciplinar").
6. Textos sempre em HTML (SEO/acessibilidade). Respeitar `prefers-reduced-motion`.

---

## 3. Tokens (coleção "Sales DS" no Figma)

### Cores
| Token | Valor | Uso |
|---|---|---|
| `bg/base` | `#0e100f` | Fundo escuro (preto esverdeado, nunca #000) |
| `bg/raised` | `#191919` | Cards escuros |
| `text/primary` | `#fffce1` | Texto no escuro **e** fundo creme das seções claras (nunca #fff) |
| `text/secondary` | `#bbbaa6` | Texto secundário no escuro |
| `text/muted` | `#7c7c6f` | Legendas no escuro (≥14px) |
| `line/hairline` | `#42433d` | Divisórias |
| `text/on-accent` | `#0e100f` | Texto sobre creme/gradiente |
| `text/on-light-secondary` | `#42433d` | Texto secundário sobre creme |
| `accent/coral` | `#ff5a36` | Acento principal |
| `accent/pink` | `#fec5fb` | Fim do gradiente |
| `accent/lilac` | `#9d95ff` | Acento secundário (arcos S) |
| `accent/lime` | `#abff84` | Reserva |

Gradientes:
- Principal: `linear-gradient(90deg, #ff5a36, #fec5fb)` (texto em gradiente usa `#ff5a36 → #f7a3f2` para contraste)
- Secundário: `#9d95ff → #fec5fb`
- Temas de projeto: **Resilience** `#1d2bd8 → #7f95ff` (azul ultramar) · **Lutra** `#0f6e6e → #f28c38` (teal & laranja, "Golden field")

### Raios e espaços
| Token | Valor |
|---|---|
| `radius/pill` | 100px (todos os botões) |
| `radius/card` / `radius/inner` | 24 / 16 |
| `radius/photo-card` / `radius/photo` | 32 / 20 |
| `radius/contact-card` / `radius/contact-button` | 32 / 16 |
| `radius/min` | 4 |
| `space/card-padding` | 8 |
| `space/xs s m l xl` | 8 / 16 / 24 / 48 / 64 |
| `space/gutter` | 96 (padding lateral no desktop 1440) |
| `stroke/button` | 2px |

Breakpoints (herdados do GSAP): 375, 640, 768, 1024, **1240 (troca para layout desktop)**, 1920. Usar tamanhos fluidos com `clamp()`.

### Tipografia
Fonte: **Geist** (Google Fonts) — 300, 400, 600 — e **Geist Mono** 500 para legendas. (O GSAP usa PP Mori, paga; Geist é o substituto.)

| Estilo | Tamanho (desktop 1440) | Peso | Line-height | Tracking |
|---|---|---|---|---|
| Display/XL (hero) | 224px (fluido ~15.5vw) | 600 | 90% | −4% |
| Display seções (transição, contato) | 128–150px | 600 | 88–92% | −3/−4% |
| Texto longo (Sobre) | 72px | 400 | 115% | −1.5% |
| Body/M | 24–30px | 400 | 120–130% | −1% |
| Label | 18–20px | 400 | 140% | 0 |
| Button | 18px (small 13px) | 600 | 100% | −1% |
| Caption | 12px Geist Mono, UPPERCASE | 500 | 120% | +4% |

Easings (do GSAP): `ease-out cubic-bezier(.23,1,.32,1)`, `ease-in-out-quart cubic-bezier(.645,.045,.355,1)`, `ease-out-quart cubic-bezier(.175,.79,.38,.905)`.

---

## 4. Componentes (página **ui** do Figma)

- **Logo** — símbolo **arcos S** (gradiente coral→rosa) + texto "Sávio Sales" em Geist 600 com a **letra "o" normal** (o alvo no lugar do "o", que aparece no Figma, foi removido em 2026-11-27). Componente com propriedade de troca do símbolo (só "Arcos S" hoje).
- **Button** — variantes `Style=Fill|Stroke` × `Size=Default|Small`, props `Label` e `Icon` (seta →).
  - **No código**: `src/components/ui/AppButton.vue` (doc das props no topo do arquivo) + `IconButton.vue` (só ícone: setas redondas dos Projetos, seta quadrada 72px do Contato). Props: `variant` (`stroke`|`fill`|`outline-gradient`), `size` (`sm`|`md`|`lg`), `tone` (`light`|`dark`), `label`, `icon`, `iconPosition`, `iconOnly`, `shape` (`pill`|`circle`|`square`), `hover` (`fill`|`none`), `href`/`target`, `disabled`, `ariaLabel`. Ajuste fino por variáveis CSS `--btn-*` no uso (ex.: `style="--btn-px: 20px"`). Sempre usar esses componentes — nada de botão solto.
  - Fill: gradiente coral→rosa, texto escuro, padding 16×24.
  - Stroke: anel de 2px na cor do texto; hover = disco da cor do stroke preenche a partir do canto (como o GSAP), texto inverte.
  - Variação "borda em gradiente": fundo escuro + border-box com gradiente (CTA da hero).
- **Nav link** — `State=Default|Hover`, props `Label`, `Número`. Texto 88px; hover = texto coral + shape entrando da esquerda.
- **Showcase card** — mídia 16:9, raio 20, prop `Marca`.
- **Project shape/Resilience** (quadrado concêntrico azul) e **Project shape/Lutra** (meias-luas teal→laranja).
- (`Projeto — sem uso` é de uma versão descartada; ignorar.)

### Shapes (SVG, viewBox 0 0 256 256)
Usar com `<linearGradient x1=0 y1=0 x2=1 y2=1>` coral→rosa. O alvo usa `fill-rule="evenodd"`.

```js
export const SHAPES = {
  arcsS:     "M128 192c-35.346 0-64 28.654-64 64H0c0-70.692 57.308-128 128-128Zm128-64c0 70.692-57.308 128-128 128v-64c35.346 0 64-28.654 64-64ZM128 64c-35.346 0-64 28.654-64 64H0C0 57.308 57.308 0 128 0ZM256 0c0 70.692-57.308 128-128 128V64c35.346 0 64-28.654 64-64Z",
  target:    "M128 0c70.692 0 128 57.308 128 128s-57.308 128-128 128S0 198.692 0 128 57.308 0 128 0m0 32c-53.02 0-96 42.98-96 96 0 53.019 42.98 96 96 96 53.019 0 96-42.981 96-96 0-53.02-42.981-96-96-96m0 24c39.765 0 72 32.236 72 72s-32.235 72-72 72-72-32.235-72-72 32.236-72 72-72m0 32c-22.091 0-40 17.909-40 40s17.909 40 40 40 40-17.909 40-40-17.909-40-40-40m0 24c8.837 0 16 7.163 16 16s-7.163 16-16 16-16-7.163-16-16 7.163-16 16-16",
  flower:    "M78 0c27.614 0 50 22.386 50 50 0-27.614 22.386-50 50-50h78v78c0 27.614-22.386 50-50 50 27.614 0 50 22.386 50 50v78h-78c-27.614 0-50-22.386-50-50 0 27.614-22.386 50-50 50H0v-78c0-27.614 22.386-50 50-50-27.614 0-50-22.386-50-50V0Z",
  halfmoons: "M0 0c70.692 0 128 57.308 128 128S70.692 256 0 256Zm256 256c-70.692 0-128-57.308-128-128S185.308 0 256 0Z",
  quadrants: "M100 136c11.046 0 20 8.954 20 20v100h-20C44.772 256 0 211.228 0 156v-20Zm156 120H136V156c0-11.046 8.954-20 20-20h100ZM120 100c0 11.046-8.954 20-20 20H0v-20C0 44.772 44.772 0 100 0h20ZM156 0c55.228 0 100 44.772 100 100v20H156c-11.046 0-20-8.954-20-20V0Z",
  csquare:   "M256 156c0 55.228-44.772 100-100 100H0V100C0 44.772 44.772 0 100 0h156ZM106 16c-49.706 0-90 40.294-90 90v44c0 49.706 40.294 90 90 90h44c49.706 0 90-40.294 90-90v-44c0-49.706-40.294-90-90-90Z",
};
```
Significados: **arcos S** = símbolo do logo (S de Sávio Sales); **alvo** = o "o" (ecoa a regra de cantos concêntricos); **flor** = acento/pingo; **quadrado concêntrico** = Resilience; **meias-luas** = Lutra.

---

## 5. Seções (ordem da página)

### 5.1 Header + menu
- Header: logo à esquerda, botão stroke small **"Menu"** à direita. (A faixa "✦ Disponível para novos projetos em 2027 — vamos conversar!" que aparece no Figma acima do header foi **removida** — não implementar.)
- **Menu aberto**: painel creme desce do topo sobre a página escurecida (overlay 70%), cantos de baixo 32px. Topo: logo em versão escura + botão "Fechar". Links grandes (88px) numerados 01–04: **Home, Sobre, Projetos, Contato**. Coluna direita: Fale comigo (E-mail ↗), Redes (Instagram ↗), Agenda (Disponível em 2027). Rodapé: "Web designer" · "© 2026 Sávio Sales".
- **Nota pendente**: cada link deve ter **um shape diferente no hover** (sugestão: Home → flor, Sobre → arcos S, Projetos → alvo, Contato → a definir).

### 5.2 Hero (fundo escuro)
> **Mudou em relação ao Figma** (decisão de 2026-11-27): a hero agora é **centralizada** e o título é **texto puro, sem shapes**. O frame `7:49` ("Design / se m◎ve.") ficou desatualizado.
- Tudo centralizado e cabendo na primeira viewport (tamanhos verticais com `svh`).
- Headline em duas linhas: **"Marcas e sites / que se movem."** — Geist 600, 128px no 1440 (fluido, limitado pela altura da tela).
- Abaixo: tagline entre chaves grandes `{ Sávio Sales — web designer. Identidade visual, interfaces e motion, do conceito ao código. }` e o CTA **"Ver projetos ↓"** (borda em gradiente), centralizados.
- Animação de entrada: letras do título e da tagline sobem de dentro da linha (SplitText, estilo gsap.com), chaves abrem do centro para fora, CTA sobe.
- **Rastro de shapes no movimento do mouse** (`ShapeTrail`, global): conforme o cursor anda pela tela (a cada ~90px percorridos), deixa shapes do shapes.gallery pelo caminho — brotam com scale + giro, escorregam um pouco na direção do movimento e somem. No mobile, o arrasto do dedo faz o mesmo. Não depende de clique nem de scroll. Camada: **acima do fundo e abaixo de textos, botões e logo** (rastro `z-index: 1`, `main` z-10, header z-40, menu z-50). Desligado com `prefers-reduced-motion` e com o menu aberto.

### 5.3 Sobre (fundo creme) — só texto
- `{ Sobre }` + parágrafo longo 72px:
  > Sou Sávio Sales, web designer. Desenho marcas e sites **que se movem** — da primeira ideia ao último pixel animado. Gosto de detalhe: tipografia que respira, ritmo no scroll e **cantos que conversam entre si**. Cada projeto começa com uma pergunta simples: como isso deveria se sentir? O resto é design, código e **muito movimento**.
  (trechos em negrito = Geist 600 com gradiente)
- Fim: arcos S pequenos + linha divisória.
- **Animação**: seção pinada (ScrollTrigger pin + scrub). SplitText em letras: cada letra vai de 16% → 100% de opacidade e sobe 8px em sequência. Chaves abrem do centro para fora; palavras em gradiente com o gradiente deslizando; arcos S entram com rotate + elastic; divisória desenha (scaleX 0→1) e libera o pin.
- **Importante (viewport)**: o texto nunca aparece inteiro. O container tem `height: calc(100svh - var(--header-h)); overflow: hidden;` e o texto sobe por dentro (translateY scrubado) sincronizado com a revelação. Linhas acima saem cortadas; abaixo entram apagadas.

### 5.4 Transição — scroll horizontal (fundo escuro)
Igual à `home-animate` do GSAP: seção pinada, o wrapper anda em X de 0 até `-(largura total − 100vw)` com `scrub: 1`.
- **Abertura (100vw)**: etiquetas tortas "Ideia" (coral) e "→ Projeto" (rosa), com sombra dura deslocada (18px, preto 35%, sem blur) — como as etiquetas do GSAP; meias-luas lilás grandes, flor, alvo pequeno; frase "Antes dos projetos, um pouco de como cada um deles nasce."
- **Trilho de texto** — uma frase só, 128px semibold, numa linha:
  > Toda **[ideia]** vira **forma,** toda forma ganha **movimento** — e é assim que nascem os **projetos** que eu vou te mostrar agora **[→]**
  - "ideia": etiqueta coral girada −6° + flor no canto
  - "forma,": quadrantes, quadrado concêntrico e meias-luas em volta (MorphSVG entre eles)
  - "movimento": gradiente + rastro de arcos S (MotionPath)
  - "projetos": gradiente + alvo pulsando
  - "→": etiqueta rosa; ao chegar, libera o pin
- Cada palavra decorada anima com `containerAnimation` (tween do trilho). UI fixa: "Role →" + barra de progresso (scaleX).
- **Texto do trilho revelado letra a letra, como no Sobre** (decisão de 2026-11-27): cada palavra vai de 16% → 100% de opacidade e sobe 8px, presa ao scroll (scrub) enquanto cruza a tela. Palavras em gradiente mantêm o gradiente contínuo por letra.
- Implementado em `src/components/sections/ProcessSection.vue` (`#processo`).
- **Mobile (< 1240px)**: sem trilho horizontal; vira blocos verticais (como o GSAP).

### 5.5 Projetos (fundo creme) — estilo Showcase do GSAP
> **Substituído em 2026-11-27/28** pela lista vertical em WebGL (referência segerman.dev), em `src/components/sections/ProjectsList.vue` + `src/lib/projectsGL.js` (OGL). O carrossel abaixo (`ProjectsSection.vue`) continua no projeto só para comparação.
> - Desktop: 3 colunas — à esquerda `{ Projetos }` + contador + selo da marca (roleta) + título + ferramentas + "Ver case", tudo fixo (sticky); no meio a lista de imagens desenhada em WebGL (curva, esticada e "pano" pela velocidade do scroll, entrada revelando de baixo); à direita o índice (nomes em 16px, alinhados à direita; só o do card no centro cresce, com marcador coral).
> - **4 projetos**: Resilience, Rastro, Lutra e **Pressets** (loja de presets de guitarra da marca "Sales", Figma `Aa4otwxiM47PiWJgrauJIo`: logo em pincel, fundo Ink `#17181A`, Cream `#F6F4ED`, Orange `#FE6601`). Selos das marcas em `src/data/marks.js`.
> - Sem WebGL / mobile / reduced motion: as imagens do DOM aparecem normalmente.

- `{ Projetos }` + contador "01 / 02" à direita.
- Carrossel **arrastável em loop** (Draggable + Inertia, setas e teclado): item ativo no centro com `scale(.875)` e opacidade 100%; vizinhos `scale(.975)`, opacidade 70%, cortados nas bordas; origem da escala no topo. Itens 2/3 da largura do trilho (960px no 1440), 16:9, raio 20.
- Abaixo do ativo: shape-tema + título (ex.: "Resilience — identidade visual") e `{ferramentas}` em tom muted; botão stroke "Ver case →"; setas circulares ← → alinhadas à direita do ativo.
- Troca: título/ferramentas saem para cima e entram de baixo (overflow hidden), shape gira 90°, contador rola como odômetro.
- **Projetos** (3, em loop — atualizado em 2026-11-27):
  - **01 Resilience** — identidade visual de uma agência de marketing. Tags: Identidade visual, Logo, Branding. **Card: Tipo=Logo**, fundo `#3D3BF3`, logo negativo `#F4F4FA` (componente `Logo/Resilience`). Arquivo: figma.com/design/tG3Yxu3BuSQCqfdxuPcogf.
  - **02 Rastro** — (descrição e tags a definir). **Card: Tipo=Logo**, fundo `#0B0F05`, símbolo `#E0FF1D`, nome `#F6F7EE` (componente `Logo/Rastro`). Arquivo: figma.com/design/EkNlXI9IkcTro1d91GQRta.
  - **03 Lutra** — marca e site de pacotes de LUTs para o Blackmagic Camera (iPhone); Instrument Serif + Instrument Sans, paleta teal & laranja, checkout próprio e login por link mágico. Tags: Marca, Site, E-commerce. **Card: Tipo=Imagem** com a capa do projeto (campo dourado + "Lutra"). Arquivo: figma.com/design/YlOWcPl7VZO6YbChIdpWZt.
  - **No código**: `src/components/sections/ProjectsSection.vue` (`#projetos`) + dados em `src/data/projects.js` (mídia `logo` ou `image`, título, ferramentas, shape-tema, `caseUrl`). Logos em `src/assets/projects/*.svg`, capa do Lutra em WebP 960/1920.
  - **Imagens estáticas, sem vídeo** (decisão de 2026-11-27): ver frame "Projetos — showcase (imagens estáticas)" (`49:103`) e a nota ao lado; componente "Showcase card — imagem" na página ui (variantes Logo / Imagem / Site).

### 5.5b Páginas de case (/projetos/:slug)
> **Implementado em 2026-11-29**, referência segerman.dev/work. Primeiro case: **Resilience** (imagens = 8 slides da apresentação de identidade, página "id" do Figma, em `src/assets/projects/resilience/NN-nome-{960,1920}.webp`).
> - Rotas com `vue-router` (`src/router.js`): `/` = `src/pages/HomePage.vue`, `/projetos/:slug` = `src/pages/CasePage.vue` (só projetos com `case` em `src/data/projects.js`; os outros voltam para `/#projetos`). `vercel.json` reescreve tudo para o `index.html`.
> - Desktop ≥1240px com WebGL: uma tela — título grande, faixa horizontal (roda do mouse, arrasto, setas) desenhada pelo `ProjectsGL` em modo `horizontal`, contador, e no rodapé descrição · ficha (ano, função, entregáveis, site) · próximo projeto com case. Senão: página que rola com texto e grade de imagens.
> - Troca de página com cortina em gradiente (App.vue). Voltar do case restaura a posição da home; links `#seção` a partir do case levam para a home.
> - Para um novo case: exportar as imagens para `src/assets/projects/<id>/` e preencher `case` no projeto (descrição, ano, função, entregáveis, url, alts).
> - Link **"Visitar site ↗"** na ficha, logo abaixo de "Função" (nova aba), no formato dos links E-mail/Instagram do menu (texto + seta, sem borda, coral no hover). Sem `case.url` aparece apagado ("Em breve") — os sites ainda vão ser hospedados; o Sávio manda os endereços depois.
> - Faixa **infinita**: cada imagem anda sozinha e reaparece do outro lado fora da tela; contador segue a imagem da frente (01 → 08 → 01). Poucas imagens se repetem (cópias `aria-hidden`).
> - Botão **"Voltar aos projetos"** (canto superior esquerdo): volta no histórico se veio da home (posição exata restaurada), senão vai para `/#projetos`.
> - Imagens do case: exportadas do Figma com `get_screenshot` (1920) e convertidas com **ffmpeg** para WebP 960/1920 (`-c:v libwebp -quality 82`). Não há Pillow/cwebp na máquina. O `get_screenshot` não amplia além do tamanho do frame: telas de 1440 foram ampliadas para 1920 com `scale=1920:-1:flags=lanczos`.
> - Proporção por imagem: em `caseImages(id, alts)` cada item pode ser `{ alt, ratio }` (padrão 16:9). A Rastro usa 16:10 nas telas do sistema.
> - Pressets: os slides do guia (`260:5447`) saem quebrados quando exportados um a um; exportar a apresentação inteira (6000×5880) e recortar cada slide com `crop=1920:1080:x:y`. Páginas do site: recorte do topo (a home reduzida para caber o hero inteiro, completada com o creme `#F6F4ED`).

### 5.6 Contato (fundo escuro) — "cortina"
> **Redesenhado em 2026-11-28** (Figma "Contato — redesenho (cabe em 1 tela)" + nota; componente "Contato / Canal" na página ui). Implementado em `src/components/sections/ContactSection.vue`, canais em `CHANNELS` (`src/data/site.js`). **Os cards abaixo foram substituídos por uma lista de canais** — o texto a seguir descreve a versão antiga.
> - Cabe em 1 tela: `{ Contato }` + selo "Agenda · Disponível em 2027" (ponto coral pulsando), título 120px (2ª linha em gradiente, letra por letra) + flor, lista de 3 linhas (E-mail, WhatsApp, Instagram): índice · canal · contato · legenda · seta.
> - Hover: a linha enche com o gradiente coral → rosa da esquerda, textos escurecem, seta ↗ gira para →. E-mail: clique copia e mostra "Copiado!". WhatsApp/Instagram: nova aba.
> - Mobile: cada linha vira bloco. Mantém cantos de baixo 40px + sombra (cortina).

- `{ Contato }` + título 150px: "Vamos criar algo / **que se mova?**" (2ª linha em gradiente) + flor.
- Dois cards (616×380, raio 32, padding 40):
  - **E-mail** (gradiente coral→rosa, texto escuro) — "01 — Projetos e orçamentos" · "Conte sobre o projeto, prazos e referências. É o melhor canal para propostas."
  - **WhatsApp** (escuro com borda hairline) — "02 — Conversa rápida" · "Para dúvidas rápidas ou para marcar uma conversa sobre o seu projeto."
  - Botão seta ↗ 72×72 no canto inferior direito, a 16px do canto, raio 16 (concêntrico).
- Seção tem **cantos de baixo 40px + sombra** e fica por cima do footer.
- Altura: mantida no tamanho original (~1108px no 1440); não precisa caber em 100vh. Sugestão: começar a cortina só depois dos cards aparecerem.

### 5.7 Footer revelado (fundo creme)
> **Implementado em 2026-11-28** em `src/components/layout/SiteFooter.vue` (física em `src/lib/shapePile.js`, Matter.js 0.20). Diferenças do texto abaixo:
> - Wordmark **"Sávio Sales" com "o" normal** (mesma decisão do logo: sem o alvo no lugar do "o").
> - Cortina: o footer é `position: fixed` com `z-index: -1` dentro do contexto isolado do App (`isolate` no div raiz) + um espaço de 100svh no fluxo (`pointer-events: none`, para o mouse chegar ao footer). Ele só fica visível enquanto esse espaço está na tela.
> - Pilha: 10 shapes (6 no mobile) nas posições do Figma, caem quando ~60% do footer está à vista; as letras são colisores medidos pelas métricas da fonte. Com reduced motion os shapes ficam parados nas posições do Figma.
> - O rastro de shapes do cursor não aparece sobre o footer (`data-no-trail`).

- **Cortina**: footer `position: fixed; inset: 0; z-index` abaixo do conteúdo, com um spacer de 100vh depois do Contato (ou sticky bottom). Ao sair, o Contato anima `scale 1 → .94` e cantos de baixo `40 → 80px` (scrub). Conteúdo do footer com parallax `yPercent -18 → 0`, opacidade .4 → 1.
- Topo: "Obrigado por rolar até aqui. Bora fazer o próximo?" · colunas **Navegação** (Home, Sobre, Projetos, Contato) e **Contato** (E-mail ↗, WhatsApp ↗, Instagram ↗) · botão stroke "Topo ↑" (ScrollTo até a hero, que refaz a entrada).
- Base: wordmark gigante **"Sávi◎ Sales"** ocupando a largura (alvo no lugar do "o"); letras sobem quando ~60% do footer está visível; alvo entra girando.
- **Pilha de shapes (bagunça com o mouse)**: ~10 shapes (6 no mobile) caem do topo com gravidade e se empilham sobre as letras (Matter.js; cada letra é um collider). Ao **passar o mouse** (sem clicar), shapes num raio de ~160px são empurrados para longe e giram — força proporcional à distância e à velocidade do cursor; depois rolam e se acomodam. No mobile, o toque/arrasto faz o mesmo. **O alvo do "o" não participa da física** (fixo, sem colisão). Hover em cada shape: leve rotate + scale 1.08.
- Créditos: "© 2026 Sávio Sales — Web designer" · "Feito com GSAP · Shapes por shapes.gallery".

---

## 6. Stack sugerida
- **Rotas e troca de página** (`src/router.js`, `src/App.vue`): `vue-router` com `/` e `/projetos/:slug`. A cortina em gradiente **cobre a tela numa guarda do router antes de navegar** (o Vue desmonta a página que sai logo no início e as seções desfazem pins — a página encolheria e pularia de posição); a troca acontece por baixo e a cortina desce. A raiz da `HomePage` tem `display: contents` (a Transition exige raiz única, mas uma caixa cobriria o footer fixo e roubaria o mouse dele). Posição da home ao sair e fim da troca: `src/lib/navState.js`.
- **Volta para a home**: a `HomePage` pula para a posição salva (ou `#seção`) já ao montar e reaplica a cada `ScrollTrigger.refresh` por ~8s (as seções ainda montam pins); chama `lenis.resize()` antes (o Lenis guarda a altura da página anterior). O `#hash` sai do endereço depois do salto.
- **Montagens assíncronas** (esperam fonte, entrada da hero, WebGL) checam `useAlive()` (`src/lib/alive.js`) depois de cada `await` — senão criam ScrollTriggers órfãos ao trocar de página e o próximo `refresh` quebra.
- **Ordem de carregamento** (`src/lib/idle.js`): a hero espera a rodada de SplitText/pins das outras seções (teto 0,7s) antes de animar; WebGL dos projetos e footer só depois da entrada da hero (`afterIntro`, imediato se a página abriu já naquela seção).
- **WebGL** (`ProjectsGL`): um shader só para todas as imagens; texturas no tamanho exibido via `createImageBitmap` (reaproveitando a `<img>` da página, sem baixar de novo) e enviadas assim que ficam prontas (~2ms cada); criar o WebGL custa ~40ms (uma vez, antes das animações); cada reinício usa um canvas novo (contexto perdido não volta); perda de contexto cai para as imagens do DOM.
- **Perfil de movimento** (`src/lib/motion.js`, em `<html data-motion>`): `full` (tudo), `lite` (aparelho com ≤4 núcleos ou ≤4 GB, ou economia de dados: sem rastro de shapes, sem desfoque no header, footer sem física e WebGL em 1x) e `reduce` (prefers-reduced-motion: sem animações e scroll nativo). Os componentes usam `isReduced`/`allowHeavy` daqui, não o media query direto. Forçar para testar: `?motion=lite|reduce|full`.
- **Conteúdo nunca depende da animação para ficar visível**: entradas por scroll usam `once: true` (não somem ao voltar a rolagem), a hero espera as fontes no máximo 1,5s, e o WebGL dos projetos volta para as imagens do DOM se o contexto for perdido.
- GSAP 3 (todos os plugins gratuitos): **ScrollTrigger, SplitText, Draggable, InertiaPlugin, MorphSVG, MotionPathPlugin, ScrollToPlugin**.
- **Matter.js** para a física da pilha do footer.
- **Lenis** (1.3.27, versão fixa) para o scroll suave e "pesado" — `src/lib/scroll.js`: `lerp 0.07`, roda no ticker do GSAP e atualiza o ScrollTrigger a cada passo. Use `scrollToTarget()` para rolar até seções e `lockScroll()` para travar (menu aberto). Desligado com `prefers-reduced-motion`.
- **Camadas do rastro de shapes**: o fundo de cada seção fica num elemento **não posicionado** (pinta abaixo do rastro, z-1) e o conteúdo em `relative z-10` (acima). Não dar `position`/`z-index` ao `<main>` nem às `<section>` com fundo.
- `gsap.matchMedia()` para separar desktop (≥1240px, trilho horizontal) e mobile; tudo desligado/simplificado com `prefers-reduced-motion`.

---

## 7. Pendências
- [x] E-mail, WhatsApp e @ do Instagram reais (`src/data/site.js`): saviosales.web@gmail.com, link de mensagem do WhatsApp (sem número; a linha mostra "Mandar mensagem"), @savio.sales_.
- [x] Página de case + case da Resilience (textos provisórios: descrição, ano 2026, função, entregáveis).
- [x] Case da **Rastro** (textos provisórios; shape-tema ainda `quadrants` provisório).
- [x] Case da **Pressets** (textos provisórios).
- [x] Case da **Lutra** (textos provisórios).
- [x] Índice da lista de Projetos: o clique alinhava o card pelo topo e ativava o seguinte; agora centraliza o card (`goTo` + `offset` em `scrollToTarget`).
- [x] Erro no console ao redimensionar a janela com a home aberta (`ScrollTrigger.create` no onMatch do matchMedia do `SiteFooter.vue` lia `end` de undefined): os gatilhos do footer saíram do matchMedia (a pilha mobile/desktop é escolhida pela largura e o onResize a recria). Junto, o pin do Processo, recriado ao cruzar 1240px, ia para o fim da fila do refresh e contato/footer ficavam com a posição errada (footer não aparecia depois de redimensionar): `ScrollTrigger.sort()` no fim de cada matchMedia do `ProcessSection.vue`.
- [ ] Textos definitivos do case da Resilience e link "Ver ao vivo" se houver.
- [ ] Domínio próprio na Vercel (hoje `portifolio-sales-lake.vercel.app`).
- [ ] Transição "imagem do card cresce até virar a primeira do case" (planejada, não feita; hoje é a cortina).
- [ ] Shape do hover de cada link do menu (Contato ainda indefinido).
- [ ] Revisar os textos (Sobre, descrições dos projetos) com a voz do Sávio.
- [ ] Cor de destaque: coral (#ff5a36) foi mantido após testar azul/amarelo.
- [ ] Decidir sobre Three.js (fora deste escopo).
