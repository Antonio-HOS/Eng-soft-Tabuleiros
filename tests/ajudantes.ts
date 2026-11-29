import type { Jogador } from "@/domain/tipos";

export function dupla(simbolos: [string, string] = ["X", "O"]): [Jogador, Jogador] {
  return [
    { id: "ana", nome: "Ana", simbolo: simbolos[0], cor: "#1d4e89", texto: "#ffffff" },
    { id: "bruno", nome: "Bruno", simbolo: simbolos[1], cor: "#c4491d", texto: "#ffffff" },
  ];
}

export function mesa(quantidade: number): Jogador[] {
  const cores = ["#c4491d", "#1d4e89", "#1f6b45", "#c9962a"];
  return Array.from({ length: quantidade }, (_, indice) => ({
    id: `j${indice}`,
    nome: `Jogador ${indice + 1}`,
    simbolo: String(indice + 1),
    cor: cores[indice] ?? "#111111",
    texto: "#ffffff",
  }));
}
