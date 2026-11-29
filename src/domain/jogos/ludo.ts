import { DadoSequencial, resolverEstrategiaLudo, type EstrategiaLudo } from "@/domain/estrategias/ludo";
import { JogoDeTabuleiro } from "@/domain/jogo-de-tabuleiro";
import {
  aceita,
  recusa,
  type FimDeJogo,
  type Jogador,
  type Jogada,
  type ValidacaoJogada,
  type VisualLudo,
  type ZonaLudo,
} from "@/domain/tipos";

export const TAMANHO_TRILHA = 24;
export const TAMANHO_RETA = 4;
export const CASAS_SEGURAS = [0, 6, 12, 18];

export interface PeaoLudo {
  id: string;
  jogadorId: string;
  indice: number;
  zona: ZonaLudo;
  passo: number;
}

interface DestinoPeao {
  zona: ZonaLudo;
  passo: number;
}

/**
 * Ludo reduzido a uma trilha de 24 casas e uma reta final de 4.
 * Cada jogador tem quatro peões. O 6 tira um peão da base.
 * Casas 0, 6, 12 e 18, além da largada de cada jogador, são seguras.
 */
export class Ludo extends JogoDeTabuleiro {
  private peoes: PeaoLudo[] = [];
  private fase: "rolagem" | "movimento" = "rolagem";
  private ultimoDado: number | null = null;
  private repetirTurno = false;
  private readonly estrategia: EstrategiaLudo;

  constructor(jogadores: Jogador[], variante = "classica", estrategia?: EstrategiaLudo) {
    super(jogadores, variante);
    this.estrategia = estrategia ?? resolverEstrategiaLudo(variante);
  }

  static posicionar(
    jogadores: Jogador[],
    peoes: PeaoLudo[],
    opcoes?: {
      variante?: string;
      estrategia?: EstrategiaLudo;
      fase?: "rolagem" | "movimento";
      ultimoDado?: number | null;
      indiceJogadorAtual?: number;
    },
  ): Ludo {
    const jogo = new Ludo(jogadores, opcoes?.variante ?? "classica", opcoes?.estrategia ?? new DadoSequencial([1]));
    jogo.peoes = peoes.map((peao) => ({ ...peao }));
    jogo.fase = opcoes?.fase ?? "rolagem";
    jogo.ultimoDado = opcoes?.ultimoDado ?? null;
    jogo.indiceJogadorAtual = opcoes?.indiceJogadorAtual ?? 0;
    jogo.estadoDaPartida = "em_andamento";
    return jogo;
  }

  override tipoDoJogo() {
    return "ludo" as const;
  }

  override validarJogada(jogada: Jogada): ValidacaoJogada {
    if (jogada.acao === "rolar") {
      if (this.fase !== "rolagem") return recusa("Já existe um dado em aberto. Escolha um peão.");
      if (jogada.dado !== undefined && !dadoValido(jogada.dado)) {
        return recusa("O dado deve ser um inteiro de 1 a 6.");
      }
      return aceita();
    }

    if (jogada.acao !== "mover") return recusa("No Ludo, informe a ação rolar ou mover.");
    if (this.fase !== "movimento" || this.ultimoDado === null) {
      return recusa("Role o dado antes de mover um peão.");
    }
    if (!jogada.pecaId) return recusa("Escolha qual peão vai andar.");
    const peao = this.peoes.find((item) => item.id === jogada.pecaId);
    if (!peao || peao.jogadorId !== jogada.jogadorId) return recusa("Escolha um peão seu.");
    if (!this.podeMover(peao, this.ultimoDado)) return recusa("Esse peão não pode andar com o dado atual.");
    return aceita();
  }

  override verificarFimDeJogo(): FimDeJogo {
    for (const jogador of this.jogadores) {
      const seus = this.peoes.filter((peao) => peao.jogadorId === jogador.id);
      if (seus.length === 4 && seus.every((peao) => peao.zona === "concluido")) {
        return {
          acabou: true,
          vencedorId: jogador.id,
          mensagem: `${jogador.nome} levou os quatro peões até a chegada.`,
        };
      }
    }
    return { acabou: false };
  }

  override obterVisual(): VisualLudo {
    const jogador = this.getJogadorDaVez();
    const opcoes =
      this.estadoDaPartida === "em_andamento" && this.fase === "movimento" && this.ultimoDado !== null
        ? this.peoesJogaveis(jogador.id, this.ultimoDado).map((peao) => ({ pecaId: peao.id }))
        : [];

    return {
      kind: "ludo",
      fase: this.fase,
      ultimoDado: this.ultimoDado,
      tamanhoTrilha: TAMANHO_TRILHA,
      casasSeguras: [...CASAS_SEGURAS],
      largadas: this.jogadores.map((item, indice) => ({
        absoluto: this.deslocamento(indice),
        jogadorId: item.id,
        cor: item.cor,
      })),
      opcoes,
      peoes: this.peoes.map((peao) => {
        const dono = this.jogadorPorId(peao.jogadorId);
        return {
          ...peao,
          casaAbsoluta: peao.zona === "trilha" ? this.casaAbsoluta(peao) : null,
          cor: dono?.cor ?? "#111111",
          texto: dono?.texto ?? "#ffffff",
        };
      }),
    };
  }

  protected override prepararTabuleiro(): void {
    this.peoes = this.jogadores.flatMap((jogador) =>
      [0, 1, 2, 3].map((indice) => ({
        id: `${jogador.id}:peao:${indice}`,
        jogadorId: jogador.id,
        indice,
        zona: "base" as const,
        passo: 0,
      })),
    );
    this.fase = "rolagem";
    this.ultimoDado = null;
    this.repetirTurno = false;
  }

  protected override aplicarJogada(jogada: Jogada): void {
    const jogador = this.jogadorPorId(jogada.jogadorId);
    const nome = jogador?.nome ?? "Jogador";

    if (jogada.acao === "rolar") {
      const dado = jogada.dado ?? this.estrategia.rolar();
      this.ultimoDado = dado;
      const opcoes = this.peoesJogaveis(jogada.jogadorId, dado);
      if (opcoes.length === 0) {
        this.fase = "rolagem";
        this.repetirTurno = false;
        this.ultimaMensagem = `${nome} rolou ${dado}, mas nenhum peão pode se mover.`;
        return;
      }
      this.fase = "movimento";
      this.repetirTurno = true;
      this.ultimaMensagem = `${nome} rolou ${dado}.`;
      return;
    }

    const peao = this.peoes.find((item) => item.id === jogada.pecaId)!;
    const dado = this.ultimoDado ?? 0;
    const relato = this.moverPeao(peao, dado);
    const extra = dado === 6 && this.estrategia.turnoExtraNoSeis;
    this.fase = "rolagem";
    this.repetirTurno = extra;
    this.ultimaMensagem = extra
      ? `${nome} ${relato} com o dado ${dado} e joga de novo.`
      : `${nome} ${relato} com o dado ${dado}.`;
  }

  protected override manterTurno(): boolean {
    return this.repetirTurno;
  }

  protected override exportarEspecifico() {
    return {
      peoes: this.peoes.map((peao) => ({ ...peao })),
      fase: this.fase,
      ultimoDado: this.ultimoDado,
    };
  }

  protected override hidratarEspecifico(dados: unknown): void {
    const estado = dados as { peoes?: PeaoLudo[]; fase?: "rolagem" | "movimento"; ultimoDado?: number | null };
    if (!estado?.peoes) throw new Error("Estado do ludo sem peões.");
    this.peoes = estado.peoes.map((peao) => ({ ...peao }));
    this.fase = estado.fase ?? "rolagem";
    this.ultimoDado = estado.ultimoDado ?? null;
    this.repetirTurno = false;
  }

  private moverPeao(peao: PeaoLudo, dado: number): string {
    const origem = peao.zona;
    const destino = this.calcularDestino(peao, dado)!;
    const capturas =
      destino.zona === "trilha" ? this.capturar(peao.jogadorId, this.absoluto(peao.jogadorId, destino.passo)) : 0;
    peao.zona = destino.zona;
    peao.passo = destino.passo;
    const numero = peao.indice + 1;
    if (origem === "base") return `tirou o peão ${numero} da base`;
    if (capturas > 0) return `avançou o peão ${numero} e capturou`;
    if (destino.zona === "concluido") return `levou o peão ${numero} à chegada`;
    if (destino.zona === "reta") return `avançou o peão ${numero} na reta final`;
    return `avançou o peão ${numero}`;
  }

  private capturar(jogadorId: string, absoluto: number): number {
    if (!this.estrategia.captura || this.segura(absoluto)) return 0;
    let quantidade = 0;
    for (const outro of this.peoes) {
      if (outro.jogadorId === jogadorId || outro.zona !== "trilha") continue;
      if (this.casaAbsoluta(outro) === absoluto) {
        outro.zona = "base";
        outro.passo = 0;
        quantidade += 1;
      }
    }
    return quantidade;
  }

  private podeMover(peao: PeaoLudo, dado: number): boolean {
    const destino = this.calcularDestino(peao, dado);
    if (!destino) return false;
    if (destino.zona === "trilha") {
      const absoluto = this.absoluto(peao.jogadorId, destino.passo);
      if (this.ocupadaPeloProprio(peao, absoluto)) return false;
      if (this.bloqueadaPorAdversario(peao, absoluto)) return false;
    }
    if (destino.zona === "reta" && this.retaOcupada(peao, destino.passo)) return false;
    return true;
  }

  private peoesJogaveis(jogadorId: string, dado: number): PeaoLudo[] {
    return this.peoes.filter((peao) => peao.jogadorId === jogadorId && this.podeMover(peao, dado));
  }

  private calcularDestino(peao: PeaoLudo, dado: number): DestinoPeao | null {
    if (peao.zona === "concluido") return null;
    if (peao.zona === "base") return dado === 6 ? { zona: "trilha", passo: 0 } : null;
    if (peao.zona === "trilha") {
      const excesso = peao.passo + dado - TAMANHO_TRILHA;
      if (excesso < 0) return { zona: "trilha", passo: peao.passo + dado };
      if (excesso < TAMANHO_RETA) return { zona: "reta", passo: excesso };
      if (excesso === TAMANHO_RETA) return { zona: "concluido", passo: 0 };
      return null;
    }
    const avanco = peao.passo + dado;
    if (avanco < TAMANHO_RETA) return { zona: "reta", passo: avanco };
    if (avanco === TAMANHO_RETA) return { zona: "concluido", passo: 0 };
    return null;
  }

  private ocupadaPeloProprio(peao: PeaoLudo, absoluto: number): boolean {
    return this.peoes.some(
      (outro) =>
        outro.id !== peao.id &&
        outro.jogadorId === peao.jogadorId &&
        outro.zona === "trilha" &&
        this.casaAbsoluta(outro) === absoluto,
    );
  }

  private bloqueadaPorAdversario(peao: PeaoLudo, absoluto: number): boolean {
    if (this.segura(absoluto) || this.estrategia.captura) return false;
    return this.peoes.some(
      (outro) => outro.jogadorId !== peao.jogadorId && outro.zona === "trilha" && this.casaAbsoluta(outro) === absoluto,
    );
  }

  private retaOcupada(peao: PeaoLudo, passo: number): boolean {
    return this.peoes.some(
      (outro) => outro.id !== peao.id && outro.jogadorId === peao.jogadorId && outro.zona === "reta" && outro.passo === passo,
    );
  }

  private segura(absoluto: number): boolean {
    if (CASAS_SEGURAS.includes(absoluto)) return true;
    return this.jogadores.some((_, indice) => this.deslocamento(indice) === absoluto);
  }

  private casaAbsoluta(peao: PeaoLudo): number {
    return this.absoluto(peao.jogadorId, peao.passo);
  }

  private absoluto(jogadorId: string, passo: number): number {
    const indice = this.jogadores.findIndex((jogador) => jogador.id === jogadorId);
    return (this.deslocamento(indice) + passo) % TAMANHO_TRILHA;
  }

  private deslocamento(indice: number): number {
    return indice * (TAMANHO_TRILHA / this.jogadores.length);
  }
}

function dadoValido(dado: number): boolean {
  return Number.isInteger(dado) && dado >= 1 && dado <= 6;
}
