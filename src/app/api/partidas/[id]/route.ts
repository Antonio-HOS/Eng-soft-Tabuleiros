import { respostaDeErro } from "@/lib/http";
import { obterServico } from "@/lib/container";

export const dynamic = "force-dynamic";

export async function GET(_requisicao: Request, contexto: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await contexto.params;
    return Response.json(await obterServico().obter(id));
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
