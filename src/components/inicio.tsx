"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { JogoCatalogo } from "@/domain/catalogo";
import type { PartidaResposta } from "@/services/partida-service";
import { consultar } from "@/lib/cliente";

export function Inicio() {
  const [jogos, setJogos] = useState<JogoCatalogo[]>([]);
  const [partidas, setPartidas] = useState<PartidaResposta[]>([]);
  const [erroPartidas, setErroPartidas] = useState<string | null>(null);

  useEffect(() => {
    consultar<JogoCatalogo[]>("/api/jogos").then(setJogos).catch((erro: Error) => setErroPartidas(erro.message));
    consultar<PartidaResposta[]>("/api/partidas")
      .then(setPartidas)
      .catch((erro: Error) => setErroPartidas(erro.message));
  }, []);

  return (
    <main className="pagina">
      <section className="hero">
        <p className="selo">Estudo de design patterns</p>
        <h1>Quatro jogos, uma mesma mesa.</h1>
        <p className="lead">
          O relatório parte de uma classe geral, <em>JogoDeTabuleiro</em>, e de quatro especializações.
          Aqui isso vira um sistema jogável: a fábrica cria a partida, a estratégia troca a regra e o
          template method conduz cada lance. O Postgres guarda o estado.
        </p>
      </section>

      <section className="padroes">
        <article>
          <h2>Generalização</h2>
          <p>Tabuleiro, jogadores, estado e o contrato de jogar ficam na classe abstrata. A mesa não precisa saber se é xadrez ou ludo.</p>
        </article>
        <article>
          <h2>Strategy</h2>
          <p>Vitória invertida, captura opcional, xeque desligado ou ludo sem turno extra são objetos trocados na criação da partida.</p>
        </article>
        <article>
          <h2>Factory Method</h2>
          <p>O serviço pede um tipo ao registro. Cada fábrica concreta instancia o jogo e chama iniciarPartida.</p>
        </article>
      </section>

      <section>
        <div className="secao-topo">
          <h2>Jogos</h2>
          <Link href="/docs">Documentação da API</Link>
        </div>
        <div className="cartoes">
          {jogos.map((jogo) => (
            <article key={jogo.tipo} className="cartao">
              <h3>{jogo.nome}</h3>
              <p>{jogo.resumo}</p>
              <p className="meta">
                {jogo.minimoJogadores === jogo.maximoJogadores
                  ? `${jogo.minimoJogadores} jogadores`
                  : `${jogo.minimoJogadores} a ${jogo.maximoJogadores} jogadores`}
                {" · "}
                {jogo.variantes.length} variantes
              </p>
              <Link className="botao" href={`/partidas/nova?tipo=${jogo.tipo}`}>
                Abrir mesa
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>Partidas recentes</h2>
        {erroPartidas ? <p className="aviso">{erroPartidas}</p> : null}
        {partidas.length === 0 ? <p className="meta">Nenhuma partida persistida ainda.</p> : null}
        <ul className="lista">
          {partidas.map((partida) => (
            <li key={partida.id}>
              <Link href={`/partidas/${partida.id}`}>
                <strong>{partida.nome}</strong>
                <span>{partida.jogadores.map((jogador) => jogador.nome).join(" · ")}</span>
                <em>{rotuloEstado(partida)}</em>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function rotuloEstado(partida: PartidaResposta) {
  if (partida.estado === "empate") return "Empate";
  if (partida.estado === "finalizada") return partida.vencedorNome ? `${partida.vencedorNome} venceu` : "Encerrada";
  return `Vez de ${partida.jogadorDaVez.nome}`;
}
