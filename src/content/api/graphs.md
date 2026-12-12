A graph holds memories: a **user graph** for one end user of your application, or a **shared graph** for knowledge many users read. Keep the returned `id` for memory and search calls.

<endpoint: POST /v1/users — Get or create the graph for one of your users>

```bash
curl -i http://localhost:8000/v1/users \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "alice", "name": "Alice"}'
```

```json
{
  "id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
  "kind": "user",
  "name": "Alice",
  "created_at": "2026-12-10T16:00:04.218733Z"
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `user_id` | string | yes | Your own ID for the user, 1–255 characters |
| `name` | string or null | no | A display name, 1–255 characters |

The first call returns `201 Created`. Later calls with the same `user_id` return `200` and the same graph, keeping its original `name`.

<endpoint: POST /v1/graphs — Create a shared graph>

```bash
curl -i http://localhost:8000/v1/graphs \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: acme-handbook-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme handbook"}'
```

```json
{
  "id": "2d7c91b3-5e08-4f6a-b1c4-93a0e8d25f17",
  "kind": "shared",
  "name": "Acme handbook",
  "created_at": "2026-12-10T16:01:37.904112Z"
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string or null | no | 1–255 characters, unique within the application |

The `Idempotency-Key` header is required. Sending the same key and body again within 24 hours returns the saved response; a different body with the same key, or a name already in use, returns `409`.

<endpoint: GET /v1/graphs — List the application's graphs>

Returns every graph the key's application owns, oldest first, each with the same four fields as above.

<endpoint: GET /v1/graphs/{graph_id} — Read one graph>

Returns one graph's `id`, `kind`, `name`, and `created_at`, or `404` if the application does not own it.

### Ingestion config

Each graph can store a config that steers extraction: custom entity and edge types, which edges may join which entities, entity types to skip, and free-text `instructions`.

- `GET /v1/graphs/{graph_id}/ingestion-config` returns the config, or an empty one.
- `PATCH /v1/graphs/{graph_id}/ingestion-config` merges a partial config into the stored one.
- `DELETE /v1/graphs/{graph_id}/ingestion-config` clears it.
- `POST /v1/graphs/{graph_id}/ingestion-config/auto` reviews the graph's recent memories and proposes a config, tested against the current one before it is saved.

Prefer types without custom fields, with clear descriptions and `instructions`: in our tests, custom fields raised input tokens per memory by about 1.6–1.8× without improving recall.
