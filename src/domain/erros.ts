/** Erro de regra de negócio: pedido impossível para o jogo escolhido. */
export class ErroDeRegra extends Error {
  readonly status = 400;

  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeRegra";
  }
}

/** A partida pedida não existe no repositório. */
export class ErroNaoEncontrado extends Error {
  readonly status = 404;

  constructor(mensagem = "Partida não encontrada.") {
    super(mensagem);
    this.name = "ErroNaoEncontrado";
  }
}

/** A jogada chegou ao domínio e foi recusada pelas regras. */
export class ErroDeJogada extends Error {
  readonly status = 422;

  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeJogada";
  }
}
