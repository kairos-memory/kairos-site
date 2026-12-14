An episode is one memory: a piece of source content, such as a note, a chat message, or a JSON record. Kairos saves the source in Postgres, then extracts its entities and facts into the graph, using the graph's [ingestion config](#/api/ingestion-config) if it has one.

Each episode has a `status`:

| Status | Meaning |
|---|---|
| `pending` | Saved, and extraction has not been confirmed yet |
| `succeeded` | Its entities and facts are in the graph |
| `failed` | Extraction failed; `status_detail` says why, and it can be retried |
| `deleted` | Removed from the graph; the source stays readable |

<endpoint: POST /v1/graphs/{graph_id}/episodes — Save a memory>

Saves the source, then extracts its entities and facts before responding, so the request can take a while. A JSON array becomes one episode, not a batch.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Headers

| Header | Required | Notes |
|---|---|---|
| `Idempotency-Key` | yes | 1–255 characters, not blank. The same key and body within 24 hours return the saved result instead of extracting again |

#### Request body

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `name` | string | yes | | A short label; not blank |
| `content` | string, object, or array | yes | | See the table below |
| `type` | string | yes | | `text`, `message`, or `json` |
| `source_description` | string | no | `""` | Where the content came from, such as `slack` |
| `reference_time` | ISO 8601 time | no | the request time | When it happened, such as a message's sent time. A time without an offset is read as UTC |

| `type` | `content` | Example |
|---|---|---|
| `text` | A string that is not blank | `"Alice joined Acme as a data engineer in Vancouver."` |
| `message` | A string of conversation turns, each starting with the speaker | `"Alice: I start at Acme on Monday.\nBob: Congrats!"` |
| `json` | A non-empty object or array, with finite numbers only | `{"employee": "Alice", "company": "Acme", "city": "Vancouver"}` |

#### Responses

| Status | When | Body |
|---|---|---|
| `201` | The episode was saved and extracted | `{"id", "status"}` |
| `200` | The same key and body were sent again; nothing was extracted | `{"id", "status"}` from the first request |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `409` | The key was used with a different body, or a request with the key is still running | `{"detail": "Idempotency key already used with different data"}` and similar |
| `422` | An invalid body or `Idempotency-Key`; or the extracted data did not fit the graph's config | A list of problems; the second case also has `episode_id` and `status: "failed"` |
| `500` | An unexpected ingestion failure | `{"detail", "episode_id", "status"}` |
| `502` | Extraction failed at the model provider or Neo4j, or could not be confirmed | `{"detail", "episode_id", "status"}` |
| `503` | Postgres is unavailable | `{"detail"}`, plus `episode_id` and `status` once the source was saved |

When an error carries an `episode_id`, the source is saved: fix the cause and [retry](#/api/post-v1-graphs-graph-id-episodes-episode-id-retry) it rather than sending it again with a new key.

#### Example

```bash tab=cURL
curl -i http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: alice-vancouver-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Team update", "type": "text",
       "content": "Alice joined Acme as a data engineer in Vancouver.",
       "source_description": "slack", "reference_time": "2025-03-03T09:00:00Z"}'
```

```python tab=Python
from datetime import datetime, timezone

memory = await client.episodes.create(
    "Team update",
    "Alice joined Acme as a data engineer in Vancouver.",
    "text",
    source_description="slack",
    reference_time=datetime(2025, 3, 3, 9, 0, tzinfo=timezone.utc),
    graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
    idempotency_key="alice-vancouver-1",
)
```

```json title=Response · 201 Created
{"id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38", "status": "succeeded"}
```

Alice's move is a second episode, with its own key and a later `reference_time`. Search then shows both facts with the dates each was true:

```bash tab=cURL
curl -i http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: alice-berlin-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Team update", "type": "text",
       "content": "Alice moved to Acme'\''s Berlin office.",
       "source_description": "slack", "reference_time": "2026-01-12T09:00:00Z"}'
```

```python tab=Python
memory = await client.episodes.create(
    "Team update",
    "Alice moved to Acme's Berlin office.",
    "text",
    source_description="slack",
    reference_time=datetime(2026, 1, 12, 9, 0, tzinfo=timezone.utc),
    graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
    idempotency_key="alice-berlin-1",
)
```

<endpoint: GET /v1/graphs/{graph_id}/episodes — List a graph's memories>

Lists episodes newest first, without their content.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Query parameters

| Parameter | Type | Required | Default | Notes |
|---|---|---|---|---|
| `limit` | integer | no | `20` | 1–100 episodes per page |
| `last_episode_created_at` | ISO 8601 time | no | | From the previous page's response; must include a time zone |
| `last_episode_id` | UUID | no | | From the previous page's response |

Send both `last_*` parameters or neither. When there are more episodes, the response sets them for the next page; on the last page they are `null`.

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The application owns the graph | A page of episodes |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `422` | `limit` out of range, only one `last_*` parameter, or a time without a zone | A list of problems |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl "http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes?limit=20" \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
page = await client.episodes.list(graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94", limit=20)
while True:
    for episode in page.items:
        print(episode.reference_time, episode.status, episode.name)
    if page.last_episode_id is None:
        break
    page = await client.episodes.list(
        graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
        last_episode_created_at=page.last_episode_created_at,
        last_episode_id=page.last_episode_id,
    )
```

```json title=Response · 200 OK
{
  "items": [
    {
      "id": "e8a3d2c7-1f4b-4a90-b6d5-7c2e9f0a1b36",
      "name": "Team update",
      "type": "text",
      "created_at": "2026-12-10T16:03:51.402277Z",
      "reference_time": "2026-01-12T09:00:00Z",
      "status": "succeeded"
    },
    {
      "id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38",
      "name": "Team update",
      "type": "text",
      "created_at": "2026-12-10T16:02:11.835014Z",
      "reference_time": "2025-03-03T09:00:00Z",
      "status": "succeeded"
    }
  ],
  "last_episode_created_at": null,
  "last_episode_id": null
}
```

<endpoint: GET /v1/graphs/{graph_id}/episodes/{episode_id} — Read one memory>

Returns one episode with its content.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |
| `episode_id` | UUID | An episode in that graph |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The episode exists in the graph | The episode |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph or episode | `{"detail": "Graph not found"}` or `{"detail": "Episode not found"}` |
| `422` | An ID is not a UUID | A list of problems |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes/c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38 \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
episode = await client.episodes.get(
    graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
    episode_id="c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38",
)
```

```json title=Response · 200 OK
{
  "id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38",
  "graph_id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
  "name": "Team update",
  "content": "Alice joined Acme as a data engineer in Vancouver.",
  "type": "text",
  "source_description": "slack",
  "reference_time": "2025-03-03T09:00:00Z",
  "created_at": "2026-12-10T16:02:11.835014Z",
  "status": "succeeded",
  "status_detail": null
}
```

`status_detail` explains a failed or unconfirmed episode, and is `null` otherwise.

<endpoint: POST /v1/graphs/{graph_id}/episodes/{episode_id}/retry — Retry a failed memory, or confirm a pending one>

Uses the saved source, so there is no body. It extracts a `failed` episode again with the graph's current config, checks whether a `pending` one reached the graph, and returns a `succeeded` one as it is. Kairos never retries on its own.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |
| `episode_id` | UUID | An episode in that graph |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The episode is now, or already was, `succeeded` | `{"id", "status"}` |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph or episode | `{"detail": "Graph not found"}` or `{"detail": "Episode not found"}` |
| `409` | The episode is deleted or cannot be retried, a retry of it is already running, or a pending one is still unresolved | `{"detail", "episode_id", "status"}` |
| `422` | An ID is not a UUID, or the extracted data did not fit the graph's config | A list of problems |
| `500`, `502`, `503` | As for saving a memory | `{"detail", "episode_id", "status"}` |

#### Example

```bash tab=cURL
curl -X POST http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes/c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38/retry \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
result = await client.episodes.retry(
    graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
    episode_id="c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38",
)
```

```json title=Response · 200 OK
{"id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38", "status": "succeeded"}
```

<endpoint: DELETE /v1/graphs/{graph_id}/episodes/{episode_id} — Remove a memory from the graph>

Removes the episode from the graph, with the facts and entities only it supports; facts other episodes also support are kept. The source stays readable with status `deleted`. Deleting a pending, failed, or already deleted episode also succeeds.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |
| `episode_id` | UUID | An episode in that graph |

#### Responses

| Status | When | Body |
|---|---|---|
| `204` | The episode is removed from the graph | None |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph or episode | `{"detail": "Graph not found"}` or `{"detail": "Episode not found"}` |
| `422` | An ID is not a UUID | A list of problems |
| `503` | Postgres or Neo4j is unavailable; send the delete again | `{"detail": "Graph database unavailable; retry the delete"}` |

#### Example

```bash tab=cURL
curl -X DELETE http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes/c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38 \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
await client.episodes.delete(
    graph_id="8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
    episode_id="c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38",
)
```
