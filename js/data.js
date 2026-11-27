/*
  LET AZEVEDO — DADOS OFICIAIS DO SITE (fonte única)
  ----------------------------------------------------
  Tudo o que aparece no site vem daqui. Cada fotografia tem UM destino
  (ver MEDIA.md); os componentes recusam fotos repetidas automaticamente.

  Para adicionar uma foto: gere as versões com scripts/prepare_media.py e
  acrescente um item na lista certa (src sem o sufixo -640/-1200.webp).
*/
window.LET = {
  contato: {
    bookingsLabel: "Bookings / Shows",
    telefone: "(81) 99515-7381",
    whatsapp: "https://wa.me/5581995157381?text=" + encodeURIComponent("Olá! Gostaria de informações sobre a contratação da Let Azevedo para um evento."),
    instagram: "https://www.instagram.com/djletazevedo/",
    spotify: "https://open.spotify.com/track/6UVWsxD0YX5e2bMnkkM0qw"
  },

  /* HERO — uma única fotografia oficial de ponta a ponta (exclusiva do hero) */
  hero: { src: "images/hero/let-palco-vermelho", w: 1164, h: 2576,
          alt: "Let Azevedo cantando ao microfone no alto da cabine, sob a luz vermelha do palco" },

  /* GALERIA — carrossel infinito; intercala presskit e registros de show. Não pode conter a foto do hero.
     w/h = tamanho real da versão maior (-1200.webp; menor quando o original é menor). */
  gallery: [
    { id: "microfone",     src: "images/gallery/let-microfone",     w: 1200, h: 2228, focus: "50% 22%", alt: "Let Azevedo cantando ao microfone no palco, com top prateado" },
    { id: "corset-branco", src: "images/gallery/let-corset-branco", w: 1200, h: 1819, focus: "52% 28%", alt: "Let Azevedo de corset branco e óculos escuros, sorrindo com o braço erguido" },
    { id: "cabine",        src: "images/gallery/let-cabine",        w: 1200, h: 803,  focus: "44% 40%", alt: "Let Azevedo mixando na cabine, com óculos brancos no cabelo" },
    { id: "presskit-pink", src: "images/gallery/let-presskit-pink", w: 1023, h: 1364, focus: "40% 40%", alt: "Let Azevedo na controladora sob luz pink, com óculos espelhados" },
    { id: "azul",          src: "images/gallery/let-palco-azul",    w: 1200, h: 2152, focus: "50% 34%", alt: "Let Azevedo sobre a cabine sob feixes de luz azul" },
    { id: "corset-preto",  src: "images/gallery/let-corset-preto",  w: 1200, h: 1800, focus: "50% 24%", alt: "Let Azevedo de corset preto e óculos escuros, com as mãos nos cabelos" },
    { id: "fumaca",        src: "images/gallery/let-palco-fumaca",  w: 1200, h: 1578, focus: "62% 30%", alt: "Let Azevedo no palco com top vermelho brilhante, braço estendido sob feixes de luz" },
    { id: "jaqueta-prata", src: "images/gallery/let-jaqueta-prata", w: 1200, h: 1800, focus: "45% 24%", alt: "Let Azevedo de perfil, com jaqueta prateada, sob luz lateral" },
    { id: "de-costas",     src: "images/gallery/let-de-costas",     w: 1200, h: 1600, focus: "50% 42%", alt: "Let Azevedo de costas na cabine, com o microfone erguido para o público" },
    { id: "fogos",         src: "images/gallery/palco-fogos",       w: 944,  h: 1258, focus: "50% 40%", alt: "Palco com fogos de artifício pink e o nome de Let Azevedo no telão" }
  ],

  /* VÍDEOS OFICIAIS — só o que está confirmado (nome do arquivo enviado) */
  videos: [
    { id: "ai-kalica", src: "videos/show-ai-kalica.mp4", evento: "Ai Kalica", local: "Recife/PE" },
    { id: "esbornia",  src: "videos/show-esbornia.mp4",  evento: "Esbórnia",  local: "Recife/PE" },
    { id: "fortaleza", src: "videos/show-fortaleza.mp4", evento: "",          local: "Fortaleza/CE" },
    { id: "sao-paulo", src: "videos/show-sao-paulo.mp4", evento: "",          local: "São Paulo/SP" }
  ],


  eventos: [
    ["Ai Kalica", "Recife/PE"],
    ["Festa da Atlética Audácia", "Aquiraz/CE"],
    ["Esbórnia 2025", "Recife/PE"],
    ["Réveillon Celebration", "Maceió/AL"],
    ["Vila da Mila / Mileide Mihaile", "Marina Park/CE"],
    ["Colosso", "Fortaleza/CE"],
    ["Bloco Pega Vareta", "Recife/PE"],
    ["Parador", "Recife/PE"],
    ["Camarote no Galo da Madrugada", "Recife/PE"],
    ["Clube Internacional do Recife", "Recife/PE"],
    ["Le Club", "São Paulo/SP"]
  ],

  palcoCom: ["Dennis DJ", "Mari Fernandez", "Gusttavo Lima", "Léo Foguete", "Xand Avião",
             "Felipe Amorim", "Nattanzinho", "Ivete Sangalo", "Claudia Leitte"],

  cidades: ["São Paulo", "Fortaleza", "Recife", "Maceió", "Maragogi", "João Pessoa", "Campina Grande",
            "Pipa", "Caruaru", "Gravatá", "Garanhuns", "Carpina", "Ipojuca", "Natal", "Aquiraz", "Mossoró"],

  /* LANÇAMENTOS — carrossel "Músicas". Para adicionar um lançamento, cadastre um item:
     id, nome, capa (images/music/*.webp, 1:1), spotify (link oficial), ordem, status.
     status "publicado" aparece; qualquer outro valor (ex.: "pendente") não aparece.
     destaque: true = último lançamento (seção em destaque + chip no hero); os demais vão para o carrossel.
     Item sem capa ou sem link não é exibido — nada de card vazio. */
  lancamentos: [
    { id: "infinito-subversivo", nome: "Infinito Subversivo", destaque: true, capa: "images/music/infinito-subversivo.webp",
      spotify: "https://open.spotify.com/track/6UVWsxD0YX5e2bMnkkM0qw", ordem: 1, status: "publicado" },
    { id: "mtg-alucinacao",      nome: "MTG Alucinação",      capa: "images/music/mtg-alucinacao.webp",
      spotify: "https://open.spotify.com/track/0xjhPssDU8uRQJ94bI9J6c", ordem: 2, status: "publicado" },
    { id: "vapo-da-malvada",     nome: "Vapo da Malvada",     capa: "images/music/vapo-da-malvada.webp",
      spotify: "https://open.spotify.com/track/40MJmODXhH8mCpHUtRfJU0", ordem: 3, status: "publicado" },
    { id: "quer-fazer-tambem",   nome: "Quer Fazer Também",   capa: "images/music/quer-fazer-tambem.webp",
      spotify: "https://open.spotify.com/track/2MeUSgHl7zTFp868EK1tvS", ordem: 4, status: "publicado" },
    { id: "joga-e-trava",        nome: "Joga e Trava",        capa: "images/music/joga-e-trava.webp",
      spotify: "https://open.spotify.com/track/3Qixvxv9txrlVQY5BjxFw2", ordem: 5, status: "publicado" }
  ]
};
