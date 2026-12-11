An episode is one piece of source content: text, JSON, or a conversation message. Kairos saves it in Postgres, then extracts its entities and facts into the graph. The request waits for extraction and returns `201 Created`:

```bash
curl -i http://127.0.0.1:8000/v1/graphs/GRAPH_UUID/episodes \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Idempotency-Key: handbook-submission-1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Company overview", "type": "text",
       "content": "Acme Example builds fictional office tools in Vancouver.",
       "source_description": "Example handbook"}'
```

```json
{"id": "<kairos-episode-uuid>", "status": "succeeded"}
```

- `type` is `text`, `json`, or `message`. A JSON array becomes one episode, not a batch.
- `reference_time` is when the content happened, such as a message's sent time. It defaults to now, in UTC.
- The `Idempotency-Key` header is required. Repeating the same key and body within 24 hours returns the saved result without extracting again.

### Read, retry, and delete

- `GET /v1/graphs/{graph_id}/episodes` lists submissions newest first, 20 per page by default, without their content.
- `GET /v1/graphs/{graph_id}/episodes/{episode_id}` returns one episode with its content and status.
- `POST /v1/graphs/{graph_id}/episodes/{episode_id}/retry` lets Kairos choose: recover a `pending` episode, ingest a `failed` one again, or return a `succeeded` one as it is.
- `DELETE /v1/graphs/{graph_id}/episodes/{episode_id}` removes the episode's memories from the graph: the facts and entities only it supports. The source stays readable with status `deleted`.
