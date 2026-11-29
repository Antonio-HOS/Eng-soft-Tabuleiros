import { ErroDeRegra } from "@/domain/erros";

/**
 * Strategy das damas. A classe do jogo continua a mesma;
 * o que muda é se a captura pode ser recusada.
 */
export interface EstrategiaDamas {
  readonly nome: string;
  readonly descricao: string;
  readonly capturaObrigatoria: boolean;
}

export class DamasClassicas implements EstrategiaDamas {
  readonly nome = "classica";
  readonly descricao =
    "Captura obrigatória, inclusive para trás. Se a mesma peça puder capturar de novo, o turno continua.";
  readonly capturaObrigatoria = true;
}

export class DamasCapturaOpcional implements EstrategiaDamas {
  readonly nome = "captura-opcional";
  readonly descricao = "Capturar é uma escolha. O turno termina depois de um movimento ou de uma captura.";
  readonly capturaObrigatoria = false;
}

export function resolverEstrategiaDamas(variante: string): EstrategiaDamas {
  if (variante === "classica") return new DamasClassicas();
  if (variante === "captura-opcional") return new DamasCapturaOpcional();
  throw new ErroDeRegra(`Variante de damas desconhecida: ${variante}.`);
}
