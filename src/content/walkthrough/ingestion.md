### Available configurations

Each graph can have an ingestion config: custom entity and relationship types, plus instructions that guide extraction. Ivy could also use the auto-configuration, it proposes a config from the graph’s recent episodes, and keeps it only if an LLM judge rates it at least as good as the current one.

### Ingesting an episode

Ivy’s application saves her message with the Python SDK (or `POST /v1/graphs/{graph_id}/episodes` over HTTP):

```
episode = await client.episodes.create(
    graph_id=graph.id,
    name="Checkout rule",
    content="During checkout, review the inventory first before accepting an order.",
    type="text",
)
```

In the dashboard, the Episodes tab shows the stored original, its status, and when it was received. The Graphs tab shows the entities it produced and the facts between them, each linked back to its source episode.
