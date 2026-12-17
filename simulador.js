import { carregarImagem, limitar, movimentoReduzido } from "./config.js";

const pasta = "assets/simulador/";
const tonsLegendas = { A2: "Original", A1: "Suave", B1: "Claro", BL3: "Pérola", BL2: "Luminoso", BL1: "Intenso" };
const formasLegendas = { Natural: "Natural", Soft: "Suave", Classic: "Clássico", Hollywood: "Hollywood", Bold: "Marcante" };

function caminhoResultado(tom, forma) {
  return tom === "A2" && forma === "Natural" ? "" : pasta + "resultados/" + tom + "-" + forma + ".png";
}

function compor(base, camada, largura, altura) {
  const tela = document.createElement("canvas");
  tela.width = largura;
  tela.height = altura;
  const contexto = tela.getContext("2d");
  contexto.drawImage(base, 0, 0, largura, altura);
  if (camada) contexto.drawImage(camada, 0, 0, largura, altura);
  return tela;
}

function animar(duracao, valido, desenhar) {
  return new Promise((resolver) => {
    const inicio = performance.now();
    function quadro(agora) {
      if (!valido()) {
        resolver(false);
        return;
      }
      const tempo = Math.min(agora - inicio, duracao);
      desenhar(tempo);
      if (tempo < duracao) requestAnimationFrame(quadro);
      else resolver(true);
    }
    requestAnimationFrame(quadro);
  });
}

export function iniciarSimulador() {
  const palco = document.querySelector("#sorriso-palco");
  const base = document.querySelector("#sorriso-base");
  const camada = document.querySelector("#sorriso-resultado");
  const porcelana = document.querySelector("#porcelana-resultado");
  const tela = document.querySelector("#sorriso-efeito");
  const contexto = tela.getContext("2d");
  const tons = document.querySelector("#tons");
  const formas = document.querySelector("#formas");
  const comparar = document.querySelector("#comparar");
  const restaurar = document.querySelector("#restaurar");
  const rever = document.querySelector("#rever-voo");
  const status = document.querySelector("#selecao-status");
  const etiqueta = document.querySelector("#visor-estado");
  const [largura, altura] = [1920, 1080];
  const inicial = { tom: "A2", forma: "Natural" };
  let escolha = inicial;
  let aplicado = inicial;
  let selecionou = false;
  let mostrandoOriginal = false;
  let revisao = 0;
  let dados;
  let carregamento;
  let imagemPousada;

  async function preparar() {
    carregamento ??= fetch(pasta + "encaixe.json").then((resposta) => {
      if (!resposta.ok) throw new Error("Coordenadas indisponíveis.");
      return resposta.json();
    }).then((json) => {
      dados = json;
      tons.disabled = false;
      rever.disabled = false;
      return json;
    }).catch(() => {
      status.textContent = "O simulador está indisponível nesta prévia.";
      return null;
    });
    return carregamento;
  }

  function exibir(cam, url) {
    cam.hidden = !url;
    if (url) cam.src = url;
    else cam.removeAttribute("src");
  }

  function atualizarVisual() {
    const url = caminhoResultado(aplicado.tom, aplicado.forma);
    exibir(camada, mostrandoOriginal ? "" : url);
    exibir(porcelana, url);
    comparar.setAttribute("aria-pressed", String(mostrandoOriginal));
    comparar.textContent = mostrandoOriginal ? "Voltar à escolha" : "Ver original";
    etiqueta.hidden = !mostrandoOriginal;
    comparar.disabled = !url;
    restaurar.disabled = !selecionou;
    rever.firstChild.textContent = selecionou ? "Rever o encaixe " : "Ver o encaixe ";
  }

  function pintarVoo(anterior, nova, pecas, imagens, tempo) {
    contexto.drawImage(anterior, 0, 0);
    pecas.forEach((peca, indice) => {
      const fim = peca.delayMs + peca.durationMs;
      const mistura = limitar((tempo - fim + 120) / 120);
      if (!mistura) return;
      const esquerda = indice === 0 ? 0 : Math.round((pecas[indice - 1].center[0] + peca.center[0]) / 2);
      const direita = indice === pecas.length - 1 ? largura : Math.round((pecas[indice + 1].center[0] + peca.center[0]) / 2);
      contexto.globalAlpha = mistura;
      contexto.drawImage(nova, esquerda, 0, direita - esquerda, altura, esquerda, 0, direita - esquerda, altura);
    });

    let emVoo = 0;
    pecas.forEach((peca, indice) => {
      const decorrido = tempo - peca.delayMs;
      if (decorrido < 0 || decorrido >= peca.durationMs) return;
      const quadro = decorrido / peca.durationMs;
      emVoo += 1;
      const [x, y, w, h] = peca.rect;
      const [cx, cy] = peca.center;
      const [dx, dy] = peca.offset;
      const restante = 1 - quadro;
      const arco = -Math.sin(Math.PI * quadro) * 67;
      const escala = 1 + restante * .43;
      contexto.save();
      contexto.translate(cx + dx * restante, cy + dy * restante + arco);
      contexto.rotate(Math.sign(dx) * restante * .11);
      contexto.scale(escala, escala);
      contexto.globalAlpha = limitar((peca.durationMs * restante) / 120) * limitar((decorrido + 18) / 115);
      contexto.shadowColor = "rgb(23 17 14 / .38)";
      contexto.shadowBlur = 18 * restante;
      contexto.shadowOffsetY = 15 * restante;
      contexto.drawImage(imagens[indice], x - cx, y - cy, w, h);
      contexto.restore();
    });
    contexto.globalAlpha = 1;
    tela.dataset.pecas = emVoo;
  }

  async function aplicar(proxima, voo) {
    const numero = ++revisao;
    const valido = () => numero === revisao;
    escolha = proxima;
    selecionou = true;
    mostrandoOriginal = false;
    tela.hidden = true;
    tela.dataset.fase = "preparo";
    atualizarVisual();
    comparar.disabled = true;
    if (voo) formas.disabled = true;
    status.textContent = voo ? "Aplicando a tonalidade " + tonsLegendas[proxima.tom] + "…" : "Ajustando o contorno…";
    const url = caminhoResultado(proxima.tom, proxima.forma);
    const animado = !movimentoReduzido.matches;
    try {
      const [alvo, pecas] = await Promise.all([
        url ? carregarImagem(url) : Promise.resolve(null),
        voo && animado ? Promise.all(dados.pieces.map((peca) => carregarImagem(pasta + peca.files[proxima.tom]))) : Promise.resolve([]),
        base.decode(),
      ]);
      if (!valido()) return;
      if (animado) {
        const anterior = compor(base, imagemPousada, largura, altura);
        const nova = compor(base, alvo, largura, altura);
        contexto.drawImage(anterior, 0, 0);
        tela.hidden = false;
        tela.dataset.fase = voo ? "voo" : "dissolucao";
        const duracao = voo ? Math.max(...dados.pieces.map((peca) => peca.delayMs + peca.durationMs)) : 230;
        await animar(duracao, () => valido() && !movimentoReduzido.matches, (tempo) => {
          contexto.globalAlpha = 1;
          if (voo) pintarVoo(anterior, nova, dados.pieces, pecas, tempo);
          else {
            contexto.drawImage(anterior, 0, 0);
            contexto.globalAlpha = tempo / duracao;
            contexto.drawImage(nova, 0, 0);
            contexto.globalAlpha = 1;
          }
        });
      }
      if (!valido()) return;
      aplicado = proxima;
      imagemPousada = alvo;
      atualizarVisual();
      status.textContent = tonsLegendas[proxima.tom] + " · Formato " + formasLegendas[proxima.forma];
    } catch {
      if (!valido()) return;
      escolha = aplicado;
      document.querySelector('input[name="tom"][value="' + aplicado.tom + '"]').checked = true;
      document.querySelector('input[name="forma"][value="' + aplicado.forma + '"]').checked = true;
      status.textContent = "A prévia desta escolha não abriu. Tente novamente.";
      atualizarVisual();
    }
    tela.hidden = true;
    tela.dataset.fase = "pouso";
    tela.dataset.pecas = 0;
    formas.disabled = false;
  }

  function trocarTom(tom) {
    if (dados && (!selecionou || escolha.tom !== tom)) aplicar({ tom, forma: escolha.forma }, true);
  }

  tons.addEventListener("change", (evento) => trocarTom(evento.target.value));
  tons.addEventListener("click", (evento) => {
    if (evento.target.matches('input[value="A2"]') && !selecionou) trocarTom("A2");
  });
  formas.addEventListener("change", (evento) => aplicar({ tom: escolha.tom, forma: evento.target.value }, false));
  rever.addEventListener("click", () => {
    const tom = selecionou ? escolha.tom : "BL3";
    tons.querySelector('input[value="' + tom + '"]').checked = true;
    aplicar({ tom, forma: escolha.forma }, true);
  });
  comparar.addEventListener("click", () => {
    mostrandoOriginal = !mostrandoOriginal;
    atualizarVisual();
  });
  restaurar.addEventListener("click", () => {
    revisao += 1;
    escolha = aplicado = inicial;
    imagemPousada = null;
    selecionou = mostrandoOriginal = false;
    tela.hidden = true;
    tela.dataset.fase = "";
    tela.dataset.pecas = 0;
    tons.querySelector("input").checked = true;
    formas.querySelector("input").checked = true;
    formas.disabled = true;
    atualizarVisual();
    status.textContent = "Escolha uma tonalidade para liberar os formatos.";
  });

  new IntersectionObserver((entradas, observador) => {
    if (!entradas.some((entrada) => entrada.isIntersecting)) return;
    observador.disconnect();
    preparar();
  }, { rootMargin: "400px 0px" }).observe(palco);

}
