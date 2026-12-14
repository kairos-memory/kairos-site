`search` takes the same options as [the API's search](#/api/search): `limit` (1–50 per scope, default 20), `preset` (`fast`, `balanced`, or `accurate`; default `balanced`), and `scopes` (any of `facts`, `entities`, `episodes`; default facts only). `graph_ids` takes 1–20 graph IDs, as strings or `UUID`s.

```python
results = await client.search(
    "Where does Alice work?",
    limit=5,
    preset="accurate",
    graph_ids=[graph_id],
    scopes=["facts", "entities"],
)
for fact in results.facts:
    status = "current" if fact.invalid_at is None else f"until {fact.invalid_at:%Y-%m-%d}"
    print(f"{fact.fact} ({status})")
for entity in results.entities:
    print(entity.name, entity.types, entity.attributes)
```

```text
Alice works at Acme's Berlin office. (current)
Alice works at Acme as a data engineer in Vancouver. (until 2026-01-12)
Alice ['Person'] {}
Acme ['Company'] {}
Berlin ['City'] {'country': 'Germany'}
```

The output is illustrative. An entity's `types` are its [ingestion config](#/sdk/ingestion-config) types, and its `attributes` hold the fields extracted for it, so a graph without a config returns empty lists and dicts. Facts with `context` set to `True` were added by `balanced` and `accurate` near the top fact, after the ranked ones.

`get_context` takes the same `query`, `graph_ids`, `limit` (default 15), and `preset`, and returns one prompt-ready string:

```python
context = await client.get_context("Where does Alice work?", graph_ids=[graph_id])
prompt = f"{context.context}\n\nQuestion: Where does Alice work?"
```

`context.context` is an empty string when nothing matched. Its format is shown under [Search](#/api/search).
