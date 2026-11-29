"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Jogada, Posicao } from "@/domain/tipos";
import type { PartidaResposta } from "@/services/partida-service";
import { consultar } from "@/lib/cliente";
import { TabuleiroGrade } from "@/components/tabuleiro-grade";
import { TabuleiroLudo } from "@/components/tabuleiro-ludo";

export function Mesa({ id }: { id: string }) {
  const [partida, setPartida] = useState<PartidaResposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    consultar<PartidaResposta>(`/api/partidas/${id}`)
      .then(setPartida)
      .catch((falha: Error) => setErro(falha.message));
  }, [id]);

  async function jogar(jogada: Omit<Jogada, "jogadorId">) {
    if (!partida) return;
    setEnviando(true);
    setErro(null);
    try {
      const resultado = await consultar<{ mensagem: string; partida: PartidaResposta }>(`/api/partidas/${id}/jogadas`, {
        method: "POST",
        body: JSON.stringify({ jogadorId: partida.jogadorDaVez.id, ...jogada }),
      });
      setPartida(resultado.partida);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "A jogada não foi aceita.");
    } finally {
      setEnviando(false);
    }
  }

  if (!partida && !erro) return <main className="pagina"><p>Abrindo a mesa...</p></main>;
  if (!partida) return <main className="pagina"><p className="aviso">{erro}</p><Link href="/">Voltar</Link></main>;

  const encerrada = partida.estado !== "em_andamento";

  return (
    <main className="pagina mesa-pagina">
      <div className="mesa-topo">
        <div>
          <p className="selo">{partida.nomeVariante}</p>
          <h1>{partida.nome}</h1>
          <p>{partida.descricaoVariante}</p>
        </div>
        <Link href="/">Todas as partidas</Link>
      </div>

      <section className="jogadores">
        {partida.jogadores.map((jogador) => (
          <article key={jogador.id} className={jogador.id === partida.jogadorDaVez.id && !encerrada ? "da-vez" : ""}>
            <span className="ficha" style={{ background: jogador.cor, color: jogador.texto }}>{jogador.simbolo}</span>
            <div>
              <strong>{jogador.nome}</strong>
              <small>{jogador.id === partida.vencedorId ? "Venceu" : jogador.id === partida.jogadorDaVez.id && !encerrada ? "Da vez" : partida.estado}</small>
            </div>
          </article>
        ))}
      </section>

      {encerrada ? (
        <p className="banner">
          {partida.estado === "empate" ? "A partida terminou empatada." : `${partida.vencedorNome ?? "Alguém"} venceu.`}
        </p>
      ) : null}
      {erro ? <p className="aviso">{erro}</p> : null}

      <div className="mesa-corpo">
        {partida.visual.kind === "grade" ? (
          <TabuleiroGrade
            key={`${partida.jogadorDaVez.id}-${partida.historico.length}`}
            visual={partida.visual}
            desabilitado={encerrada || enviando}
            onJogar={(lance: { origem?: Posicao; destino: Posicao }) => jogar(lance)}
          />
        ) : (
          <TabuleiroLudo
            visual={partida.visual}
            desabilitado={encerrada || enviando}
            onRolar={() => jogar({ acao: "rolar" })}
            onMover={(pecaId) => jogar({ acao: "mover", pecaId })}
          />
        )}

        <aside>
          <h2>Histórico</h2>
          {partida.historico.length === 0 ? <p className="meta">Nenhum lance ainda.</p> : null}
          <ol className="historico">
            {[...partida.historico].reverse().map((item, indice) => (
              <li key={item.id}>
                <span>{partida.historico.length - indice}</span>
                {item.descricao}
              </li>
            ))}
          </ol>
          <h2>Nesta partida</h2>
          <ul className="didatica">
            <li><strong>Generalização.</strong> {partida.didatica.generalizacao}</li>
            <li><strong>Template Method.</strong> {partida.didatica.templateMethod}</li>
            <li><strong>Strategy.</strong> {partida.didatica.strategy}</li>
            <li><strong>Factory Method.</strong> {partida.didatica.factoryMethod}</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
