import { ErroDeRegra } from "@/domain/erros";
import { JogoDeTabuleiro } from "@/domain/jogo-de-tabuleiro";
import { Damas } from "@/domain/jogos/damas";
import { JogoDaVelha } from "@/domain/jogos/jogo-da-velha";
import { Ludo } from "@/domain/jogos/ludo";
import { Xadrez } from "@/domain/jogos/xadrez";
import type { EstadoSerializado, Jogador, TipoJogo } from "@/domain/tipos";

/**
 * Factory Method: a criação da partida passa por `criarPartida`,
 * e cada subclasse decide qual jogo concreto instanciar.
 * Quem pede a partida não dá `new` em Xadrez, Damas, Ludo ou JogoDaVelha.
 */
export abstract class FabricaDeJogos {
  abstract readonly tipo: TipoJogo;

  criarPartida(jogadores: Jogador[], variante = "classica"): JogoDeTabuleiro {
    this.validar(jogadores, variante);
    const jogo = this.instanciarJogo(jogadores, variante);
    jogo.iniciarPartida();
    return jogo;
  }

  reidratar(estado: EstadoSerializado): JogoDeTabuleiro {
    const jogo = this.instanciarJogo(estado.jogadores, estado.variante);
    jogo.hidratar(estado);
    return jogo;
  }

  abstract minimo(): number;
  abstract maximo(): number;
  abstract variantes(): { id: string; nome: string; descricao: string }[];

  protected abstract instanciarJogo(jogadores: Jogador[], variante: string): JogoDeTabuleiro;

  protected validar(jogadores: Jogador[], variante: string): void {
    if (jogadores.length < this.minimo() || jogadores.length > this.maximo()) {
      throw new ErroDeRegra(
        `${this.tipo} exige entre ${this.minimo()} e ${this.maximo()} jogadores.`,
      );
    }
    if (new Set(jogadores.map((jogador) => jogador.id)).size !== jogadores.length) {
      throw new ErroDeRegra("Há jogadores repetidos na partida.");
    }
    if (!this.variantes().some((item) => item.id === variante)) {
      throw new ErroDeRegra(`A variante "${variante}" não existe para ${this.tipo}.`);
    }
  }
}

export class FabricaJogoDaVelha extends FabricaDeJogos {
  readonly tipo = "jogo-da-velha" as const;
  override minimo() { return 2; }
  override maximo() { return 2; }
  override variantes() {
    return [
      { id: "classica", nome: "Clássica", descricao: "Quem fecha linha, coluna ou diagonal vence." },
      { id: "invertida", nome: "Invertida", descricao: "Quem fecha uma linha perde (misère)." },
    ];
  }
  protected override instanciarJogo(jogadores: Jogador[], variante: string) {
    return new JogoDaVelha(jogadores, variante);
  }
}

export class FabricaXadrez extends FabricaDeJogos {
  readonly tipo = "xadrez" as const;
  override minimo() { return 2; }
  override maximo() { return 2; }
  override variantes() {
    return [
      { id: "classica", nome: "Clássica", descricao: "Xeque, xeque-mate e afogamento, sem roque nem en passant." },
      { id: "captura-do-rei", nome: "Captura do rei", descricao: "O xeque não vale. Capturar o rei vence." },
    ];
  }
  protected override instanciarJogo(jogadores: Jogador[], variante: string) {
    return new Xadrez(jogadores, variante);
  }
}

export class FabricaDamas extends FabricaDeJogos {
  readonly tipo = "damas" as const;
  override minimo() { return 2; }
  override maximo() { return 2; }
  override variantes() {
    return [
      { id: "classica", nome: "Clássica", descricao: "Captura obrigatória e cadeia com a mesma peça." },
      { id: "captura-opcional", nome: "Captura opcional", descricao: "A peça pode ignorar uma captura." },
    ];
  }
  protected override instanciarJogo(jogadores: Jogador[], variante: string) {
    return new Damas(jogadores, variante);
  }
}

export class FabricaLudo extends FabricaDeJogos {
  readonly tipo = "ludo" as const;
  override minimo() { return 2; }
  override maximo() { return 4; }
  override variantes() {
    return [
      { id: "classica", nome: "Clássica", descricao: "Captura e turno extra ao tirar 6." },
      { id: "sem-captura", nome: "Sem captura", descricao: "Os peões não se expulsam." },
      { id: "sem-turno-extra", nome: "Sem turno extra", descricao: "Tirar 6 não dá outra jogada." },
    ];
  }
  protected override instanciarJogo(jogadores: Jogador[], variante: string) {
    return new Ludo(jogadores, variante);
  }
}

/** Escolhe a fábrica pelo tipo. Incluir um jogo novo é registrar outra fábrica. */
export class RegistroDeFabricas {
  private readonly fabricas = new Map<TipoJogo, FabricaDeJogos>();

  constructor(fabricas: FabricaDeJogos[]) {
    for (const fabrica of fabricas) this.fabricas.set(fabrica.tipo, fabrica);
  }

  obter(tipo: string): FabricaDeJogos {
    const fabrica = this.fabricas.get(tipo as TipoJogo);
    if (!fabrica) throw new ErroDeRegra(`O jogo "${tipo}" não está registrado.`);
    return fabrica;
  }

  criar(tipo: string, jogadores: Jogador[], variante?: string): JogoDeTabuleiro {
    return this.obter(tipo).criarPartida(jogadores, variante);
  }

  reidratar(estado: EstadoSerializado): JogoDeTabuleiro {
    return this.obter(estado.tipo).reidratar(estado);
  }

  listar(): FabricaDeJogos[] {
    return [...this.fabricas.values()];
  }
}

export const registroPadrao = new RegistroDeFabricas([
  new FabricaJogoDaVelha(),
  new FabricaXadrez(),
  new FabricaDamas(),
  new FabricaLudo(),
]);
