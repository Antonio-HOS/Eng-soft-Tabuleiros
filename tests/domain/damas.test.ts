import { describe, expect, it } from "vitest";
import { registroPadrao } from "@/domain/fabrica/fabrica-de-jogos";
import { Damas } from "@/domain/jogos/damas";
import type { Posicao } from "@/domain/tipos";
import { dupla } from "../ajudantes";

const casa = (linha: number, coluna: number): Posicao => ({ linha, coluna });

function mover(jogo: Damas, jogadorId: string, origem: Posicao, destino: Posicao) {
  return jogo.realizarJogada({ jogadorId, origem, destino });
}

describe("Damas", () => {
  it("distribui 12 pedras para cada jogador nas casas escuras", () => {
    const [ana, bruno] = dupla();
    const jogo = registroPadrao.criar("damas", dupla()) as Damas;
    const visual = jogo.obterVisual();
    const pecas = visual.casas.flat().filter((item) => item);
    const daAna = pecas.filter((item) => item?.jogadorId === ana.id);
    const doBruno = pecas.filter((item) => item?.jogadorId === bruno.id);

    expect(daAna).toHaveLength(12);
    expect(doBruno).toHaveLength(12);
    expect(visual.casas[0]?.[1]).toBeNull();
    expect(visual.casas[0]?.[0]?.jogadorId).toBe(ana.id);
    expect(visual.casas[7]?.[1]?.jogadorId).toBe(bruno.id);
  });

  it("anda uma diagonal para a frente e recusa a volta da pedra comum", () => {
    const [ana] = dupla();
    const jogo = Damas.posicionar(dupla(), [{ casa: casa(2, 0), jogador: 0 }]);

    expect(mover(jogo, ana.id, casa(2, 0), casa(3, 1)).valida).toBe(true);
    expect(jogo.obterVisual().casas[3]?.[1]?.rotulo).toBe("Pedra");

    const isolada = Damas.posicionar(dupla(), [{ casa: casa(3, 1), jogador: 0 }]);
    expect(mover(isolada, ana.id, casa(3, 1), casa(2, 0)).mensagem).toMatch(/inválido/);
  });

  it("captura em salto e remove a pedra adversária", () => {
    const [ana, bruno] = dupla();
    const jogo = Damas.posicionar(dupla(), [
      { casa: casa(3, 1), jogador: 0 },
      { casa: casa(4, 2), jogador: 1 },
      { casa: casa(7, 1), jogador: 1 },
    ]);

    const resultado = mover(jogo, ana.id, casa(3, 1), casa(5, 3));

    expect(resultado.valida).toBe(true);
    expect(jogo.obterVisual().casas[4]?.[2]).toBeNull();
    expect(jogo.obterVisual().casas[5]?.[3]?.jogadorId).toBe(ana.id);
    expect(jogo.getJogadorDaVez().id).toBe(bruno.id);
  });

  it("na variante clássica obriga a captura e continua a cadeia", () => {
    const [ana, bruno] = dupla();
    const jogo = Damas.posicionar(dupla(), [
      { casa: casa(2, 4), jogador: 0 },
      { casa: casa(3, 1), jogador: 0 },
      { casa: casa(4, 2), jogador: 1 },
      { casa: casa(6, 4), jogador: 1 },
      { casa: casa(2, 6), jogador: 1 },
    ]);

    expect(mover(jogo, ana.id, casa(2, 4), casa(3, 5)).mensagem).toMatch(/obrigatória/);

    const primeira = mover(jogo, ana.id, casa(3, 1), casa(5, 3));
    expect(primeira.valida).toBe(true);
    expect(jogo.getJogadorDaVez().id).toBe(ana.id);

    expect(mover(jogo, ana.id, casa(2, 4), casa(3, 3)).mensagem).toMatch(/mesma peça/);

    const segunda = mover(jogo, ana.id, casa(5, 3), casa(7, 5));
    expect(segunda.valida).toBe(true);
    expect(jogo.obterVisual().casas[7]?.[5]?.rotulo).toBe("Dama");
    expect(jogo.obterVisual().casas[6]?.[4]).toBeNull();
    expect(jogo.getJogadorDaVez().id).toBe(bruno.id);
  });

  it("na captura opcional permite andar mesmo com captura disponível", () => {
    const [ana, bruno] = dupla();
    const jogo = Damas.posicionar(
      dupla(),
      [
        { casa: casa(2, 0), jogador: 0 },
        { casa: casa(3, 1), jogador: 0 },
        { casa: casa(4, 2), jogador: 1 },
      ],
      "captura-opcional",
    );

    expect(mover(jogo, ana.id, casa(2, 0), casa(3, 1)).valida).toBe(false);
    const resultado = mover(jogo, ana.id, casa(2, 0), casa(3, -1));
    expect(resultado.valida).toBe(false);

    const andou = mover(jogo, ana.id, casa(2, 4), casa(3, 5));
    expect(andou.valida).toBe(false);

    const livre = Damas.posicionar(
      dupla(),
      [
        { casa: casa(2, 4), jogador: 0 },
        { casa: casa(3, 1), jogador: 0 },
        { casa: casa(4, 2), jogador: 1 },
      ],
      "captura-opcional",
    );
    expect(mover(livre, ana.id, casa(2, 4), casa(3, 5)).valida).toBe(true);
    expect(livre.getJogadorDaVez().id).toBe(bruno.id);
    expect(livre.obterVisual().casas[4]?.[2]?.jogadorId).toBe(bruno.id);
  });

  it("promove a pedra que chega na última fileira e vence sem peças adversárias", () => {
    const [ana] = dupla();
    const promocao = Damas.posicionar(dupla(), [
      { casa: casa(6, 0), jogador: 0 },
      { casa: casa(0, 2), jogador: 1 },
    ]);
    expect(mover(promocao, ana.id, casa(6, 0), casa(7, 1)).valida).toBe(true);
    expect(promocao.obterVisual().casas[7]?.[1]?.rotulo).toBe("Dama");

    const final = Damas.posicionar(dupla(), [
      { casa: casa(3, 1), jogador: 0 },
      { casa: casa(4, 2), jogador: 1 },
    ]);
    const resultado = mover(final, ana.id, casa(3, 1), casa(5, 3));
    expect(resultado.estadoDaPartida).toBe("finalizada");
    expect(resultado.vencedorId).toBe(ana.id);
  });

  it("vence quando o adversário fica sem movimentos", () => {
    const [ana] = dupla();
    const jogo = Damas.posicionar(dupla(), [
      { casa: casa(2, 0), jogador: 0 },
      { casa: casa(0, 0), jogador: 1 },
    ]);

    const resultado = mover(jogo, ana.id, casa(2, 0), casa(3, 1));

    expect(resultado.estadoDaPartida).toBe("finalizada");
    expect(resultado.mensagem).toMatch(/sem movimentos/);
  });
});
