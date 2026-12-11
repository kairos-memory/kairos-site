A knowledge graph represents information as a network of interconnected entities. Each node represents a subject while the edges between nodes represent facts that describe how these entities are related. This structure supports consolidating fragmented information around shared entities.

<visual: a small labeled diagram of two nodes connected by an edge>

A temporal knowledge graph attaches a timestamp to nodes or edges in order to record one of two things: when information was entered into the system, or when a fact became true in real life.

<visual: the same diagram with one timestamp added>

A bi-temporal knowledge graph tracks both system time and real-world validity time. Kairos uses its bi-temporal graph to record when a fact enters the system, when it becomes true in the real world, and as the world changes Kairos updates the validity of existing facts.

<visual: the same diagram with timestamps for both real-world validity and entry time>

### Retrieval

During retrieval, a combination of BM25 (keyword search), vector similarity, and graph traversal is used to search context. Graph traversal enables discovery of interconnected facts that may have been overlooked by the first two methods. The retrieved context can be further refined using the validity window associated with facts to reflect the time period in question.

<visual: the graph database growing with each episode>

```
Episode 1: Alice: "I work at Shopify!" (Sept 14, 2024)
  [Alice] --WORKS_AT--> [Shopify]
            - valid_at: Sept 14, 2024

Episode 2: Bob (re: Alice): "she's leaking company secrets to Zep" (May 12, 2025)
  [Alice] --WORKS_AT--------------------> [Shopify]
            - valid_at: Sept 14, 2024
          --LEAKING_COMPANY_SECRETS_TO--> [Zep]
            - valid_at: May 12, 2025

Episode 3: Alice: "I just got fired" (May 13, 2025)
  [Alice] --WORKS_AT--------------------> [Shopify]
            - valid_at: Sept 14, 2024; invalid_at: May 13, 2025
          --LEAKING_COMPANY_SECRETS_TO--> [Zep]
            - valid_at: May 12, 2025
          --FIRED_FROM------------------> [Shopify]
            - valid_at: May 13, 2025
```

The difference that structure makes, for Episode 3 (Alice: "I just got fired from Shopify"):

1. Extract and resolve entities from the episode.
   The [Alice] and [Shopify] nodes are reused.
2. Extract facts from the episode.
   [Alice]--FIRED_FROM-->[Shopify]
3. Start from the extracted nodes, and find facts that (a) touch the extracted entity nodes and (b) are semantically similar to the new episode.
   [Alice]--WORKS_AT-->[Shopify]
4. Use an LLM to judge whether the old facts are invalidated by the new fact.
   [Alice]--WORKS_AT-->[Shopify] is invalidated, and marked invalid_at.
