import { ErroDeRegra } from "@/domain/erros";

/**
 * Strategy do Ludo: dados, captura e turno extra são políticas
 * substituíveis. Os testes injetam um dado com resultados marcados.
 */
export interface EstrategiaLudo {
  readonly nome: string;
  readonly descricao: string;
  readonly captura: boolean;
  readonly turnoExtraNoSeis: boolean;
  rolar(): number;
}

export class RegrasDeLudo implements EstrategiaLudo {
  constructor(
    readonly nome: string,
    readonly descricao: string,
    readonly captura: boolean,
    readonly turnoExtraNoSeis: boolean,
    private readonly gerar: () => number = dadoAleatorio,
  ) {}

  rolar(): number {
    return this.gerar();
  }
}

export class DadoSequencial implements EstrategiaLudo {
  readonly nome = "sequencial";
  readonly descricao = "Sequência fixa de dados, usada para testar as regras sem aleatoriedade.";
  private indice = 0;

  constructor(
    private readonly valores: number[],
    readonly captura = true,
    readonly turnoExtraNoSeis = true,
  ) {
    if (valores.length === 0) {
      throw new ErroDeRegra("O dado sequencial precisa de ao menos um valor.");
    }
  }

  rolar(): number {
    const valor = this.valores[this.indice % this.valores.length] ?? 1;
    this.indice += 1;
    return valor;
  }
}

function dadoAleatorio(): number {
  return 1 + Math.floor(Math.random() * 6);
}

export function resolverEstrategiaLudo(variante: string): EstrategiaLudo {
  if (variante === "classica") {
    return new RegrasDeLudo(
      "classica",
      "Sai da base com 6, captura fora das casas seguras e joga de novo ao tirar 6.",
      true,
      true,
    );
  }
  if (variante === "sem-captura") {
    return new RegrasDeLudo(
      "sem-captura",
      "Igual à clássica, mas um peão não envia o adversário de volta à base.",
      false,
      true,
    );
  }
  if (variante === "sem-turno-extra") {
    return new RegrasDeLudo(
      "sem-turno-extra",
      "O 6 ainda tira o peão da base, mas o turno passa mesmo assim.",
      true,
      false,
    );
  }
  throw new ErroDeRegra(`Variante de ludo desconhecida: ${variante}.`);
}
