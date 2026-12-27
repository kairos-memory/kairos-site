The Kairos API speaks JSON over HTTP. On a local install every route is under `http://localhost:8000`, and the examples use that address with your key in `$KAIROS_API_KEY`.

On an HTTPS deployment, the user, graph, ingestion config, episode, and search routes also answer at `https://<KAIROS_DOMAIN>` for requests that send an API key. `/health`, the interactive docs, and the management routes stay reachable only on the host.

Each route has cURL and Python tabs; choosing one switches every example on the site. The Python examples use the [SDK](#/sdk) with a client opened once:

```python title=Python
import os

from kairos_sdk import AsyncKairos

client = AsyncKairos(api_key=os.environ["KAIROS_API_KEY"])
```

The running example follows one end user, Alice: she joins Acme in Vancouver, later moves to the Berlin office, and search shows both facts with the dates each was true.

### What you can configure

| Setting | Where | How |
|---|---|---|
| Entity and edge types, which edges join which entities, types to skip, extraction instructions | Per graph | [`PATCH /v1/graphs/{graph_id}/ingestion-config`](#/api/patch-v1-graphs-graph-id-ingestion-config) |
| A proposed config from the graph's own memories | Per graph | [`POST /v1/graphs/{graph_id}/ingestion-config/auto`](#/api/post-v1-graphs-graph-id-ingestion-config-auto), or `KAIROS_AUTO_CONFIG=1` on the server |
| Speed against accuracy, what to return, how many results, which graphs | Per search | `preset`, `scopes`, `limit`, and `graph_ids` on [`POST /v1/search`](#/api/post-v1-search) |
| When a memory happened, and where it came from | Per memory | `reference_time` and `source_description` on [`POST /v1/graphs/{graph_id}/episodes`](#/api/post-v1-graphs-graph-id-episodes) |
| Extraction effort, prompt caching, background auto-config, the answer model | Server | Environment variables, under [Server settings](#/guides/server-settings) |

### Routes

| Method | Path | What it does |
|---|---|---|
| `POST` | [`/v1/users`](#/api/post-v1-users) | Get or create a user's graph |
| `POST` | [`/v1/graphs`](#/api/post-v1-graphs) | Create a shared graph |
| `GET` | [`/v1/graphs`](#/api/get-v1-graphs) | List the application's graphs |
| `GET` | [`/v1/graphs/{graph_id}`](#/api/get-v1-graphs-graph-id) | Read one graph |
| `PATCH` | [`/v1/graphs/{graph_id}/ingestion-config`](#/api/patch-v1-graphs-graph-id-ingestion-config) | Set or update the ingestion config |
| `GET` | [`/v1/graphs/{graph_id}/ingestion-config`](#/api/get-v1-graphs-graph-id-ingestion-config) | Read a graph's ingestion config |
| `DELETE` | [`/v1/graphs/{graph_id}/ingestion-config`](#/api/delete-v1-graphs-graph-id-ingestion-config) | Clear the ingestion config |
| `POST` | [`/v1/graphs/{graph_id}/ingestion-config/auto`](#/api/post-v1-graphs-graph-id-ingestion-config-auto) | Propose a config from recent memories |
| `POST` | [`/v1/graphs/{graph_id}/episodes`](#/api/post-v1-graphs-graph-id-episodes) | Save a memory |
| `GET` | [`/v1/graphs/{graph_id}/episodes`](#/api/get-v1-graphs-graph-id-episodes) | List a graph's memories |
| `GET` | [`/v1/graphs/{graph_id}/episodes/{episode_id}`](#/api/get-v1-graphs-graph-id-episodes-episode-id) | Read one memory |
| `POST` | [`/v1/graphs/{graph_id}/episodes/{episode_id}/retry`](#/api/post-v1-graphs-graph-id-episodes-episode-id-retry) | Retry a failed memory, or confirm a pending one |
| `DELETE` | [`/v1/graphs/{graph_id}/episodes/{episode_id}`](#/api/delete-v1-graphs-graph-id-episodes-episode-id) | Remove a memory from the graph |
| `POST` | [`/v1/search`](#/api/post-v1-search) | Search facts, entities, and memories |
| `POST` | [`/v1/search/context`](#/api/post-v1-search-context) | Get a ready-to-paste context block |
| `POST` | [`/v1/applications`](#/api/post-v1-applications) | Create an application (admin) |
| `GET` | [`/v1/applications`](#/api/get-v1-applications) | List applications (admin) |
| `GET` | [`/v1/applications/{app_id}`](#/api/get-v1-applications-app-id) | Read one application (admin) |
| `POST` | [`/v1/applications/{app_id}/api-keys`](#/api/post-v1-applications-app-id-api-keys) | Create an API key (admin) |
| `GET` | [`/v1/applications/{app_id}/api-keys`](#/api/get-v1-applications-app-id-api-keys) | List an application's API keys (admin) |
| `POST` | [`/v1/applications/{app_id}/api-keys/{key_id}/revoke`](#/api/post-v1-applications-app-id-api-keys-key-id-revoke) | Revoke an API key (admin) |
| `POST` | [`/v1/admin-tokens`](#/api/post-v1-admin-tokens) | Create an admin token (admin) |
| `GET` | [`/v1/admin-tokens`](#/api/get-v1-admin-tokens) | List admin tokens (admin) |
| `POST` | [`/v1/admin-tokens/{token_id}/revoke`](#/api/post-v1-admin-tokens-token-id-revoke) | Revoke an admin token (admin) |
| `GET` | [`/health`](#/api/get-health) | Check that the API is up (no key needed) |

The running API also serves interactive docs with every request and response schema at `http://localhost:8000/docs` (Swagger), `/redoc`, and `/openapi.json`.

<endpoint: GET /health — Check that the API is up>

Needs no key, and answers `200` whenever the API process is running. It does not check Postgres or Neo4j.

```bash tab=cURL
curl http://localhost:8000/health
```

```python tab=Python
health = await client.health()
```

```json title=Response · 200 OK
{"status": "ok"}
```
