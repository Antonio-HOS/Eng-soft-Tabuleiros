import { algebraico, mesmaCasa } from "@/domain/coordenadas";
import { resolverEstrategiaDamas, type EstrategiaDamas } from "@/domain/estrategias/damas";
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

interface PecaDama {
  jogadorId: string;
  dama: boolean;
}

type Casa = PecaDama | null;
type Lance = { origem: Posicao; destino: Posicao; captura: boolean };

/**
 * Damas simplificadas de tabuleiro 8×8.
 * Peças comuns andam uma casa na diagonal para a frente.
 * A captura vale para a frente e para trás, em salto de uma casa.
 * A dama anda uma casa em qualquer diagonal: não é a dama voadora.
 */
export class Damas extends JogoDeTabuleiro {
  private casas: Casa[][] = tabuleiroVazio();
  private pecaEmCadeia: Posicao | null = null;
  private readonly estrategia: EstrategiaDamas;

  constructor(jogadores: Jogador[], variante = "classica", estrategia?: EstrategiaDamas) {
    super(jogadores, variante);
    this.estrategia = estrategia ?? resolverEstrategiaDamas(variante);
  }

  static posicionar(
    jogadores: Jogador[],
    pecas: { casa: Posicao; jogador: number; dama?: boolean }[],
    variante = "classica",
  ): Damas {
    const jogo = new Damas(jogadores, variante);
    jogo.casas = tabuleiroVazio();
    jogo.estadoDaPartida = "em_andamento";
    jogo.pecaEmCadeia = null;
    for (const peca of pecas) {
      const dono = jogadores[peca.jogador];
      if (!dono) throw new Error("Índice de jogador inválido ao montar as damas.");
      jogo.casas[peca.casa.linha]![peca.casa.coluna] = { jogadorId: dono.id, dama: Boolean(peca.dama) };
    }
    return jogo;
  }

  override tipoDoJogo() {
    return "damas" as const;
  }

  override validarJogada(jogada: Jogada): ValidacaoJogada {
    const origem = jogada.origem;
    const destino = jogada.destino;
    if (!origem || !destino) return recusa("Informe a casa de origem e a de destino.");
    if (!casaEscura(origem) || !casaEscura(destino)) return recusa("As damas só andam nas casas escuras.");

    const peca = this.pecaEm(origem);
    if (!peca || peca.jogadorId !== jogada.jogadorId) return recusa("Escolha uma peça sua.");
    if (this.pecaEmCadeia && !mesmaCasa(this.pecaEmCadeia, origem)) {
      return recusa("Continue a captura com a mesma peça.");
    }

    const candidatos = this.lancesDoJogador(jogada.jogadorId).filter((lance) => mesmaCasa(lance.origem, origem));
    if (candidatos.some((lance) => mesmaCasa(lance.destino, destino))) return aceita();

    if (this.pecaEmCadeia) return recusa("Durante a cadeia, só vale outra captura com a mesma peça.");
    if (this.estrategia.capturaObrigatoria && this.existeCaptura(jogada.jogadorId) && this.ehSimples(origem, destino, peca)) {
      return recusa("A captura é obrigatória nesta variante.");
    }
    return recusa("Movimento inválido para esta peça.");
  }

  override verificarFimDeJogo(): FimDeJogo {
    const atual = this.getJogadorDaVez();
    const oponente = this.jogadores[(this.indiceJogadorAtual + 1) % this.jogadores.length];
    if (!oponente) return { acabou: false };
    if (this.listar(oponente.id).length === 0) {
      return { acabou: true, vencedorId: atual.id, mensagem: `${atual.nome} capturou a última peça.` };
    }
    if (this.pecaEmCadeia) return { acabou: false };
    if (this.lancesDoJogador(oponente.id).length === 0) {
      return { acabou: true, vencedorId: atual.id, mensagem: `${oponente.nome} ficou sem movimentos.` };
    }
    return { acabou: false };
  }

  override obterVisual(): VisualGrade {
    const opcoes = this.estadoDaPartida === "em_andamento" ? this.lancesDoJogador(this.getJogadorDaVez().id) : [];
    return {
      kind: "grade",
      tamanho: 8,
      brancoEmbaixo: true,
      opcoes: opcoes.map(({ origem, destino }) => ({ origem, destino })),
      casas: this.casas.map((linha) => linha.map((casa) => this.paraVisual(casa))),
    };
  }

  protected override prepararTabuleiro(): void {
    this.casas = tabuleiroVazio();
    this.pecaEmCadeia = null;
    for (let linha = 0; linha < 8; linha += 1) {
      for (let coluna = 0; coluna < 8; coluna += 1) {
        if (!casaEscura({ linha, coluna })) continue;
        const dono = linha <= 2 ? this.jogadores[0] : linha >= 5 ? this.jogadores[1] : undefined;
        if (dono) this.casas[linha]![coluna] = { jogadorId: dono.id, dama: false };
      }
    }
  }

  protected override aplicarJogada(jogada: Jogada): void {
    const origem = jogada.origem!;
    const destino = jogada.destino!;
    const peca = this.pecaEm(origem)!;
    const salto = this.salto(origem, destino);
    if (salto) {
      this.casas[salto.linha]![salto.coluna] = null;
    }
    const promovida = this.promover({ ...peca }, destino, peca.jogadorId);
    this.casas[destino.linha]![destino.coluna] = promovida;
    this.casas[origem.linha]![origem.coluna] = null;

    const podeContinuar =
      Boolean(salto) && this.estrategia.capturaObrigatoria && this.destinosCaptura(destino).length > 0;
    this.pecaEmCadeia = podeContinuar ? destino : null;

    const jogador = this.jogadorPorId(peca.jogadorId);
    const verbo = salto ? "capturou" : promovida.dama && !peca.dama ? "promoveu a dama" : "andou";
    this.ultimaMensagem = `${jogador?.nome ?? "Jogador"} ${verbo} de ${algebraico(origem)} para ${algebraico(destino)}.`;
  }

  protected override manterTurno(): boolean {
    return this.pecaEmCadeia !== null;
  }

  protected override exportarEspecifico() {
    return {
      casas: this.casas.map((linha) => linha.map((casa) => (casa ? { ...casa } : null))),
      pecaEmCadeia: this.pecaEmCadeia ? { ...this.pecaEmCadeia } : null,
    };
  }

  protected override hidratarEspecifico(dados: unknown): void {
    const estado = dados as { casas?: Casa[][]; pecaEmCadeia?: Posicao | null };
    if (!estado?.casas) throw new Error("Estado das damas sem tabuleiro.");
    this.casas = estado.casas.map((linha) => linha.map((casa) => (casa ? { ...casa } : null)));
    this.pecaEmCadeia = estado.pecaEmCadeia ? { ...estado.pecaEmCadeia } : null;
  }

  private lancesDoJogador(jogadorId: string): Lance[] {
    if (this.pecaEmCadeia && this.pecaEm(this.pecaEmCadeia)?.jogadorId === jogadorId) {
      return this.destinosCaptura(this.pecaEmCadeia).map((destino) => ({
        origem: { ...this.pecaEmCadeia! },
        destino,
        captura: true,
      }));
    }

    const capturas: Lance[] = [];
    const simples: Lance[] = [];
    for (const origem of this.listar(jogadorId)) {
      for (const destino of this.destinosCaptura(origem)) capturas.push({ origem, destino, captura: true });
      for (const destino of this.destinosSimples(origem)) simples.push({ origem, destino, captura: false });
    }
    if (this.estrategia.capturaObrigatoria && capturas.length > 0) return capturas;
    return [...capturas, ...simples];
  }

  private destinosSimples(origem: Posicao): Posicao[] {
    const peca = this.pecaEm(origem);
    if (!peca) return [];
    const sentido = this.sentido(peca.jogadorId);
    const deslocamentos = peca.dama
      ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
      : [[sentido, 1], [sentido, -1]];
    return deslocamentos
      .map(([linha, coluna]) => ({ linha: origem.linha + linha, coluna: origem.coluna + coluna }))
      .filter((destino) => this.dentro(destino) && !this.pecaEm(destino));
  }

  private destinosCaptura(origem: Posicao): Posicao[] {
    return [
      [2, 2],
      [2, -2],
      [-2, 2],
      [-2, -2],
    ]
      .map(([linha, coluna]) => ({ linha: origem.linha + linha, coluna: origem.coluna + coluna }))
      .filter((destino) => this.ehCaptura(origem, destino));
  }

  private ehSimples(origem: Posicao, destino: Posicao, peca: PecaDama): boolean {
    return this.destinosSimplesDe(origem, peca).some((casa) => mesmaCasa(casa, destino));
  }

  private destinosSimplesDe(origem: Posicao, peca: PecaDama): Posicao[] {
    const sentido = this.sentido(peca.jogadorId);
    const deslocamentos = peca.dama
      ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
      : [[sentido, 1], [sentido, -1]];
    return deslocamentos
      .map(([linha, coluna]) => ({ linha: origem.linha + linha, coluna: origem.coluna + coluna }))
      .filter((destino) => this.dentro(destino) && !this.pecaEm(destino));
  }

  private ehCaptura(origem: Posicao, destino: Posicao): boolean {
    const peca = this.pecaEm(origem);
    const meio = this.salto(origem, destino);
    if (!peca || !meio || !this.dentro(destino)) return false;
    if (this.pecaEm(destino)) return false;
    const capturada = this.pecaEm(meio);
    return Boolean(capturada && capturada.jogadorId !== peca.jogadorId);
  }

  private existeCaptura(jogadorId: string): boolean {
    return this.listar(jogadorId).some((origem) => this.destinosCaptura(origem).length > 0);
  }

  private salto(origem: Posicao, destino: Posicao): Posicao | null {
    const dLinha = destino.linha - origem.linha;
    const dColuna = destino.coluna - origem.coluna;
    if (Math.abs(dLinha) !== 2 || Math.abs(dColuna) !== 2) return null;
    return { linha: origem.linha + dLinha / 2, coluna: origem.coluna + dColuna / 2 };
  }

  private promover(peca: PecaDama, destino: Posicao, jogadorId: string): PecaDama {
    const ultima = this.jogadores[0]?.id === jogadorId ? 7 : 0;
    if (!peca.dama && destino.linha === ultima) return { ...peca, dama: true };
    return peca;
  }

  private sentido(jogadorId: string): number {
    return this.jogadores[0]?.id === jogadorId ? 1 : -1;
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

  private pecaEm(posicao: Posicao): Casa {
    return this.casas[posicao.linha]?.[posicao.coluna] ?? null;
  }

  private dentro(posicao: Posicao): boolean {
    return posicao.linha >= 0 && posicao.coluna >= 0 && posicao.linha < 8 && posicao.coluna < 8 && casaEscura(posicao);
  }

  private paraVisual(casa: Casa): CasaVisual | null {
    if (!casa) return null;
    const jogador = this.jogadorPorId(casa.jogadorId);
    return {
      jogadorId: casa.jogadorId,
      glifo: casa.dama ? "♛" : "●",
      cor: jogador?.cor ?? "#111111",
      texto: jogador?.texto ?? "#ffffff",
      rotulo: casa.dama ? "Dama" : "Pedra",
    };
  }
}

function casaEscura(posicao: Posicao): boolean {
  return (posicao.linha + posicao.coluna) % 2 === 0;
}

function tabuleiroVazio(): Casa[][] {
  return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}
