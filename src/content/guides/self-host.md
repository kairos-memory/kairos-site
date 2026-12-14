Kairos runs on your own machine or server with Docker Compose. You need Docker with Compose, [`uv`](https://docs.astral.sh/uv/) for the host CLI, and an OpenAI API key. Embeddings run in a local container, so no other model provider is needed.

```bash
git clone https://github.com/kairos-memory/kairos.git
cd kairos
cp .env.example .env
```

In `.env`, replace the three placeholders with your own values:

```bash
OPENAI_API_KEY=your-openai-api-key
NEO4J_PASSWORD=change-me-local-password
POSTGRES_PASSWORD=change-me-local-postgres-password
```

Database passwords may contain only letters, digits, and `- . _ ~`, and the Neo4j password must be at least eight characters.

### Start Kairos

```bash
docker compose --profile mcp up -d --build --wait
```

The `mcp` profile starts the MCP server alongside the API. Every port listens on this machine only:

| Service | Address | What it does |
|---|---|---|
| API and dashboard | `http://localhost:8000` | The HTTP API; the dashboard is at `/dashboard/` |
| MCP server | `http://localhost:8001/mcp` | Memory tools for AI agents |
| Postgres | `127.0.0.1:15432` | Applications, keys, and every memory's source content |
| Neo4j | `127.0.0.1:17474`, `17687` | The knowledge graphs (Browser and Bolt) |
| Embeddings | `127.0.0.1:18080` | A local `BAAI/bge-base-en-v1.5` model |

Check that the API is up:

```bash
curl http://localhost:8000/health
```

```json
{"status": "ok"}
```

### Serve it over HTTPS

To run Kairos on a domain instead, point the hostname at the server, set `KAIROS_DOMAIN`, `KAIROS_DASHBOARD_USER`, and `KAIROS_DASHBOARD_PASSWORD_HASH` in `.env` (generate the hash with `docker run --rm -it caddy:2 caddy hash-password` and keep it in single quotes), and start with `--profile https`. Caddy gets a certificate and serves the dashboard behind a password, MCP at `/mcp`, and the data API for requests that carry an API key. The [deployment guide](https://github.com/kairos-memory/kairos#deployment) has the details.

### Server settings

These optional variables in `.env` change how Kairos behaves. Restart the API after changing one: `docker compose up -d api`.

| Variable | Default | Effect |
|---|---|---|
| `KAIROS_EXTRACT_REASONING` | `low` | Reasoning effort for entity and fact extraction: `none`, `minimal`, `low`, `medium`, `high`, or `auto` for Graphiti's own setting. Any other value stops the API at startup |
| `KAIROS_PROMPT_CACHE` | on | Lays out extraction prompts so the model provider can cache them; `0` turns it off |
| `KAIROS_AUTO_CONFIG` | off | `1` runs [auto-config](#/api/post-v1-graphs-graph-id-ingestion-config-auto) in the background after a graph's 5th and 10th succeeded memories |
| `KAIROS_ANSWER_MODEL` | `gpt-6-luna` | The model the dashboard uses to preview answers |
| `KAIROS_DEV` | `0` | `1` turns on the developer UI |

No variable chooses the extraction model: Kairos uses Graphiti's default, `gpt-6-luna`, through your `OPENAI_API_KEY`. Embeddings always come from the local `embeddings` service with `BAAI/bge-base-en-v1.5`: Compose sets the API's `EMBEDDING_BASE_URL` itself, and the model is fixed in code.
