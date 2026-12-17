import { limitar, movimentoReduzido, viewportMovel } from "./config.js";

export const quadrosPorSegundo = 24;
export const ultimoQuadro = 191;
const arquivos = new Map();

function carregarFilme(caminho) {
  if (!arquivos.has(caminho)) {
    // Um arquivo por filme permite buscar em qualquer direção, inclusive na prévia HTTP local.
    const arquivo = fetch(caminho).then((resposta) => {
      if (!resposta.ok) throw new Error("O filme não carregou.");
      return resposta.blob();
    }).then((blob) => URL.createObjectURL(blob)).catch((erro) => {
      arquivos.delete(caminho);
      throw erro;
    });
    arquivos.set(caminho, arquivo);
  }
  return arquivos.get(caminho);
}

export function criarLeitor(video, desenhar) {
  let carregando;
  let pronto = false;
  let alvo = 0;
  let solicitado = -1;

  function atualizar() {
    if (!pronto || video.seeking || alvo === solicitado) return;
    solicitado = alvo;
    const instante = Math.min(video.duration - .009, (alvo + .1) / quadrosPorSegundo);
    if (Math.abs(video.currentTime - instante) >= .008) video.currentTime = instante;
    else desenhar(video, solicitado);
  }

  video.addEventListener("loadeddata", () => {
    pronto = true;
    desenhar(video, 0);
    atualizar();
  }, { once: true });

  video.addEventListener("seeked", () => {
    if (video.readyState >= 2) desenhar(video, solicitado);
    atualizar();
  });

  return {
    carregar() {
      const caminho = viewportMovel.matches ? video.dataset.filmeMovel : video.dataset.filme;
      carregando ??= carregarFilme(caminho).then((url) => {
        video.preload = "auto";
        video.src = url;
      }).catch(() => { carregando = null; });
    },
    buscar(quadro) {
      alvo = limitar(Math.round(quadro), 0, ultimoQuadro);
      atualizar();
    },
    redesenhar() {
      if (pronto && !video.seeking && solicitado >= 0) desenhar(video, solicitado);
    },
  };
}

function enquadrar(contexto, fonte, quadro, cena) {
  const { width, height } = contexto.canvas;
  const larguraOriginal = fonte.videoWidth || fonte.naturalWidth;
  const alturaOriginal = fonte.videoHeight || fonte.naturalHeight;
  const movel = viewportMovel.matches;
  let margem = 0;
  if (cena === "hero") {
    const barras = limitar((112 - quadro) / 40);
    margem = Math.round((alturaOriginal * .093) * barras);
  }
  const alturaUtil = alturaOriginal - 2 * margem;
  const preservarBoca = movel && cena === "macro" ? limitar((quadro - 14) / 38) : 0;
  const preencher = Math.max(width / larguraOriginal, height / alturaUtil);
  const escala = preencher + (width * 1.32 / larguraOriginal - preencher) * preservarBoca;
  const posicao = cena === "hero" ? (movel ? .66 - .16 * limitar(quadro / 124) : .43) : .5;
  const largura = larguraOriginal * escala;
  const altura = alturaUtil * escala;
  const y = (height - altura) / 2;
  contexto.clearRect(0, 0, width, height);
  contexto.drawImage(fonte, 0, margem, larguraOriginal, alturaUtil,
    (width - largura) * posicao, y, largura, altura);
  if (preservarBoca > 0 && y > 0) {
    const borda = contexto.createLinearGradient(0, y, 0, y + altura);
    borda.addColorStop(0, "transparent");
    borda.addColorStop(.14, "#000");
    borda.addColorStop(.86, "#000");
    borda.addColorStop(1, "transparent");
    contexto.globalCompositeOperation = "destination-in";
    contexto.fillStyle = borda;
    contexto.fillRect(0, 0, width, height);
    contexto.globalCompositeOperation = "source-over";
  }
}

function montarCena(nome) {
  const secao = document.querySelector("." + nome);
  const arte = secao.querySelector(".arte");
  const tela = secao.querySelector("canvas");
  const contexto = tela.getContext("2d");
  let desejado = 0;

  function desenhar(fonte, quadro) {
    if (movimentoReduzido.matches || !fonte || (desejado === ultimoQuadro && quadro !== ultimoQuadro)) return;
    const largura = arte.clientWidth;
    const altura = arte.clientHeight;
    if (!largura || !altura) return;
    const escala = Math.min(devicePixelRatio, (viewportMovel.matches ? 960 : 1600) / largura);
    const w = Math.round(largura * escala);
    const h = Math.round(altura * escala);
    if (tela.width !== w) tela.width = w;
    if (tela.height !== h) tela.height = h;
    enquadrar(contexto, fonte, quadro, nome);
    arte.classList.add("cine-pronto");
    secao.dataset.quadro = quadro;
    secao.dataset.fonte = "video";
    secao.dataset.tempo = fonte.currentTime.toFixed(3);
  }

  const leitor = criarLeitor(secao.querySelector("video"), desenhar);
  return {
    carregar: leitor.carregar,
    posicionar(progresso) {
      desejado = Math.round(limitar(progresso) * ultimoQuadro);
      leitor.buscar(desejado);
    },
    redesenhar: leitor.redesenhar,
    congelar() {
      arte.classList.remove("cine-pronto");
    },
  };
}

function mostrarPainel(painel, opacidade) {
  painel.style.opacity = opacidade;
  painel.style.visibility = opacidade > .015 ? "visible" : "hidden";
}

export function iniciarCinema() {
  const historia = document.querySelector(".historia");
  const palco = historia.querySelector(".historia-palco");
  const marcoSimulador = historia.querySelector(".marca-simulador");
  const simulador = historia.querySelector(".simulador");
  const rodapeFilme = historia.querySelector(".hero-rodape");
  const abertura = historia.querySelector(".hero");
  const capitulo = historia.querySelector("#capitulo-filme");
  const primeiro = historia.querySelector(".hero-primeiro");
  const virada = historia.querySelector(".hero-virada");
  const macro = historia.querySelector(".macro");
  const arteMacro = macro.querySelector(".macro-imagem");
  const aproximacao = macro.querySelector(".macro-painel");
  const sorriso = macro.querySelector("#sorriso-palco");
  const baseSorriso = sorriso.querySelector("#sorriso-base");
  const porcelana = document.querySelector(".porcelana");
  const peca = porcelana.querySelector(".porcelana-peca");
  const texto = porcelana.querySelector(".porcelana-texto");
  const pele = porcelana.querySelector(".porcelana-sorriso");
  const primeiroFilme = montarCena("hero");
  const segundoFilme = montarCena("macro");
  let emAproximacao = false;
  let progressoAnterior = -1;
  let instanteAnterior = 0;

  function mostrarSimulador(foto, controles) {
    mostrarPainel(sorriso, foto);
    arteMacro.style.setProperty("--filme-visivel", String(1 - foto));
    mostrarPainel(simulador, controles);
    simulador.style.setProperty("--subida", ((1 - controles) * 22) + "px");
    simulador.inert = controles < .97;
  }

  function atualizarFilme(agora) {
    if (movimentoReduzido.matches) {
      primeiroFilme.congelar();
      segundoFilme.congelar();
      progressoAnterior = -1;
      mostrarPainel(abertura, 1);
      mostrarPainel(macro, 1);
      mostrarPainel(primeiro, 1);
      mostrarPainel(virada, 0);
      mostrarPainel(aproximacao, 1);
      mostrarPainel(rodapeFilme, 1);
      mostrarSimulador(1, 1);
      marcoSimulador.style.top = simulador.offsetTop + "px";
      return false;
    }
    const caixa = historia.getBoundingClientRect();
    if (caixa.bottom <= 0 || caixa.top >= innerHeight) return false;
    const curso = Math.max(1, historia.offsetHeight - palco.offsetHeight);
    const destino = limitar(-caixa.top / curso);
    const distancia = Math.abs(destino - progressoAnterior);
    const duracao = limitar(agora - instanteAnterior, 1, 48);
    const progresso = progressoAnterior < 0 || distancia > .34 || distancia < .0007
      ? destino
      : progressoAnterior + (destino - progressoAnterior) * (1 - Math.exp(-duracao / 58));
    instanteAnterior = agora;
    if (progresso === progressoAnterior) return false;
    progressoAnterior = progresso;
    const ponto = progresso * curso;
    const fimFilme = marcoSimulador.offsetTop - palco.offsetHeight * .18;
    const filme = limitar(ponto / Math.max(1, fimFilme));
    const p1 = limitar(filme / .47);
    const p2 = limitar((filme - .50) / .46);
    const transicao = limitar((filme - .48) / .065);
    const foto = baseSorriso.naturalWidth ? limitar((p2 - .982) / .018) : 0;
    const controles = foto >= .999 ? limitar((ponto - fimFilme) / (palco.offsetHeight * .16)) : 0;
    if (transicao < 1) primeiroFilme.posicionar(p1);
    if (filme > .2) segundoFilme.carregar();
    if (transicao > 0) segundoFilme.posicionar(p2);
    mostrarPainel(abertura, 1 - transicao);
    mostrarPainel(macro, transicao);
    mostrarPainel(primeiro, 1 - limitar((p1 - .18) / .17));
    mostrarPainel(virada, limitar((p1 - .31) / .18) * (1 - limitar((p1 - .66) / .15)));
    mostrarPainel(aproximacao, 1 - limitar((p2 - .66) / .24));
    mostrarPainel(rodapeFilme, 1 - controles);
    mostrarSimulador(foto, controles);
    abertura.style.setProperty("--sombra-rosto", String(.40 - .25 * limitar((p1 - .5) / .27)));
    abertura.style.setProperty("--sombra-meio", String(.76 - .31 * limitar((p1 - .5) / .27)));
    if (emAproximacao !== (filme >= .5)) {
      emAproximacao = filme >= .5;
      capitulo.textContent = emAproximacao ? "Aproximação" : "O primeiro olhar";
    }
    return progresso !== destino;
  }

  function moverPorcelana() {
    if (movimentoReduzido.matches) {
      peca.style.transform = "";
      pele.style.opacity = "";
      mostrarPainel(texto, 1);
      return;
    }
    const caixa = porcelana.getBoundingClientRect();
    if (caixa.bottom <= 0 || caixa.top >= innerHeight) return;
    const p = limitar(-caixa.top / Math.max(1, caixa.height - porcelana.firstElementChild.offsetHeight));
    const t = limitar(p / .62);
    const ritmo = t * t * (3 - 2 * t);
    const ponto = pele.getBoundingClientRect();
    const destino = peca.offsetParent.getBoundingClientRect();
    const centroX = destino.left + peca.offsetLeft + peca.offsetWidth / 2;
    const centroY = destino.top + peca.offsetTop + peca.offsetHeight / 2;
    const x = (ponto.left + ponto.width * 1042 / 1920 - centroX) * (1 - ritmo);
    const y = (ponto.top + ponto.height * 600 / 1080 - centroY) * (1 - ritmo) - 75 * Math.sin(Math.PI * t);
    peca.style.transform = "translate(" + x + "px," + y + "px) rotate(" + (-13 + 15 * ritmo)
      + "deg) scale(" + (.15 + .85 * ritmo) + ")";
    pele.style.opacity = .82 * (1 - limitar(p / .39));
    mostrarPainel(texto, .25 + .75 * limitar((p - .19) / .31));
  }

  let pendente = false;
  function atualizar(agora = performance.now()) {
    pendente = false;
    if (atualizarFilme(agora)) solicitarAtualizacao();
    moverPorcelana();
  }
  function solicitarAtualizacao() {
    if (!pendente) {
      pendente = true;
      requestAnimationFrame(atualizar);
    }
  }
  addEventListener("scroll", solicitarAtualizacao, { passive: true });
  baseSorriso.addEventListener("load", () => {
    progressoAnterior = -1;
    solicitarAtualizacao();
  });
  addEventListener("resize", () => {
    progressoAnterior = -1;
    atualizar();
    primeiroFilme.redesenhar();
    segundoFilme.redesenhar();
  }, { passive: true });
  movimentoReduzido.addEventListener("change", () => {
    if (!movimentoReduzido.matches) {
      marcoSimulador.style.top = "";
      primeiroFilme.carregar();
    }
    atualizar();
    primeiroFilme.redesenhar();
    segundoFilme.redesenhar();
  });
  if (!movimentoReduzido.matches) primeiroFilme.carregar();
  atualizar();
}
