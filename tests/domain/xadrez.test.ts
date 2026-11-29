import { describe, expect, it } from "vitest";
import { interpretarPosicao } from "@/domain/coordenadas";
import { registroPadrao } from "@/domain/fabrica/fabrica-de-jogos";
import { Xadrez } from "@/domain/jogos/xadrez";
import { dupla } from "../ajudantes";

function jogar(jogo: Xadrez, jogadorId: string, de: string, para: string) {
  return jogo.realizarJogada({
    jogadorId,
    origem: interpretarPosicao(de),
    destino: interpretarPosicao(para),
  });
}

describe("Xadrez", () => {
  it("monta a posição inicial, com o rei branco em e1 e o preto em e8", () => {
    const jogo = registroPadrao.criar("xadrez", dupla()) as Xadrez;
    const visual = jogo.obterVisual();

    expect(visual.casas[0]?.[4]?.rotulo).toBe("Rei brancas");
    expect(visual.casas[7]?.[4]?.rotulo).toBe("Rei pretas");
    expect(visual.casas[1]?.[4]?.glifo).toBe("♙");
    expect(visual.casas[6]?.[4]?.glifo).toBe("♟");
    expect(jogo.getJogadorDaVez().id).toBe("ana");
  });

  it("aceita o passo duplo do peão, o salto do cavalo e recusa peça bloqueada ou adversária", () => {
    const [ana, bruno] = dupla();
    const jogo = registroPadrao.criar("xadrez", dupla()) as Xadrez;

    expect(jogar(jogo, ana.id, "e7", "e5").mensagem).toMatch(/peça sua|turno/);
    expect(jogar(jogo, ana.id, "e2", "e4").valida).toBe(true);
    expect(jogar(jogo, bruno.id, "e7", "e5").valida).toBe(true);
    expect(jogar(jogo, ana.id, "b1", "c3").valida).toBe(true);
    expect(jogar(jogo, bruno.id, "b8", "b6").mensagem).toMatch(/inválido/);
    expect(jogar(jogo, bruno.id, "g8", "f6").valida).toBe(true);
    expect(jogar(jogo, ana.id, "c1", "a3").mensagem).toMatch(/inválido/);
    expect(jogar(jogo, ana.id, "e1", "g1").mensagem).toMatch(/inválido/);
  });

  it("permite a captura do peão na diagonal e promove a rainha", () => {
    const [ana, bruno] = dupla();
    const jogo = registroPadrao.criar("xadrez", dupla()) as Xadrez;
    expect(jogar(jogo, ana.id, "e2", "e4").valida).toBe(true);
    expect(jogar(jogo, bruno.id, "d7", "d5").valida).toBe(true);
    expect(jogar(jogo, ana.id, "e4", "d5").valida).toBe(true);
    expect(jogo.obterVisual().casas[4]?.[3]?.glifo).toBe("♙");

    const promocao = Xadrez.posicionar(dupla(), [
      { casa: "a7", tipo: "peao", jogador: 0 },
      { casa: "c1", tipo: "rei", jogador: 0 },
      { casa: "h8", tipo: "rei", jogador: 1 },
    ]);
    const resultado = jogar(promocao, ana.id, "a7", "a8");
    expect(resultado.valida).toBe(true);
    expect(promocao.obterVisual().casas[7]?.[0]?.rotulo).toBe("Rainha brancas");
  });

  it("impede movimento que deixa o próprio rei em xeque", () => {
    const [ana] = dupla();
    const jogo = Xadrez.posicionar(dupla(), [
      { casa: "e1", tipo: "rei", jogador: 0 },
      { casa: "a8", tipo: "rei", jogador: 1 },
      { casa: "d2", tipo: "torre", jogador: 1 },
    ]);

    expect(jogar(jogo, ana.id, "e1", "e2").mensagem).toMatch(/xeque/);
    expect(jogar(jogo, ana.id, "e1", "f1").valida).toBe(true);
  });

  it("na captura do rei, o xeque não bloqueia e tomar o rei encerra a partida", () => {
    const [ana] = dupla();
    const emXeque = Xadrez.posicionar(
      dupla(),
      [
        { casa: "e1", tipo: "rei", jogador: 0 },
        { casa: "a8", tipo: "rei", jogador: 1 },
        { casa: "d2", tipo: "torre", jogador: 1 },
      ],
      "captura-do-rei",
    );
    expect(jogar(emXeque, ana.id, "e1", "e2").valida).toBe(true);

    const captura = Xadrez.posicionar(
      dupla(),
      [
        { casa: "a1", tipo: "rei", jogador: 0 },
        { casa: "d8", tipo: "rainha", jogador: 0 },
        { casa: "e8", tipo: "rei", jogador: 1 },
      ],
      "captura-do-rei",
    );
    const resultado = jogar(captura, ana.id, "d8", "e8");
    expect(resultado.estadoDaPartida).toBe("finalizada");
    expect(resultado.vencedorId).toBe(ana.id);
    expect(resultado.mensagem).toMatch(/capturado/);
  });

  it("reconhece o mate do tolo e o mate do pastor", () => {
    const [ana, bruno] = dupla();
    const tolo = registroPadrao.criar("xadrez", dupla()) as Xadrez;
    expect(jogar(tolo, ana.id, "f2", "f3").valida).toBe(true);
    expect(jogar(tolo, bruno.id, "e7", "e5").valida).toBe(true);
    expect(jogar(tolo, ana.id, "g2", "g4").valida).toBe(true);
    const mateTolo = jogar(tolo, bruno.id, "d8", "h4");
    expect(mateTolo.estadoDaPartida).toBe("finalizada");
    expect(mateTolo.vencedorId).toBe(bruno.id);
    expect(mateTolo.mensagem).toMatch(/Xeque-mate/);

    const pastor = registroPadrao.criar("xadrez", dupla()) as Xadrez;
    const lances: [string, string, string][] = [
      [ana.id, "e2", "e4"],
      [bruno.id, "e7", "e5"],
      [ana.id, "d1", "h5"],
      [bruno.id, "b8", "c6"],
      [ana.id, "f1", "c4"],
      [bruno.id, "g8", "f6"],
      [ana.id, "h5", "f7"],
    ];
    let ultimo = jogar(pastor, lances[0]![0], lances[0]![1], lances[0]![2]);
    for (const [id, de, para] of lances.slice(1)) ultimo = jogar(pastor, id, de, para);
    expect(ultimo.valida).toBe(true);
    expect(ultimo.estadoDaPartida).toBe("finalizada");
    expect(ultimo.vencedorId).toBe(ana.id);
  });

  it("declara afogamento quando o rei não está em xeque e não há lance", () => {
    const [ana] = dupla();
    const jogo = Xadrez.posicionar(dupla(), [
      { casa: "b5", tipo: "rainha", jogador: 0 },
      { casa: "a6", tipo: "rei", jogador: 0 },
      { casa: "a8", tipo: "rei", jogador: 1 },
    ]);

    const resultado = jogar(jogo, ana.id, "b5", "b6");

    expect(resultado.estadoDaPartida).toBe("empate");
    expect(resultado.mensagem).toMatch(/Afogamento/);
  });
});
