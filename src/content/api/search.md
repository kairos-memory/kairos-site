Search one to twenty graphs the application owns:

```bash
curl -sS http://127.0.0.1:8000/v1/search \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "Where does Alice work?",
       "graph_ids": ["USER_GRAPH_UUID", "SHARED_GRAPH_UUID"],
       "limit": 5, "scopes": ["facts", "entities", "episodes"]}'
```

The response always has `facts`, `entities`, and `episodes` lists; `scopes` defaults to `["facts"]`. Each fact carries its source `episode_ids` and four times:

- `valid_at` and `invalid_at`: when the fact became true and stopped being true in the world.
- `created_at` and `expired_at`: when Kairos recorded the fact and when it retired it.

Superseded facts stay eligible, so read the time fields before treating a fact as current.

### Presets

- `fast`: BM25 keyword search and vector similarity, combined with reciprocal rank fusion.
- `balanced` (the default): `fast` plus context facts, up to five facts within two hops of each graph's top fact.
- `accurate`: adds breadth-first graph traversal and a cross-encoder that reranks facts.

### Context blocks

`POST /v1/search/context` returns one ready-to-paste block of dated facts and verbatim excerpts from the top source episodes:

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
