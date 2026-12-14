A graph holds memories: a **user graph** for one end user (made with [`POST /v1/users`](#/api/users)), or a **shared graph** for knowledge many users read. Every graph belongs to the application whose key created it, and the routes below only see that application's graphs.

A graph's one setting is its [ingestion config](#/api/ingestion-config), which steers what Kairos extracts from its memories.

<endpoint: POST /v1/graphs — Create a shared graph>

Creates a graph that is not tied to one user, such as a company handbook that several users' searches include.

#### Headers

| Header | Required | Notes |
|---|---|---|
| `Idempotency-Key` | yes | 1–255 characters, not blank. The same key and body within 24 hours return the saved response instead of creating a second graph |

#### Request body

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `name` | string or null | no | `null` | 1–255 characters, unique within the application |

#### Responses

| Status | When | Body |
|---|---|---|
| `201` | The graph was created, or the same key and body were sent again | The graph |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `409` | The key was used with a different body, a request with the key is still running, or the name is taken | `{"detail": "Graph name already exists"}` and similar |
| `422` | A missing or blank `Idempotency-Key`, an invalid `name`, or an unknown field | A list of problems, or `{"detail": "Invalid Idempotency-Key"}` |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl -i http://localhost:8000/v1/graphs \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: acme-handbook-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme handbook"}'
```

```python tab=Python
handbook = await client.graphs.create(name="Acme handbook", idempotency_key="acme-handbook-1")
```

```json title=Response · 201 Created
{
  "id": "2d7c91b3-5e08-4f6a-b1c4-93a0e8d25f17",
  "kind": "shared",
  "name": "Acme handbook",
  "created_at": "2026-12-10T16:01:37.904112Z"
}
```

The SDK makes a random key when you leave out `idempotency_key`, so only a key you choose yourself makes a retry safe.

<endpoint: GET /v1/graphs — List the application's graphs>

Returns every user and shared graph the key's application owns, oldest first. It takes no parameters.

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The key is valid | An array of graphs, possibly empty |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl http://localhost:8000/v1/graphs \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
for graph in await client.graphs.list():
    print(graph.kind, graph.name, graph.id)
```

```json title=Response · 200 OK
[
  {"id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94", "kind": "user", "name": "Alice", "created_at": "2026-12-10T16:00:04.218733Z"},
  {"id": "2d7c91b3-5e08-4f6a-b1c4-93a0e8d25f17", "kind": "shared", "name": "Acme handbook", "created_at": "2026-12-10T16:01:37.904112Z"}
]
```

<endpoint: GET /v1/graphs/{graph_id} — Read one graph>

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The application owns the graph | The graph |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `422` | `graph_id` is not a UUID | A list of problems |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94 \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
graph = await client.graphs.get("8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94")
```

```json title=Response · 200 OK
{
  "id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
  "kind": "user",
  "name": "Alice",
  "created_at": "2026-12-10T16:00:04.218733Z"
}
```
