export const movimentoReduzido = new EventTarget();
movimentoReduzido.matches = false;

export function iniciarControleDeMovimento() {
  const botao = document.querySelector("#controle-movimento");
  try {
    movimentoReduzido.matches = localStorage.getItem("sorriso-movimento") === "reduzido";
  } catch {}
  function atualizar() {
    document.documentElement.dataset.movimento = movimentoReduzido.matches ? "reduzido" : "ligado";
    botao.textContent = movimentoReduzido.matches ? "Ativar movimento" : "Reduzir movimento";
  }
  botao.hidden = false;
  atualizar();
  botao.addEventListener("click", () => {
    movimentoReduzido.matches = !movimentoReduzido.matches;
    try {
      localStorage.setItem("sorriso-movimento", movimentoReduzido.matches ? "reduzido" : "ligado");
    } catch {}
    atualizar();
    window.scrollTo({ top: 0, behavior: "instant" });
    movimentoReduzido.dispatchEvent(new Event("change"));
  });
}

export const viewportMovel = matchMedia("(max-width: 700px)");
export const limitar = (valor, minimo = 0, maximo = 1) => Math.min(maximo, Math.max(minimo, valor));

export function carregarImagem(url) {
  const imagem = new Image();
  imagem.src = url;
  return imagem.decode().then(() => imagem);
}

export const estudos = [
  {
    nome: "Expressão",
    caminho: "assets/img/expressao.webp",
    alt: "Modelo sorri de perfil e olha para o lado, com a luz incidindo nas maçãs do rosto.",
    legenda: "O sorriso começa no olhar. Observe como as maçãs do rosto acompanham o gesto.",
  },
  {
    nome: "Contorno",
    caminho: "assets/img/sorriso.webp",
    alt: "Detalhe do sorriso da modelo, mostrando a curva dos incisivos junto ao lábio inferior.",
    legenda: "A curva dos incisivos encontra a linha do lábio inferior.",
  },
  {
    nome: "Translucidez",
    caminho: "assets/img/faceta.webp",
    alt: "Faceta de porcelana isolada, com a luz atravessando sua borda fina.",
    legenda: "A luz atravessa a borda mais fina da porcelana.",
  },
];
