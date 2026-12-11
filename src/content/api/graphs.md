A graph holds one memory: a **user graph** for one end user of your application, or a **shared graph** for knowledge many users read. Creating a graph stores its identity and metadata in Postgres; keep the returned `id` for episode and search calls.

For a user graph, use `/v1/users`. Calling it again for the same `user_id` returns the same graph:

```bash
curl -i http://127.0.0.1:8000/v1/users \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user-123", "name": "Alice"}'
```

For a shared graph, use `/v1/graphs` with an idempotency key:

```bash
curl -i http://127.0.0.1:8000/v1/graphs \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: example-shared-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Team knowledge"}'
```

- `GET /v1/graphs` lists the application's graphs in the order they were created. Each has `id`, `kind`, `name`, and `created_at`.
- `GET /v1/graphs/{graph_id}` returns one graph's metadata.

### Ingestion config

Each graph can store a config for extraction: custom entity and edge types, relationship maps, excluded entities, and extraction `instructions`.

- `GET /v1/graphs/{graph_id}/ingestion-config` returns the config, or an empty one.
- `PATCH /v1/graphs/{graph_id}/ingestion-config` merges a partial config into the stored one.
- `DELETE /v1/graphs/{graph_id}/ingestion-config` clears it.
- `POST /v1/graphs/{graph_id}/ingestion-config/auto` reviews the graph's recent episodes and proposes a config, tested against the current one before it is saved.

Prefer types without custom fields, with clear descriptions and `instructions`: in our tests, custom fields raised input tokens per episode by about 1.6–1.8× without improving recall.
