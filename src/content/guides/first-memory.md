With the MCP server connected, saving a memory is one sentence to your agent. In Claude Code, tell it something worth keeping:

```text
> Remember that Alice joined Acme as a data engineer in Vancouver.

  kairos - add_memory (MCP)
    content: "Alice joined Acme as a data engineer in Vancouver."
    graph_id: "<your work graph>"
    entry_type: "knowledge"
  ⎿ {"graph_id": "<your work graph>", "name": "<your name> 2026-12-10T16:02:11Z", "status": "scheduled", "failed_memories": []}
```

`add_memory` returns at once with `status: "scheduled"` while Kairos extracts the memory's entities and facts in the background. If a save fails, the next tool result lists it under `failed_memories`.

Later, tell it the news:

```text
> Remember that Alice moved to Acme's Berlin office.
```

Then ask:

```text
> Where does Alice work?

  kairos - search_memory (MCP)
    query: "Where does Alice work?"
  ⎿ facts:
      "Alice works at Acme's Berlin office."       valid_at 2026-12-11  invalid_at null
      "Alice works at Acme in Vancouver."          valid_at 2026-12-10  invalid_at 2026-12-11

  Alice works at Acme's Berlin office. She was previously based in Vancouver.
```

The Vancouver fact is not deleted: Kairos marks when it stopped being true with `invalid_at`, so your agent can answer both "where does Alice work?" and "where did she work before?". The exact sentences and dates above are an illustration; Kairos words each fact itself and dates it from when you saved it.

To do the same from your own code, use the SDK from the previous step or the [HTTP API](#/api).
