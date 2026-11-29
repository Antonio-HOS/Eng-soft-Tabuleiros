import type {
  EstadoDaPartida,
  EstadoSerializado,
  FimDeJogo,
  Jogador,
  Jogada,
  ResultadoJogada,
  TipoJogo,
  ValidacaoJogada,
  VisualJogo,
} from "@/domain/tipos";

/**
 * Generalização dos jogos de tabuleiro descrita no relatório.
 *
 * A classe conhece o que toda partida oferece (jogadores, estado e o fluxo
 * de uma jogada) e deixa as regras específicas para as especializações.
 *
 * `realizarJogada` é um Template Method: a ordem do algoritmo é fixa e os
 * passos variáveis (`validarJogada`, `aplicarJogada`, `verificarFimDeJogo`
 * e o gancho `manterTurno`) ficam nas subclasses.
 */
export abstract class JogoDeTabuleiro {
  protected jogadores: Jogador[];
  protected estadoDaPartida: EstadoDaPartida = "em_andamento";
  protected indiceJogadorAtual = 0;
  protected vencedorId: string | null = null;
  protected variante: string;
  protected ultimaMensagem = "Jogada realizada.";

  constructor(jogadores: Jogador[], variante: string) {
    this.jogadores = jogadores.map((jogador) => ({ ...jogador }));
    this.variante = variante;
  }

  abstract tipoDoJogo(): TipoJogo;

  getJogadores(): Jogador[] {
    return this.jogadores.map((jogador) => ({ ...jogador }));
  }

  getEstadoDaPartida(): EstadoDaPartida {
    return this.estadoDaPartida;
  }

  getVariante(): string {
    return this.variante;
  }

  getVencedorId(): string | null {
    return this.vencedorId;
  }

  getJogadorDaVez(): Jogador {
    const jogador = this.jogadores[this.indiceJogadorAtual];
    if (!jogador) {
      throw new Error("A partida não tem jogador da vez.");
    }
    return { ...jogador };
  }

  iniciarPartida(): void {
    this.estadoDaPartida = "em_andamento";
    this.indiceJogadorAtual = 0;
    this.vencedorId = null;
    this.ultimaMensagem = "Partida iniciada.";
    this.prepararTabuleiro();
  }

  realizarJogada(jogada: Jogada): ResultadoJogada {
    if (this.estadoDaPartida !== "em_andamento") {
      return this.resultado(false, "A partida já foi encerrada.");
    }

    if (jogada.jogadorId !== this.getJogadorDaVez().id) {
      return this.resultado(false, "Não é o turno deste jogador.");
    }

    const validacao = this.validarJogada(jogada);
    if (!validacao.valida) {
      return this.resultado(false, validacao.mensagem);
    }

    this.aplicarJogada(jogada);
    const fim = this.verificarFimDeJogo();
    if (fim.acabou) {
      this.estadoDaPartida = fim.empate ? "empate" : "finalizada";
      this.vencedorId = fim.empate ? null : (fim.vencedorId ?? null);
      const desfecho = fim.mensagem ?? (fim.empate ? "Empate." : "Fim de jogo.");
      return this.resultado(true, `${this.mensagemJogadaAceita()} ${desfecho}`.trim());
    }

    if (!this.manterTurno()) {
      this.avancarTurno();
    }

    return this.resultado(true, this.mensagemJogadaAceita());
  }

  abstract validarJogada(jogada: Jogada): ValidacaoJogada;
  abstract verificarFimDeJogo(): FimDeJogo;
  abstract obterVisual(): VisualJogo;

  exportarEstado(): EstadoSerializado {
    return {
      tipo: this.tipoDoJogo(),
      variante: this.variante,
      jogadores: this.getJogadores(),
      estadoDaPartida: this.estadoDaPartida,
      indiceJogadorAtual: this.indiceJogadorAtual,
      vencedorId: this.vencedorId,
      especifico: this.exportarEspecifico(),
    };
  }

  hidratar(estado: EstadoSerializado): void {
    if (estado.tipo !== this.tipoDoJogo()) {
      throw new Error("Estado incompatível com este jogo.");
    }
    this.jogadores = estado.jogadores.map((jogador) => ({ ...jogador }));
    this.variante = estado.variante;
    this.estadoDaPartida = estado.estadoDaPartida;
    this.indiceJogadorAtual = estado.indiceJogadorAtual;
    this.vencedorId = estado.vencedorId;
    this.hidratarEspecifico(estado.especifico);
  }

  protected abstract prepararTabuleiro(): void;
  protected abstract aplicarJogada(jogada: Jogada): void;
  protected abstract exportarEspecifico(): unknown;
  protected abstract hidratarEspecifico(dados: unknown): void;

  /** Gancho do Template Method. Ludo e damas o usam para não trocar o turno. */
  protected manterTurno(): boolean {
    return false;
  }

  protected mensagemJogadaAceita(): string {
    return this.ultimaMensagem;
  }

  protected avancarTurno(): void {
    this.indiceJogadorAtual = (this.indiceJogadorAtual + 1) % this.jogadores.length;
  }

  protected jogadorPorId(id: string): Jogador | undefined {
    return this.jogadores.find((jogador) => jogador.id === id);
  }

  protected resultado(valida: boolean, mensagem: string): ResultadoJogada {
    return {
      valida,
      mensagem,
      estadoDaPartida: this.estadoDaPartida,
      vencedorId: this.vencedorId,
      jogadorDaVezId: this.getJogadorDaVez().id,
    };
  }
}
