export async function consultar<T>(url: string, init?: RequestInit): Promise<T> {
  const resposta = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const corpo = (await resposta.json().catch(() => ({}))) as { erro?: string };
  if (!resposta.ok) {
    throw new Error(corpo.erro ?? "Não foi possível completar o pedido.");
  }
  return corpo as T;
}
