import { Suspense } from "react";
import { NovaPartida } from "@/components/nova-partida";

export default function PaginaNovaPartida() {
  return (
    <Suspense fallback={<main className="pagina"><p>Preparando o formulário...</p></main>}>
      <NovaPartida />
    </Suspense>
  );
}
