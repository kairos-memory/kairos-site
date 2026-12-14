The Kairos API speaks JSON over HTTP. On a local install every route is under `http://localhost:8000`, and the examples on this page use that address with your key in `$KAIROS_API_KEY`.

On an HTTPS deployment, the graph, user, ingestion config, memory, and search routes below also answer at `https://<KAIROS_DOMAIN>` for requests that send an API key. `/health`, the interactive docs, and the management routes stay reachable only on the host.

The running example follows one end user, Alice: she joins Acme in Vancouver, later moves to the Berlin office, and search shows both facts with the dates each was true.

| Method | Path | What it does |
|---|---|---|
| `POST` | `/v1/users` | Get or create a user's graph |
| `POST` | `/v1/graphs` | Create a shared graph |
| `GET` | `/v1/graphs` | List the application's graphs |
| `GET` | `/v1/graphs/{graph_id}` | Read one graph |
| `GET` | `/v1/graphs/{graph_id}/ingestion-config` | Read a graph's ingestion config |
| `PATCH` | `/v1/graphs/{graph_id}/ingestion-config` | Set or update the ingestion config |
| `DELETE` | `/v1/graphs/{graph_id}/ingestion-config` | Clear the ingestion config |
| `POST` | `/v1/graphs/{graph_id}/ingestion-config/auto` | Propose a config from recent memories |
| `POST` | `/v1/graphs/{graph_id}/episodes` | Save a memory |
| `GET` | `/v1/graphs/{graph_id}/episodes` | List a graph's memories |
| `GET` | `/v1/graphs/{graph_id}/episodes/{episode_id}` | Read one memory |
| `POST` | `/v1/graphs/{graph_id}/episodes/{episode_id}/retry` | Retry a failed memory, or confirm a pending one |
| `DELETE` | `/v1/graphs/{graph_id}/episodes/{episode_id}` | Remove a memory from the graph |
| `POST` | `/v1/search` | Search facts, entities, and memories |
| `POST` | `/v1/search/context` | Get a ready-to-paste context block |
| `GET` | `/health` | Check that the API is up (no key needed) |

The running API also serves its full reference, including the routes this page leaves out, at `http://localhost:8000/docs` (Swagger), `/redoc`, and `/openapi.json`.
