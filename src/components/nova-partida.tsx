"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { JogoCatalogo } from "@/domain/catalogo";
import type { TipoJogo } from "@/domain/tipos";
import type { PartidaResposta } from "@/services/partida-service";
import { consultar } from "@/lib/cliente";

export function NovaPartida() {
  const parametros = useSearchParams();
  const roteador = useRouter();
  const tipoInicial = parametros.get("tipo") ?? "jogo-da-velha";
  const [jogos, setJogos] = useState<JogoCatalogo[]>([]);
  const [tipo, setTipo] = useState(tipoInicial);
  const [variante, setVariante] = useState("classica");
  const [nomes, setNomes] = useState(["", ""]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    consultar<JogoCatalogo[]>("/api/jogos").then(setJogos).catch((falha: Error) => setErro(falha.message));
  }, []);

  const jogo = jogos.find((item) => item.tipo === tipo) ?? jogos[0];

  useEffect(() => {
    if (!jogo) return;
    setVariante(jogo.variantes[0]?.id ?? "classica");
    setNomes((atual) => atual.slice(0, jogo.maximoJogadores).concat(Array(Math.max(0, jogo.minimoJogadores - atual.length)).fill("")));
  }, [jogo]);

  async function criar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!jogo) return;
    setEnviando(true);
    setErro(null);
    try {
      const partida = await consultar<PartidaResposta>("/api/partidas", {
        method: "POST",
        body: JSON.stringify({
          tipo: jogo.tipo,
          variante,
          jogadores: nomes.filter((nome) => nome.trim()).map((nome) => ({ nome })),
        }),
      });
      roteador.push(`/partidas/${partida.id}`);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao criar a partida.");
      setEnviando(false);
    }
  }

  return (
    <main className="pagina estreita">
      <p className="selo">Factory Method</p>
      <h1>Nova partida</h1>
      <p className="lead">O registro escolhe a fábrica a partir do tipo. A variante escolhe o objeto de regras.</p>
      <form className="formulario" onSubmit={criar}>
        <label>
          Jogo
          <select
            value={jogo?.tipo ?? tipo}
            onChange={(evento) => setTipo(evento.target.value as TipoJogo)}
          >
            {jogos.map((item) => (
              <option key={item.tipo} value={item.tipo}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Variante</legend>
          {jogo?.variantes.map((item) => (
            <label key={item.id} className="opcao">
              <input
                type="radio"
                name="variante"
                value={item.id}
                checked={variante === item.id}
                onChange={() => setVariante(item.id)}
              />
              <span>
                <strong>{item.nome}</strong>
                <small>{item.descricao}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="nomes">
          {nomes.map((nome, indice) => (
            <label key={indice}>
              Jogador {indice + 1}
              <input
                value={nome}
                onChange={(evento) =>
                  setNomes((atual) => atual.map((item, posicao) => (posicao === indice ? evento.target.value : item)))
                }
                required={indice < (jogo?.minimoJogadores ?? 2)}
                maxLength={40}
              />
            </label>
          ))}
        </div>
        {jogo && nomes.length < jogo.maximoJogadores ? (
          <button type="button" className="botao botao-secundario" onClick={() => setNomes((atual) => [...atual, ""])}>
            Adicionar jogador
          </button>
        ) : null}
        {erro ? <p className="aviso">{erro}</p> : null}
        <button className="botao" type="submit" disabled={enviando || !jogo}>
          {enviando ? "Criando..." : "Começar"}
        </button>
      </form>
    </main>
  );
}
