"use client";

import { useMemo, useState } from "react";
import { algebraico } from "@/domain/coordenadas";
import type { Posicao, VisualGrade } from "@/domain/tipos";

function mesma(a: Posicao, b: Posicao) {
  return a.linha === b.linha && a.coluna === b.coluna;
}

export function TabuleiroGrade({
  visual,
  desabilitado,
  onJogar,
}: {
  visual: VisualGrade;
  desabilitado: boolean;
  onJogar: (jogada: { origem?: Posicao; destino: Posicao }) => void;
}) {
  const [origem, setOrigem] = useState<Posicao | null>(null);
  const escolhePeca = visual.opcoes.some((opcao) => opcao.origem);
  const linhas = visual.brancoEmbaixo
    ? Array.from({ length: visual.tamanho }, (_, indice) => visual.tamanho - 1 - indice)
    : Array.from({ length: visual.tamanho }, (_, indice) => indice);
  const colunas = Array.from({ length: visual.tamanho }, (_, indice) => indice);
  const destinos = useMemo(
    () => (origem ? visual.opcoes.filter((opcao) => opcao.origem && opcao.destino && mesma(opcao.origem, origem)) : []),
    [origem, visual.opcoes],
  );

  function clicar(linha: number, coluna: number) {
    if (desabilitado) return;
    const destino = { linha, coluna };
    if (!escolhePeca) {
      if (visual.opcoes.some((opcao) => opcao.destino && mesma(opcao.destino, destino))) onJogar({ destino });
      return;
    }

    const podeSair = visual.opcoes.some((opcao) => opcao.origem && mesma(opcao.origem, destino));
    if (origem && destinos.some((opcao) => opcao.destino && mesma(opcao.destino, destino))) {
      onJogar({ origem, destino });
      setOrigem(null);
      return;
    }
    setOrigem(podeSair ? destino : null);
  }

  return (
    <div className={`grade-envoltorio ${visual.tamanho === 3 ? "grade-curta" : ""}`}>
      <div className="grade" style={{ gridTemplateColumns: `1.4rem repeat(${visual.tamanho}, 1fr)` }}>
        {linhas.map((linha) => (
          <div className="grade-linha" key={linha} style={{ display: "contents" }}>
            <span className="indice">{visual.tamanho === 8 ? linha + 1 : ""}</span>
            {colunas.map((coluna) => {
              const casa = visual.casas[linha]?.[coluna];
              const escura = (linha + coluna) % 2 === 0;
              const selecionada = origem ? mesma(origem, { linha, coluna }) : false;
              const sugerida = escolhePeca
                ? destinos.some((opcao) => opcao.destino && mesma(opcao.destino, { linha, coluna }))
                : visual.opcoes.some((opcao) => opcao.destino && mesma(opcao.destino, { linha, coluna }));
              return (
                <button
                  key={`${linha}-${coluna}`}
                  type="button"
                  className={`casa ${escura ? "escura" : "clara"} ${selecionada ? "selecionada" : ""} ${sugerida ? "sugerida" : ""}`}
                  onClick={() => clicar(linha, coluna)}
                  disabled={desabilitado}
                  aria-label={visual.tamanho === 8 ? algebraico({ linha, coluna }) : `linha ${linha + 1}, coluna ${coluna + 1}`}
                >
                  {casa ? (
                    <span className="peca" style={{ color: casa.cor }}>
                      {casa.glifo}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {visual.tamanho === 8 ? (
        <div className="letras" style={{ gridTemplateColumns: `1.4rem repeat(${visual.tamanho}, 1fr)` }}>
          <span />
          {colunas.map((coluna) => (
            <span key={coluna}>{"abcdefgh"[coluna]}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
