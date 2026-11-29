"use client";

import type { VisualLudo } from "@/domain/tipos";

const CENTRO = 190;
const RAIO = 132;

function polar(indice: number, raio: number) {
  const angulo = (indice / 24) * Math.PI * 2 - Math.PI / 2;
  return { x: CENTRO + Math.cos(angulo) * raio, y: CENTRO + Math.sin(angulo) * raio };
}

export function TabuleiroLudo({
  visual,
  desabilitado,
  onRolar,
  onMover,
}: {
  visual: VisualLudo;
  desabilitado: boolean;
  onRolar: () => void;
  onMover: (pecaId: string) => void;
}) {
  const casas = Array.from({ length: visual.tamanhoTrilha }, (_, indice) => indice);

  return (
    <div className="ludo">
      <svg viewBox="0 0 380 380" role="img" aria-label="Trilha do Ludo">
        <circle cx={CENTRO} cy={CENTRO} r={158} className="ludo-anel" />
        {casas.map((indice) => {
          const ponto = polar(indice, RAIO);
          const segura = visual.casasSeguras.includes(indice);
          const largada = visual.largadas.find((item) => item.absoluto === indice);
          return (
            <g key={indice}>
              <circle cx={ponto.x} cy={ponto.y} r={segura ? 15 : 12} fill={largada?.cor ?? (segura ? "#efe2c4" : "#f7f1e4")} stroke="#241c16" strokeWidth="1.4" />
              <text x={ponto.x} y={ponto.y + 3} textAnchor="middle" className="ludo-indice">
                {indice}
              </text>
            </g>
          );
        })}
        {visual.peoes.map((peao) => {
          const largada = visual.largadas.find((item) => item.jogadorId === peao.jogadorId);
          const base = polar(largada?.absoluto ?? 0, peao.zona === "base" ? 168 : RAIO);
          const ponto =
            peao.zona === "trilha" && peao.casaAbsoluta !== null
              ? polar(peao.casaAbsoluta, RAIO)
              : peao.zona === "reta"
                ? polar(largada?.absoluto ?? 0, RAIO - 28 * (peao.passo + 1))
                : peao.zona === "concluido"
                  ? { x: CENTRO - 24 + peao.indice * 16, y: CENTRO }
                  : { x: base.x + (peao.indice - 1.5) * 12, y: base.y + (peao.indice % 2 === 0 ? -12 : 12) };
          const ajuste = peao.zona === "trilha" ? (peao.indice - 1.5) * 7 : 0;
          const jogavel = visual.opcoes.some((opcao) => opcao.pecaId === peao.id);
          return (
            <g
              key={peao.id}
              transform={`translate(${ponto.x + ajuste}, ${ponto.y})`}
              className={jogavel && !desabilitado ? "peao-jogavel" : ""}
              onClick={() => {
                if (!desabilitado && jogavel) onMover(peao.id);
              }}
            >
              <circle r="9" fill={peao.cor} stroke="#241c16" strokeWidth="1.5" />
              <text y="3" textAnchor="middle" className="peao-numero" fill={peao.texto}>
                {peao.indice + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="dado-painel">
        <div className="dado" aria-live="polite">
          {visual.ultimoDado ?? "–"}
        </div>
        <p>{visual.fase === "rolagem" ? "Role o dado." : "Escolha um peão destacado."}</p>
        {visual.fase === "rolagem" ? (
          <button type="button" className="botao" onClick={onRolar} disabled={desabilitado}>
            Rolar dado
          </button>
        ) : (
          <div className="peoes-botoes">
            {visual.opcoes.map((opcao) => {
              const peao = visual.peoes.find((item) => item.id === opcao.pecaId);
              if (!peao || !opcao.pecaId) return null;
              return (
                <button key={opcao.pecaId} type="button" className="botao botao-secundario" onClick={() => onMover(opcao.pecaId!)} disabled={desabilitado}>
                  Peão {peao.indice + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
