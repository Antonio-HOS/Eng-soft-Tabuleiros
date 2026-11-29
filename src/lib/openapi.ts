import { catalogoJogos } from "@/domain/catalogo";
import { TIPOS_DE_JOGO } from "@/domain/tipos";

export function especificacaoAberta() {
  const catalogo = catalogoJogos();
  return {
    openapi: "3.0.3",
    info: {
      title: "Tabuleiros",
      version: "1.0.0",
      description:
        "API do sistema didático de jogos de tabuleiro. As partidas são criadas por Factory Method, as regras variáveis ficam em objetos Strategy e cada jogada passa pelo Template Method de JogoDeTabuleiro. O dado do Ludo é lançado no servidor quando o cliente não envia um valor; esta API pública não aceita o campo dado.",
    },
    tags: [
      { name: "Jogos", description: "Catálogo de jogos e variantes." },
      { name: "Partidas", description: "Criação, consulta e jogadas." },
      { name: "Sistema", description: "Saúde da aplicação e do Postgres." },
    ],
    paths: {
      "/api/saude": {
        get: {
          tags: ["Sistema"],
          summary: "Verifica a aplicação e o Postgres",
          responses: {
            "200": { description: "Postgres respondeu.", content: { "application/json": { schema: { $ref: "#/components/schemas/Saude" } } } },
            "503": { description: "O banco está indisponível." },
          },
        },
      },
      "/api/jogos": {
        get: {
          tags: ["Jogos"],
          summary: "Lista os jogos disponíveis",
          responses: {
            "200": {
              description: "Catálogo.",
              content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/JogoCatalogo" } } } },
            },
          },
        },
      },
      "/api/partidas": {
        get: {
          tags: ["Partidas"],
          summary: "Lista as partidas, da mais recente para a mais antiga",
          responses: {
            "200": {
              description: "Partidas persistidas.",
              content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Partida" } } } },
            },
          },
        },
        post: {
          tags: ["Partidas"],
          summary: "Cria uma partida",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/NovaPartida" },
                example: {
                  tipo: "jogo-da-velha",
                  variante: "classica",
                  jogadores: [{ nome: "Ana" }, { nome: "Bruno" }],
                },
              },
            },
          },
          responses: {
            "201": { description: "Partida criada.", content: { "application/json": { schema: { $ref: "#/components/schemas/Partida" } } } },
            "400": { description: "Pedido inválido.", content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } } },
          },
        },
      },
      "/api/partidas/{id}": {
        get: {
          tags: ["Partidas"],
          summary: "Obtém uma partida",
          parameters: [{ $ref: "#/components/parameters/PartidaId" }],
          responses: {
            "200": { description: "Partida.", content: { "application/json": { schema: { $ref: "#/components/schemas/Partida" } } } },
            "404": { description: "Não encontrada.", content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } } },
          },
        },
      },
      "/api/partidas/{id}/jogadas": {
        post: {
          tags: ["Partidas"],
          summary: "Realiza uma jogada",
          description:
            "Jogo da velha, xadrez e damas usam origem e destino. No xadrez e nas damas as casas também podem ir em notação algébrica, como e2. No Ludo use acao=rolar e depois acao=mover com pecaId. O campo dado não faz parte deste contrato.",
          parameters: [{ $ref: "#/components/parameters/PartidaId" }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Jogada" },
                examples: {
                  velha: { value: { jogadorId: "id-do-jogador", destino: { linha: 1, coluna: 1 } } },
                  xadrez: { value: { jogadorId: "id-do-jogador", origem: "e2", destino: "e4" } },
                  ludo: { value: { jogadorId: "id-do-jogador", acao: "rolar" } },
                },
              },
            },
          },
          responses: {
            "200": { description: "Jogada aceita.", content: { "application/json": { schema: { $ref: "#/components/schemas/ResultadoJogada" } } } },
            "400": { description: "Corpo inválido.", content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } } },
            "404": { description: "Partida não encontrada.", content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } } },
            "422": { description: "A regra do jogo recusou a jogada.", content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } } },
          },
        },
      },
    },
    components: {
      parameters: {
        PartidaId: { name: "id", in: "path", required: true, schema: { type: "string" } },
      },
      schemas: {
        Erro: {
          type: "object",
          properties: { erro: { type: "string" } },
          required: ["erro"],
        },
        Saude: {
          type: "object",
          properties: {
            status: { type: "string", example: "ok" },
            banco: { type: "string", example: "postgres" },
          },
        },
        NovaPartida: {
          type: "object",
          required: ["tipo", "jogadores"],
          properties: {
            tipo: { type: "string", enum: [...TIPOS_DE_JOGO] },
            variante: { type: "string", example: "classica" },
            jogadores: {
              type: "array",
              minItems: 2,
              maxItems: 4,
              items: {
                type: "object",
                required: ["nome"],
                properties: { nome: { type: "string" } },
              },
            },
          },
        },
        Jogada: {
          type: "object",
          required: ["jogadorId"],
          properties: {
            jogadorId: { type: "string" },
            origem: { oneOf: [{ $ref: "#/components/schemas/Posicao" }, { type: "string", example: "e2" }] },
            destino: { oneOf: [{ $ref: "#/components/schemas/Posicao" }, { type: "string", example: "e4" }] },
            pecaId: { type: "string" },
            acao: { type: "string", enum: ["rolar", "mover"] },
          },
        },
        Posicao: {
          type: "object",
          required: ["linha", "coluna"],
          properties: {
            linha: { type: "integer", minimum: 0 },
            coluna: { type: "integer", minimum: 0 },
          },
        },
        JogoCatalogo: {
          type: "object",
          properties: {
            tipo: { type: "string" },
            nome: { type: "string" },
            resumo: { type: "string" },
            minimoJogadores: { type: "integer" },
            maximoJogadores: { type: "integer" },
            variantes: { type: "array", items: { type: "object" } },
          },
          example: catalogo[0],
        },
        Partida: { type: "object", description: "Estado público da partida, incluindo visual, histórico e a explicação dos padrões usados." },
        ResultadoJogada: {
          type: "object",
          properties: {
            valida: { type: "boolean" },
            mensagem: { type: "string" },
            partida: { $ref: "#/components/schemas/Partida" },
          },
        },
      },
    },
  };
}
