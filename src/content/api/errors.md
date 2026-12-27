Errors return a JSON body with a `detail` field, usually a sentence:

```json
{"detail": "Graph not found"}
```

Request-validation errors return `422` and list each problem instead:

```json
{"detail": [{"loc": ["body", "graph_ids"], "msg": "Field required", "type": "missing"}]}
```

| Status | When |
|---|---|
| `401` | A missing, invalid, or revoked key or token |
| `404` | An unknown graph or memory, or one owned by another application; on management routes, an unknown application, key, or token |
| `409` | An idempotency key reused with a different body or still in progress, a shared graph name already in use, a memory that cannot be retried, an auto-config that cannot run, or revoking the last admin token |
| `422` | An invalid request body, unknown field, or malformed ID; also a memory whose extracted attributes do not match the graph's config |
| `500` | An unexpected failure while saving or retrying a memory |
| `502` | The model provider or Neo4j failed, or search returned a result outside the selected graphs |
| `503` | Postgres or Neo4j is unavailable |

When saving a memory fails after its source is stored, the error also carries its `episode_id` and last known `status`:

```json
{"detail": "...", "episode_id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38", "status": "failed"}
```

Fix the cause, then retry the memory with `POST /v1/graphs/{graph_id}/episodes/{episode_id}/retry`. Kairos does not retry automatically, and the API has no rate limit of its own: it saves one memory at a time.
