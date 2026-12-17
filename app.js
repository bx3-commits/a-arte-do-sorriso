import { iniciarCinema } from "./cinema.js";
import { carregarImagem, estudos, iniciarControleDeMovimento, movimentoReduzido } from "./config.js";
import { iniciarSimulador } from "./simulador.js";

const menuPrincipal = document.querySelector("#menu-principal");
menuPrincipal.addEventListener("click", (evento) => {
  if (evento.target.closest("a")) menuPrincipal.hidePopover();
});

function iniciarArquivo() {
  const janela = document.querySelector("#arquivo-janela");
  const botoes = [...document.querySelectorAll("#arquivo-indice button")];
  const ampliar = document.querySelector("#ampliar");
  const dialogo = document.querySelector("#dialogo-arquivo");
  const detalhe = document.querySelector("#detalhe-foto");
  const visor = dialogo.querySelector(".detalhe-visor");
  const controleZoom = document.querySelector("#zoom");
  let selecionada = 0;
  let revisao = 0;
  let arrasto;

  async function trocarFoto(indice) {
    const versao = ++revisao;
    if (indice === selecionada) return;
    const estudo = estudos[indice];
    let foto;
    try {
      foto = await carregarImagem(estudo.caminho);
    } catch {
      return;
    }
    if (versao !== revisao) return;
    selecionada = indice;
    foto.alt = estudo.alt;
    foto.width = foto.naturalWidth;
    foto.height = foto.naturalHeight;
    janela.append(foto);
    if (!movimentoReduzido.matches) {
      foto.classList.add("sobe");
      const animacao = foto.getAnimations()[0];
      if (animacao) await animacao.finished.catch(() => {});
      foto.classList.remove("sobe");
    }
    if (foto === janela.lastElementChild) {
      for (const antiga of [...janela.children]) if (antiga !== foto) antiga.remove();
    }
  }

  botoes.forEach((botao) => {
    botao.disabled = false;
    botao.addEventListener("click", async () => {
      const indice = Number(botao.dataset.foto);
      await trocarFoto(indice);
      const estudo = estudos[selecionada];
      document.querySelector("#arquivo-nome").textContent = estudo.nome;
      document.querySelector("#arquivo-legenda").textContent = estudo.legenda;
      botoes.forEach((item, posicao) => item.setAttribute("aria-pressed", String(posicao === selecionada)));
    });
  });

  function ajustarZoom(aproximado) {
    visor.classList.toggle("zoom", aproximado);
    controleZoom.setAttribute("aria-pressed", String(aproximado));
    controleZoom.textContent = aproximado ? "Ver imagem inteira" : "Aproximar";
    visor.scrollTo(aproximado ? (visor.scrollWidth - visor.clientWidth) / 2 : 0,
      aproximado ? (visor.scrollHeight - visor.clientHeight) / 2 : 0);
  }

  ampliar.disabled = false;
  ampliar.addEventListener("click", () => {
    const estudo = estudos[selecionada];
    detalhe.src = estudo.caminho;
    detalhe.alt = estudo.alt;
    document.querySelector("#titulo-detalhe").textContent = "Detalhe · " + estudo.nome;
    dialogo.showModal();
    ajustarZoom(true);
  });
  controleZoom.addEventListener("click", () => ajustarZoom(!visor.classList.contains("zoom")));
  visor.addEventListener("pointerdown", (evento) => {
    if (evento.pointerType !== "mouse" || !visor.classList.contains("zoom")) return;
    evento.preventDefault();
    arrasto = { x: evento.clientX + visor.scrollLeft, y: evento.clientY + visor.scrollTop };
    visor.setPointerCapture(evento.pointerId);
  });
  visor.addEventListener("pointermove", (evento) => {
    if (arrasto) visor.scrollTo(arrasto.x - evento.clientX, arrasto.y - evento.clientY);
  });
  visor.addEventListener("lostpointercapture", () => { arrasto = null; });
}

const dialogoAgendar = document.querySelector("#dialogo-agendar");
document.querySelector("#agendar-acao").addEventListener("click", (evento) => {
  evento.preventDefault();
  dialogoAgendar.showModal();
});

iniciarControleDeMovimento();
iniciarCinema();
iniciarSimulador();
iniciarArquivo();
