import { describe, expect, it } from "vitest";
import { DadoSequencial } from "@/domain/estrategias/ludo";
import { registroPadrao } from "@/domain/fabrica/fabrica-de-jogos";
import { Ludo, type PeaoLudo } from "@/domain/jogos/ludo";
import { dupla, mesa } from "../ajudantes";

function peao(parcial: Partial<PeaoLudo> & Pick<PeaoLudo, "id" | "jogadorId" | "zona">): PeaoLudo {
  return { indice: 0, passo: 0, ...parcial };
}

describe("Ludo", () => {
  it("começa com quatro peões na base de cada jogador", () => {
    const jogo = registroPadrao.criar("ludo", mesa(4)) as Ludo;
    const visual = jogo.obterVisual();

    expect(visual.peoes).toHaveLength(16);
    expect(visual.peoes.every((item) => item.zona === "base")).toBe(true);
    expect(visual.fase).toBe("rolagem");
    expect(visual.largadas.map((item) => item.absoluto)).toEqual([0, 6, 12, 18]);
  });

  it("só sai da base com 6 e, sem peão jogável, passa o turno", () => {
    const [ana, bruno] = dupla();
    const jogo = new Ludo(dupla(), "classica", new DadoSequencial([4, 6]));
    jogo.iniciarPartida();

    const semSaida = jogo.realizarJogada({ jogadorId: ana.id, acao: "rolar", dado: 4 });
    expect(semSaida.valida).toBe(true);
    expect(semSaida.mensagem).toMatch(/nenhum peão/);
    expect(jogo.getJogadorDaVez().id).toBe(bruno.id);

    expect(jogo.realizarJogada({ jogadorId: bruno.id, acao: "rolar", dado: 6 }).valida).toBe(true);
    const saiu = jogo.realizarJogada({ jogadorId: bruno.id, acao: "mover", pecaId: `${bruno.id}:peao:0` });
    expect(saiu.valida).toBe(true);
    expect(saiu.mensagem).toMatch(/base/);
    expect(jogo.obterVisual().peoes.find((item) => item.id === `${bruno.id}:peao:0`)).toMatchObject({
      zona: "trilha",
      passo: 0,
    });
  });

  it("dá turno extra ao tirar 6 e não dá na variante sem turno extra", () => {
    const [ana, bruno] = dupla();
    const classico = new Ludo(dupla(), "classica", new DadoSequencial([6]));
    classico.iniciarPartida();
    classico.realizarJogada({ jogadorId: ana.id, acao: "rolar", dado: 6 });
    classico.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: `${ana.id}:peao:1` });
    expect(classico.getJogadorDaVez().id).toBe(ana.id);
    expect(classico.obterVisual().fase).toBe("rolagem");

    const semExtra = new Ludo(dupla(), "sem-turno-extra", new DadoSequencial([6], true, false));
    semExtra.iniciarPartida();
    semExtra.realizarJogada({ jogadorId: ana.id, acao: "rolar", dado: 6 });
    semExtra.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: `${ana.id}:peao:1` });
    expect(semExtra.getJogadorDaVez().id).toBe(bruno.id);
  });

  it("captura fora da casa segura e preserva o adversário na variante sem captura", () => {
    const [ana, bruno] = dupla();
    const atacante = peao({ id: "a", jogadorId: ana.id, zona: "trilha", passo: 3 });
    const alvo = peao({ id: "b", jogadorId: bruno.id, zona: "trilha", passo: 17 });

    const comCaptura = Ludo.posicionar(dupla(), [atacante, alvo], {
      fase: "rolagem",
      estrategia: new DadoSequencial([2]),
    });
    comCaptura.realizarJogada({ jogadorId: ana.id, acao: "rolar", dado: 2 });
    const capturou = comCaptura.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: "a" });
    expect(capturou.mensagem).toMatch(/capturou/);
    expect(comCaptura.obterVisual().peoes.find((item) => item.id === "b")?.zona).toBe("base");

    const semCaptura = Ludo.posicionar(dupla(), [
      { ...atacante },
      { ...alvo },
    ], {
      variante: "sem-captura",
      estrategia: new DadoSequencial([2], false),
      fase: "movimento",
      ultimoDado: 2,
    });
    const bloqueado = semCaptura.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: "a" });
    expect(bloqueado.valida).toBe(false);
    expect(semCaptura.obterVisual().peoes.find((item) => item.id === "b")?.zona).toBe("trilha");
  });

  it("não captura em casa segura, exige número exato e vence com os quatro peões", () => {
    const [ana] = dupla();
    const seguro = Ludo.posicionar(dupla(), [
      peao({ id: "a", jogadorId: ana.id, zona: "trilha", passo: 4 }),
      peao({ id: "b", jogadorId: "bruno", zona: "trilha", passo: 18 }),
    ], { fase: "movimento", ultimoDado: 2 });
    seguro.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: "a" });
    const visualSeguro = seguro.obterVisual();
    expect(visualSeguro.peoes.every((item) => item.zona === "trilha")).toBe(true);
    expect(visualSeguro.peoes.filter((item) => item.casaAbsoluta === 6)).toHaveLength(2);

    const estouro = Ludo.posicionar(dupla(), [
      peao({ id: "a", jogadorId: ana.id, zona: "reta", passo: 3 }),
    ], { fase: "movimento", ultimoDado: 2 });
    expect(estouro.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: "a" }).valida).toBe(false);

    const final = Ludo.posicionar(dupla(), [
      peao({ id: "a0", jogadorId: ana.id, indice: 0, zona: "concluido" }),
      peao({ id: "a1", jogadorId: ana.id, indice: 1, zona: "concluido" }),
      peao({ id: "a2", jogadorId: ana.id, indice: 2, zona: "concluido" }),
      peao({ id: "a3", jogadorId: ana.id, indice: 3, zona: "reta", passo: 3 }),
      peao({ id: "b0", jogadorId: "bruno", zona: "base" }),
    ], { fase: "movimento", ultimoDado: 1 });
    const vitoria = final.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: "a3" });
    expect(vitoria.estadoDaPartida).toBe("finalizada");
    expect(vitoria.vencedorId).toBe(ana.id);
  });

  it("restaura fase, dado e peões a partir do estado serializado", () => {
    const [ana] = dupla();
    const jogo = new Ludo(dupla(), "classica", new DadoSequencial([6, 3]));
    jogo.iniciarPartida();
    jogo.realizarJogada({ jogadorId: ana.id, acao: "rolar", dado: 6 });
    const estado = jogo.exportarEstado();

    const outro = new Ludo(dupla(), "classica", new DadoSequencial([6, 3]));
    outro.hidratar(estado);
    const visual = outro.obterVisual();
    expect(visual.fase).toBe("movimento");
    expect(visual.ultimoDado).toBe(6);
    expect(visual.opcoes.length).toBeGreaterThan(0);

    outro.realizarJogada({ jogadorId: ana.id, acao: "mover", pecaId: `${ana.id}:peao:2` });
    expect(outro.obterVisual().peoes.find((item) => item.id === `${ana.id}:peao:2`)?.zona).toBe("trilha");
  });
});
