Each end user of your application gets their own **user graph**, found by your own ID for them. Keep the returned `id`: memory and search calls take it.

<endpoint: POST /v1/users — Get or create the graph for one of your users>

Returns the user's graph, creating it on the first call. Calling it again with the same `user_id` is safe: it returns the same graph and keeps its original `name`.

#### Request body

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `user_id` | string | yes | | Your own ID for the user, 1–255 characters after trimming |
| `name` | string or null | no | `null` | A display name, 1–255 characters; ignored when the graph already exists |

#### Responses

| Status | When | Body |
|---|---|---|
| `201` | The graph was created | The graph |
| `200` | The user already had a graph | The same graph |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `422` | A missing `user_id`, a blank or too long value, or an unknown field | A list of problems |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl -i http://localhost:8000/v1/users \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "alice", "name": "Alice"}'
```

```python tab=Python
graph = await client.users.create(user_id="alice", name="Alice")
print(graph.id, graph.kind)
```

```json title=Response · 201 Created
{
  "id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
  "kind": "user",
  "name": "Alice",
  "created_at": "2026-12-10T16:00:04.218733Z"
}
```

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | The graph's ID, used by memory and search routes |
| `kind` | string | `user` here; `shared` for graphs made with `POST /v1/graphs` |
| `name` | string or null | The display name given when the graph was created |
| `created_at` | ISO 8601 time | When the graph was created |
