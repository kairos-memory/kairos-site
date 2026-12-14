<endpoint: POST /v1/search — Search facts, entities, and memories>

```bash
curl -sS http://localhost:8000/v1/search \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "Where does Alice work?",
       "graph_ids": ["8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94"],
       "limit": 5}'
```

```json
{
  "facts": [
    {
      "id": "5a9e2c14-3b7f-4d08-a6e1-f20c8d4b7a53",
      "fact": "Alice works at Acme's Berlin office.",
      "graph_id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
      "episode_ids": ["e8a3d2c7-1f4b-4a90-b6d5-7c2e9f0a1b36"],
      "created_at": "2026-12-10T16:03:58.117402Z",
      "reference_time": "2026-01-12T09:00:00Z",
      "valid_at": "2026-01-12T09:00:00Z",
      "invalid_at": null,
      "expired_at": null,
      "score": 0.0328,
      "context": false
    },
    {
      "id": "0f6b8d21-9c3e-47a5-b2d4-6e1a7c9f3b80",
      "fact": "Alice works at Acme as a data engineer in Vancouver.",
      "graph_id": "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
      "episode_ids": ["c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38"],
      "created_at": "2026-12-10T16:02:19.560871Z",
      "reference_time": "2025-03-03T09:00:00Z",
      "valid_at": "2025-03-03T09:00:00Z",
      "invalid_at": "2026-01-12T09:00:00Z",
      "expired_at": "2026-12-10T16:03:58.117402Z",
      "score": 0.0323,
      "context": false
    }
  ],
  "entities": [],
  "episodes": []
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `query` | string | yes | What to look for, in plain language |
| `graph_ids` | array of IDs | yes | 1–20 graphs the application owns |
| `limit` | integer | no | 1–50; defaults to 20 |
| `preset` | string | no | `fast`, `balanced` (the default), or `accurate` |
| `scopes` | array of strings | no | Any of `facts`, `entities`, `episodes`; defaults to `["facts"]` |

The response always has `facts`, `entities`, and `episodes` lists, filled for the scopes you asked for. Each fact carries the memories it came from (`episode_ids`) and four times:

- `valid_at` and `invalid_at`: when the fact became true and stopped being true in the world.
- `created_at` and `expired_at`: when Kairos recorded the fact and when it retired it.

Superseded facts stay in results, as Alice's Vancouver job does above, so read the time fields before treating a fact as current. A `score` only ranks results within one response. A fact with `context: true` was added because it sits near a top fact: context facts come after the ranked ones and do not count toward `limit`.

### Presets

| Preset | Search | Facts reranked by | Context facts | Extra model calls |
|---|---|---|---|---|
| `fast` | BM25 keywords and vector similarity | reciprocal rank fusion | no | none |
| `balanced` (default) | the same as `fast` | reciprocal rank fusion | yes | none |
| `accurate` | adds breadth-first graph traversal | a cross-encoder (`gpt-4.1-mini`) | yes | one per candidate fact |

Context facts are up to five facts within two hops of each graph's top fact, added only when `facts` is in `scopes`. Entities use reciprocal rank fusion in every preset, and memories are matched on keywords only. `limit` applies to each scope separately, so `{"limit": 10, "scopes": ["facts", "entities"]}` returns up to 10 facts and 10 entities, plus any context facts.

<endpoint: POST /v1/search/context — Get a ready-to-paste context block>

Takes the same `query`, `graph_ids`, and `preset` (with `limit` defaulting to 15, and no `scopes`) and returns `{"context": "..."}`: one block of dated facts and verbatim excerpts from the top source memories, ready to place in your model's prompt:

```text
<FACTS>
- [mentioned: 2024-03-01] Alice works at Acme
- [event: 2022-01-10 | mentioned: 2022-01-15 | invalid: 2024-02-28] Alice lives in Berlin
</FACTS>

<EXCERPTS>
[Episode date: 2024-03-01]
Alice: I just started my new role at Acme today!
</EXCERPTS>
```
