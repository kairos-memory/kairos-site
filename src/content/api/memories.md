A memory is one piece of source content: text, JSON, or a conversation message. The API calls it an *episode*, so its routes end in `/episodes`. Kairos saves the source in Postgres, then extracts its entities and facts into the graph.

<endpoint: POST /v1/graphs/{graph_id}/episodes — Save a memory>

```bash
curl -i http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: alice-vancouver-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Team update", "type": "text",
       "content": "Alice joined Acme as a data engineer in Vancouver.",
       "source_description": "slack", "reference_time": "2025-03-03T09:00:00Z"}'
```

```json
{"id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38", "status": "succeeded"}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | A short label; not blank |
| `content` | string, object, or array | yes | A string for `text` and `message`; a non-empty object or array for `json` |
| `type` | string | yes | `text`, `json`, or `message` |
| `source_description` | string | no | Where the content came from; defaults to `""` |
| `reference_time` | ISO 8601 time | no | When it happened, such as a message's sent time; defaults to now. A time without an offset is read as UTC |

The request waits for extraction and returns `201 Created` with the memory's `id` and `status`. A JSON array becomes one memory, not a batch.

The `Idempotency-Key` header is required, 1–255 characters. Repeating the same key and body within 24 hours returns `200` with the saved result instead of extracting again; reusing the key with a different body returns `409`.

Alice's move is a second memory, with its own key and a later `reference_time`:

```bash
  -H "Idempotency-Key: alice-berlin-1" \
  -d '{"name": "Team update", "type": "text",
       "content": "Alice moved to Acme'\''s Berlin office.",
       "source_description": "slack", "reference_time": "2026-01-12T09:00:00Z"}'
```

<endpoint: GET /v1/graphs/{graph_id}/episodes — List a graph's memories>

```bash
curl "http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/episodes?limit=20" \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```json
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

Memories come newest first, without their content. `limit` is 1–100 and defaults to 20. When there are more, the response's `last_episode_created_at` and `last_episode_id` are set: send both back as query parameters for the next page. On the last page they are `null`.

<endpoint: GET /v1/graphs/{graph_id}/episodes/{episode_id} — Read one memory>

Returns the memory with its content: `id`, `graph_id`, `name`, `content`, `type`, `source_description`, `reference_time`, `created_at`, `status` (`pending`, `succeeded`, `failed`, or `deleted`), and `status_detail`, which explains a failure.

<endpoint: DELETE /v1/graphs/{graph_id}/episodes/{episode_id} — Remove a memory from the graph>

Removes the facts and entities only this memory supports and returns `204 No Content`. The source stays readable with status `deleted`.

A memory that failed to extract can be tried again with `POST /v1/graphs/{graph_id}/episodes/{episode_id}/retry`, which recovers a `pending` one, ingests a `failed` one again, and returns a `succeeded` one as it is.
