The server has three tools. Each result also carries `failed_memories`, explained under `add_memory`.

#### `list_graphs()`

Lists the graphs you can read, which of them you can write, and your name. Your agent calls it when it needs graph IDs:

```json
{
  "user": "Alice",
  "graphs": [
    {"id": "0f6e2b1c-5a7d-4c3e-8b9f-1d2a3c4e5f60", "name": "Alice", "kind": "user", "writable": true},
    {"id": "3d9a7c42-1b6e-4f08-a5d3-7e2c9b1f4a86", "name": "Platform team", "kind": "shared", "writable": true},
    {"id": "b2c4e6f8-0a1b-4c3d-9e5f-7a8b9c0d1e2f", "name": "Bob", "kind": "user", "writable": false}
  ],
  "failed_memories": []
}
```

#### `search_memory(query, graph_ids?, limit?, preset?)`

| Parameter | Default | Notes |
|---|---|---|
| `query` | required | A question or topic, such as "Who owns the ingestion worker?" |
| `graph_ids` | every graph you can read | IDs from `list_graphs`, all readable. Pass them when you can read more than 20 graphs |
| `limit` | `20` | 1–50 ranked facts |
| `preset` | `balanced` | `fast`, `balanced`, or `accurate`, as in [the API's presets](#/api/presets) |

It returns facts only, never entities or memories, in the same shape as the API's search, so one search across everyone's graphs finds what anyone recorded:

```json
{
  "facts": [
    {
      "id": "e7a1c3d5-...",
      "fact": "Alice moved the ingestion worker to its own process.",
      "graph_id": "0f6e2b1c-5a7d-4c3e-8b9f-1d2a3c4e5f60",
      "episode_ids": ["5b8d0f2a-..."],
      "created_at": "2026-12-10T16:02:20Z",
      "reference_time": "2026-12-10T16:02:11Z",
      "valid_at": "2026-12-10T16:02:11Z",
      "invalid_at": null,
      "expired_at": null,
      "score": 0.0328,
      "context": false
    }
  ],
  "entities": [],
  "episodes": [],
  "failed_memories": []
}
```

#### `add_memory(content, graph_id, entry_type)`

Saves to a graph you can write. `entry_type` decides how the content is stored:

| `entry_type` | For | Stored as |
|---|---|---|
| `report` | Your own work, in the first person: "I moved the ingestion worker to its own process." | A `message` memory with you as the speaker, `Alice: I moved…`, so the facts keep who did it |
| `knowledge` | Decisions, conventions, requirements: "Ingestion runs one memory at a time per process." | A `text` memory, exactly as written |

Each memory is named after you and the time, in UTC, with `source_description` `Added by Alice through the Kairos MCP server`. The tool returns as soon as the save is scheduled, without waiting for extraction:

```json
{
  "graph_id": "0f6e2b1c-5a7d-4c3e-8b9f-1d2a3c4e5f60",
  "name": "Alice 2026-12-10T16:02:11Z",
  "status": "scheduled",
  "failed_memories": []
}
```

If the background save fails, the next successful tool call's `failed_memories` reports it once, as `Could not confirm the save for Alice 2026-12-10T16:02:11Z in graph 0f6e2b1c-….` The memory may still have been stored, so check the dashboard before saving it again. These notices are kept in the MCP server's memory and are lost if it restarts.
