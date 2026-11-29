import { ErroDeRegra } from "@/domain/erros";

/**
 * Strategy do xadrez. A geração das peças é da classe Xadrez;
 * a estratégia decide se o xeque faz parte das regras.
 */
export interface EstrategiaXadrez {
  readonly nome: string;
  readonly descricao: string;
  readonly respeitarXeque: boolean;
}

export class XadrezClassico implements EstrategiaXadrez {
  readonly nome = "classica";
  readonly descricao =
    "Xeque, xeque-mate e afogamento. Roque, en passant e subpromoção ficam de fora desta versão didática; o peão que chega na última fileira vira rainha.";
  readonly respeitarXeque = true;
}

export class XadrezCapturaDoRei implements EstrategiaXadrez {
  readonly nome = "captura-do-rei";
  readonly descricao =
    "Variante didática: o xeque não impede o movimento. A partida termina quando um rei é capturado.";
  readonly respeitarXeque = false;
}

export function resolverEstrategiaXadrez(variante: string): EstrategiaXadrez {
  if (variante === "classica") return new XadrezClassico();
  if (variante === "captura-do-rei") return new XadrezCapturaDoRei();
  throw new ErroDeRegra(`Variante de xadrez desconhecida: ${variante}.`);
}
