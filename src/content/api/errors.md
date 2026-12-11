Errors return a JSON body with a `detail` field. Request-validation errors list each problem as `{loc, msg, type}`.

- `401`: a missing, invalid, or revoked key or token.
- `404`: an unknown graph or episode, or one owned by another application.
- `409`: an idempotency key reused with different data, or a request still in progress. Retry with the same key and body.
- `422`: an invalid request body, unknown field, or malformed UUID. An episode whose extracted attributes do not match the graph's config also returns `422`.
- `502`: the model provider or Neo4j failed, or search returned a result outside the selected graphs.
- `503`: Postgres or Neo4j is unavailable.

When ingestion fails after the source is saved, the error also includes its `episode_id` and last known `status`:

```json
{"detail": "...", "episode_id": "<kairos-episode-uuid>", "status": "failed"}
```

Fix the cause, then retry the episode with `POST /v1/graphs/{graph_id}/episodes/{episode_id}/retry`. Kairos does not retry automatically.
