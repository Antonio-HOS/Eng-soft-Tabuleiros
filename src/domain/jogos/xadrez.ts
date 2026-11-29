import { algebraico, mesmaCasa } from "@/domain/coordenadas";
import { resolverEstrategiaXadrez, type EstrategiaXadrez } from "@/domain/estrategias/xadrez";
import { JogoDeTabuleiro } from "@/domain/jogo-de-tabuleiro";
import {
  aceita,
  recusa,
  type CasaVisual,
  type FimDeJogo,
  type Jogador,
  type Jogada,
  type Posicao,
  type ValidacaoJogada,
  type VisualGrade,
} from "@/domain/tipos";

export type TipoPeca = "peao" | "torre" | "cavalo" | "bispo" | "rainha" | "rei";

interface PecaXadrez {
  tipo: TipoPeca;
  jogadorId: string;
  jaMoveu: boolean;
}

type Casa = PecaXadrez | null;

const GLIFOS: Record<"brancas" | "pretas", Record<TipoPeca, string>> = {
  brancas: { rei: "♔", rainha: "♕", torre: "♖", bispo: "♗", cavalo: "♘", peao: "♙" },
  pretas: { rei: "♚", rainha: "♛", torre: "♜", bispo: "♝", cavalo: "♞", peao: "♟" },
};

const NOMES: Record<TipoPeca, string> = {
  rei: "Rei",
  rainha: "Rainha",
  torre: "Torre",
  bispo: "Bispo",
  cavalo: "Cavalo",
  peao: "Peão",
};

/**
 * Xadrez jogável, com as simplificações declaradas na estratégia clássica:
 * sem roque, sem en passant e com promoção automática para rainha.
 */
export class Xadrez extends JogoDeTabuleiro {
  private casas: Casa[][] = tabuleiroVazio();
  private readonly estrategia: EstrategiaXadrez;

  constructor(jogadores: Jogador[], variante = "classica", estrategia?: EstrategiaXadrez) {
    super(jogadores, variante);
    this.estrategia = estrategia ?? resolverEstrategiaXadrez(variante);
  }

  static posicionar(
    jogadores: Jogador[],
    pecas: { casa: string; tipo: TipoPeca; jogador: number }[],
    variante = "classica",
    indiceJogadorAtual = 0,
  ): Xadrez {
    const jogo = new Xadrez(jogadores, variante);
    jogo.casas = tabuleiroVazio();
    jogo.estadoDaPartida = "em_andamento";
    jogo.indiceJogadorAtual = indiceJogadorAtual;
    for (const peca of pecas) {
      const destino = deNotacao(peca.casa);
      const dono = jogadores[peca.jogador];
      if (!dono) throw new Error("Índice de jogador inválido ao montar o xadrez.");
      jogo.casas[destino.linha]![destino.coluna] = {
        tipo: peca.tipo,
        jogadorId: dono.id,
        jaMoveu: false,
      };
    }
    return jogo;
  }

  override tipoDoJogo() {
    return "xadrez" as const;
  }

  override validarJogada(jogada: Jogada): ValidacaoJogada {
    const origem = jogada.origem;
    const destino = jogada.destino;
    if (!origem || !destino) return recusa("Informe a casa de origem e a de destino.");
    if (!dentro(origem) || !dentro(destino)) return recusa("Casa fora do tabuleiro.");
    const peca = this.pecaEm(origem);
    if (!peca || peca.jogadorId !== jogada.jogadorId) return recusa("Escolha uma peça sua.");

    const pseudo = this.destinosDeMovimento(origem);
    const legais = this.filtrarXeque(origem, pseudo, jogada.jogadorId);
    if (legais.some((casa) => mesmaCasa(casa, destino))) return aceita();
    if (pseudo.some((casa) => mesmaCasa(casa, destino)) && this.estrategia.respeitarXeque) {
      return recusa("Esse movimento deixaria o rei em xeque.");
    }
    return recusa("Movimento inválido para essa peça.");
  }

  override verificarFimDeJogo(): FimDeJogo {
    const atual = this.getJogadorDaVez();
    const oponente = this.jogadores[(this.indiceJogadorAtual + 1) % this.jogadores.length];
    if (!oponente) return { acabou: false };

    if (!this.encontrarRei(oponente.id)) {
      return { acabou: true, vencedorId: atual.id, mensagem: "O rei foi capturado." };
    }
    if (!this.estrategia.respeitarXeque) return { acabou: false };

    const emXeque = this.reiEmXeque(oponente.id);
    const temLance = this.lancesLegais(oponente.id).length > 0;
    if (!temLance && emXeque) {
      return { acabou: true, vencedorId: atual.id, mensagem: "Xeque-mate." };
    }
    if (!temLance && !emXeque) {
      return { acabou: true, empate: true, mensagem: "Afogamento." };
    }
    return { acabou: false };
  }

  override obterVisual(): VisualGrade {
    const opcoes =
      this.estadoDaPartida === "em_andamento"
        ? this.lancesLegais(this.getJogadorDaVez().id).map(({ origem, destino }) => ({ origem, destino }))
        : [];
    return {
      kind: "grade",
      tamanho: 8,
      brancoEmbaixo: true,
      opcoes,
      casas: this.casas.map((linha) => linha.map((casa) => this.paraVisual(casa))),
    };
  }

  protected override prepararTabuleiro(): void {
    this.casas = tabuleiroVazio();
    const ordem: TipoPeca[] = ["torre", "cavalo", "bispo", "rainha", "rei", "bispo", "cavalo", "torre"];
    const brancas = this.jogadores[0];
    const pretas = this.jogadores[1];
    if (!brancas || !pretas) return;
    ordem.forEach((tipo, coluna) => {
      this.casas[0]![coluna] = { tipo, jogadorId: brancas.id, jaMoveu: false };
      this.casas[1]![coluna] = { tipo: "peao", jogadorId: brancas.id, jaMoveu: false };
      this.casas[6]![coluna] = { tipo: "peao", jogadorId: pretas.id, jaMoveu: false };
      this.casas[7]![coluna] = { tipo, jogadorId: pretas.id, jaMoveu: false };
    });
  }

  protected override aplicarJogada(jogada: Jogada): void {
    const origem = jogada.origem!;
    const destino = jogada.destino!;
    const peca = this.pecaEm(origem)!;
    const capturou = this.pecaEm(destino);
    this.executarMovimento(origem, destino);
    const movida = this.pecaEm(destino)!;
    const promocao = peca.tipo === "peao" && movida.tipo === "rainha" ? " e o peão virou rainha" : "";
    const verbo = capturou ? "capturou em" : "foi para";
    const jogador = this.jogadorPorId(peca.jogadorId);
    this.ultimaMensagem = `${jogador?.nome ?? "Jogador"}: ${NOMES[peca.tipo]} ${algebraico(origem)} ${verbo} ${algebraico(destino)}${promocao}.`;
  }

  protected override exportarEspecifico() {
    return {
      casas: this.casas.map((linha) => linha.map((casa) => (casa ? { ...casa } : null))),
    };
  }

  protected override hidratarEspecifico(dados: unknown): void {
    const casas = (dados as { casas?: Casa[][] } | null)?.casas;
    if (!casas) throw new Error("Estado do xadrez sem tabuleiro.");
    this.casas = casas.map((linha) => linha.map((casa) => (casa ? { ...casa } : null)));
  }

  private lancesLegais(jogadorId: string): { origem: Posicao; destino: Posicao }[] {
    const lances: { origem: Posicao; destino: Posicao }[] = [];
    for (const origem of this.listar(jogadorId)) {
      const destinos = this.filtrarXeque(origem, this.destinosDeMovimento(origem), jogadorId);
      for (const destino of destinos) lances.push({ origem, destino });
    }
    return lances;
  }

  private filtrarXeque(origem: Posicao, destinos: Posicao[], jogadorId: string): Posicao[] {
    if (!this.estrategia.respeitarXeque) return destinos;
    return destinos.filter((destino) => {
      const foto = this.snapshot();
      this.executarMovimento(origem, destino);
      const seguro = !this.reiEmXeque(jogadorId);
      this.casas = foto;
      return seguro;
    });
  }

  private destinosDeMovimento(origem: Posicao): Posicao[] {
    const peca = this.pecaEm(origem);
    if (!peca) return [];
    const destinos: Posicao[] = [];
    for (let linha = 0; linha < 8; linha += 1) {
      for (let coluna = 0; coluna < 8; coluna += 1) {
        const destino = { linha, coluna };
        if (mesmaCasa(origem, destino)) continue;
        if (peca.tipo === "peao") {
          if (this.avancoDePeao(origem, destino) || this.capturaDePeao(origem, destino)) destinos.push(destino);
          continue;
        }
        const alvo = this.pecaEm(destino);
        if (alvo?.jogadorId === peca.jogadorId) continue;
        if (this.ataca(origem, destino)) destinos.push(destino);
      }
    }
    return destinos;
  }

  private avancoDePeao(origem: Posicao, destino: Posicao): boolean {
    const peca = this.pecaEm(origem);
    if (!peca || peca.tipo !== "peao" || destino.coluna !== origem.coluna) return false;
    const direcao = this.direcao(peca.jogadorId);
    const umPasso = origem.linha + direcao;
    if (destino.linha === umPasso) return !this.pecaEm(destino);
    const linhaInicial = direcao === 1 ? 1 : 6;
    if (origem.linha === linhaInicial && !peca.jaMoveu && destino.linha === origem.linha + 2 * direcao) {
      return !this.pecaEm({ linha: umPasso, coluna: origem.coluna }) && !this.pecaEm(destino);
    }
    return false;
  }

  private capturaDePeao(origem: Posicao, destino: Posicao): boolean {
    const peca = this.pecaEm(origem);
    const alvo = this.pecaEm(destino);
    if (!peca || peca.tipo !== "peao" || !alvo || alvo.jogadorId === peca.jogadorId) return false;
    return destino.linha - origem.linha === this.direcao(peca.jogadorId) && Math.abs(destino.coluna - origem.coluna) === 1;
  }

  private ataca(origem: Posicao, destino: Posicao): boolean {
    const peca = this.pecaEm(origem);
    if (!peca || mesmaCasa(origem, destino)) return false;
    const dLinha = destino.linha - origem.linha;
    const dColuna = destino.coluna - origem.coluna;
    switch (peca.tipo) {
      case "peao":
        return dLinha === this.direcao(peca.jogadorId) && Math.abs(dColuna) === 1;
      case "cavalo":
        return (Math.abs(dLinha) === 2 && Math.abs(dColuna) === 1) || (Math.abs(dLinha) === 1 && Math.abs(dColuna) === 2);
      case "rei":
        return Math.max(Math.abs(dLinha), Math.abs(dColuna)) === 1;
      case "torre":
        return (dLinha === 0 || dColuna === 0) && this.caminhoLivre(origem, destino);
      case "bispo":
        return Math.abs(dLinha) === Math.abs(dColuna) && this.caminhoLivre(origem, destino);
      case "rainha":
        return (dLinha === 0 || dColuna === 0 || Math.abs(dLinha) === Math.abs(dColuna)) && this.caminhoLivre(origem, destino);
      default:
        return false;
    }
  }

  private caminhoLivre(origem: Posicao, destino: Posicao): boolean {
    const passoLinha = Math.sign(destino.linha - origem.linha);
    const passoColuna = Math.sign(destino.coluna - origem.coluna);
    let linha = origem.linha + passoLinha;
    let coluna = origem.coluna + passoColuna;
    while (linha !== destino.linha || coluna !== destino.coluna) {
      if (this.pecaEm({ linha, coluna })) return false;
      linha += passoLinha;
      coluna += passoColuna;
    }
    return true;
  }

  private reiEmXeque(jogadorId: string): boolean {
    const rei = this.encontrarRei(jogadorId);
    if (!rei) return true;
    for (let linha = 0; linha < 8; linha += 1) {
      for (let coluna = 0; coluna < 8; coluna += 1) {
        const peca = this.casas[linha]![coluna];
        if (peca && peca.jogadorId !== jogadorId && this.ataca({ linha, coluna }, rei)) return true;
      }
    }
    return false;
  }

  private executarMovimento(origem: Posicao, destino: Posicao): void {
    const peca = this.pecaEm(origem);
    if (!peca) return;
    let movida: PecaXadrez = { ...peca, jaMoveu: true };
    if (movida.tipo === "peao" && (destino.linha === 0 || destino.linha === 7)) {
      movida = { ...movida, tipo: "rainha" };
    }
    this.casas[destino.linha]![destino.coluna] = movida;
    this.casas[origem.linha]![origem.coluna] = null;
  }

  private encontrarRei(jogadorId: string): Posicao | null {
    for (const posicao of this.listar(jogadorId)) {
      if (this.pecaEm(posicao)?.tipo === "rei") return posicao;
    }
    return null;
  }

  private listar(jogadorId: string): Posicao[] {
    const posicoes: Posicao[] = [];
    this.casas.forEach((linha, linhaIndice) => {
      linha.forEach((casa, coluna) => {
        if (casa?.jogadorId === jogadorId) posicoes.push({ linha: linhaIndice, coluna });
      });
    });
    return posicoes;
  }

  private direcao(jogadorId: string): number {
    return this.jogadores[0]?.id === jogadorId ? 1 : -1;
  }

  private lado(jogadorId: string): "brancas" | "pretas" {
    return this.jogadores[0]?.id === jogadorId ? "brancas" : "pretas";
  }

  private pecaEm(posicao: Posicao): Casa {
    return this.casas[posicao.linha]?.[posicao.coluna] ?? null;
  }

  private snapshot(): Casa[][] {
    return this.casas.map((linha) => linha.map((casa) => (casa ? { ...casa } : null)));
  }

  private paraVisual(casa: Casa): CasaVisual | null {
    if (!casa) return null;
    const lado = this.lado(casa.jogadorId);
    return {
      jogadorId: casa.jogadorId,
      glifo: GLIFOS[lado][casa.tipo],
      cor: "#1a1612",
      texto: "#f7f3ea",
      rotulo: `${NOMES[casa.tipo]} ${lado}`,
    };
  }
}

function dentro(posicao: Posicao): boolean {
  return posicao.linha >= 0 && posicao.coluna >= 0 && posicao.linha < 8 && posicao.coluna < 8;
}

function tabuleiroVazio(): Casa[][] {
  return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}

function deNotacao(casa: string): Posicao {
  const coluna = "abcdefgh".indexOf(casa[0]?.toLowerCase() ?? "");
  const linha = Number(casa.slice(1)) - 1;
  if (coluna < 0 || linha < 0 || linha > 7) throw new Error(`Casa inválida: ${casa}`);
  return { linha, coluna };
}
