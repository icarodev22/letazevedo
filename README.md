# Let Azevedo — site oficial

HTML, CSS e JavaScript puro, sem build. Publica direto na Vercel (Framework "Other", sem comando de build, saída na raiz).

    python3 -m http.server 8000      # teste local: http://localhost:8000

## Estrutura
- `index.html` — hero cinematográfico (foto única + logo), Quem sou eu, galeria, stage takeover, Shows, Músicas (último lançamento + carrossel), Contratação, rodapé, Booking Studio
- `css/style.css` — tokens (cores, tipografia, espaçamento), fundo Raw Urban, seções, responsividade
- `js/data.js` — **todos os dados oficiais** (fotos, vídeos, eventos, cidades, artistas, lançamentos, contatos)
- `js/hero.js` — abertura "Festival Signature Reveal" (≈1,6 s), saída cinematográfica por rolagem, perspectiva discreta no desktop
- `js/atmosphere.js` — fundo editorial: troca de composição por seção + parallax limitado
- `js/foldtext.js` — FoldText (React Bits) em JS puro + GSAP — usado só em "Quem sou eu"
- `js/variable-proximity.js` — VariableProximity (React Bits) em JS puro: peso da Inter Variable muda com a proximidade do cursor; onda suave no menu do celular
- `js/stage.js` — logo dinâmica do header e digitação da biografia pela rolagem (Scroll Typewriter)
- `js/main.js` — menu, biografia iluminada pela rolagem, revelação dos títulos por rolagem, carrosséis, stage takeover, player, último lançamento, Booking Studio
- `js/vendor/` — GSAP 3.15.1 e ScrollTrigger (arquivos locais, sem CDN)
- `fonts/` — Anton (títulos principais) e Inter Variable (todo o restante), WOFF2 locais, subconjunto latino (+ licenças OFL)
- `images/{hero,gallery,shows,music,brand}/`, `videos/`, `assets/presskit/`
- `MEDIA.md` — inventário: onde cada arquivo aparece

## Adicionar conteúdo
- **Lançamento**: salve a capa oficial quadrada em `images/music/` (WebP) e cadastre um item em `LET.lancamentos`
  (`id, nome, capa, spotify, ordem, status: "publicado"`). Marque `destaque: true` só no último lançamento: ele vai
  para o destaque da seção e para o chip do hero; os demais formam o carrossel. Item sem capa ou link não aparece.
- **Foto**: gere as versões com `scripts/prepare_media.py` e inclua em `gallery` (o carrossel infinito se ajusta sozinho). A foto do hero nunca entra na galeria.
- **Vídeo de show**: 720×1280 H.264 em `videos/` e um item em `LET.videos`.
  `ffmpeg -i ORIGINAL -vf "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30" -c:v libx264 -preset slow -crf 26 -maxrate 2400k -bufsize 4800k -c:a aac -b:a 96k -movflags +faststart videos/show-NOME.mp4`
- **Presskit**: PDF em `assets/presskit/` e ative o botão marcado [PENDENTE] em `#contato`.

## Tecnologias efetivamente usadas
GSAP + ScrollTrigger (timeline da abertura; scrub na saída do hero, títulos, eventos, stage takeover, iluminação da
biografia e parallax da galeria; `getVelocity()` na velocidade da faixa da logo; `gsap.matchMedia`) · FoldText e
VariableProximity convertidos para JS nativo · Anton + Inter Variable em WOFF2 locais · CSS clip-path, mask e
transforms · Scroll Snap · Container Queries · IntersectionObserver · `<dialog>` nativo (Booking Studio) · vídeo HTML5.
**Não usados de propósito:** React (os componentes da React Bits foram portados), Lenis, WebGL/Three.js, player
incorporado do Spotify, pin do ScrollTrigger (nenhuma seção é fixada; nada de espaço vazio para sustentar animação).

## Pendências
1. **Fotografia do hero**: o arquivo é vertical, 1164 × 2576 px. Ocupando a tela inteira (cover), o navegador precisa
   ampliá-la ~1,2× (1440), 1,65× (Full HD), 2,2× (QHD) e 3,3× (4K) — por isso perde nitidez em monitores grandes.
   Não há como gerar 4K real a partir dele. Para nitidez máxima no desktop: a mesma foto em resolução original da câmera
   ou uma foto **horizontal** (ideal ≥ 3840 px de largura).
2. Capas em alta resolução (as enviadas têm ~320–372 px).
3. Presskit em PDF (pinceladas e códigos de barras oficiais); a referência do Maddix e o código do VariableProximity não chegaram anexos.
4. Evento dos vídeos "Fortaleza" e "São Paulo".
5. Domínio oficial (canonical e og:image absolutos) e autorização de crédito de desenvolvimento.
