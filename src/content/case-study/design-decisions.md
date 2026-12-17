### Graph Isolation and Access Control

Our initial prototype stored all memory in a single graph, mixing personal preferences with established team knowledge. To separate the two, we used Graphiti’s namespaces to isolate personal and shared memory within a single Neo4j database. This allowed us to search multiple graphs simultaneously without the overhead of provisioning separate databases.

However, namespaces alone do not enforce authorization. Kairos verifies application ownership, restricts searches to the requested graphs, and rejects any response containing results outside that selection.

We decided to delegate end-user authorization to the integrating application, whose backend already knows which graphs each user should have access to. Agents connecting directly through MCP lacked this intermediary. To accommodate them, we introduced per-developer graph permissions, managed through the dashboard and enforced on every MCP request.

| Interface | Access boundary |
|---|---|
| HTTP API / SDK | All graphs belonging to the application |
| MCP | Graphs explicitly granted to the developer |

### Cross-Database Consistency and Recovery

Our initial prototype relied on Neo4j for memory storage. As Kairos evolved, we introduced PostgreSQL to manage applications, API keys, graph ownership, and the original source episodes independently of the knowledge graph.

We chose to persist each episode in PostgreSQL before forwarding it to Graphiti. This ensured that the original input survived extraction failures and could be used to retry ingestion. However, writing to two independent databases introduced a new failure scenario.

**What happens if Neo4j successfully stores an episode, but Kairos fails to record that success in PostgreSQL?**

Blindly retrying ingestion could duplicate knowledge and incur unnecessary LLM costs. To address this, we introduced **idempotency and reconciliation**. Repeated requests with the same idempotency key and payload return the existing ingestion status within **24 hours**. During recovery, Kairos searches Neo4j for the corresponding episode and repairs the missing association if it finds exactly one match.

Ambiguous outcomes remain pending, while confirmed failures can be retried from the original source.

### Ingestion Concurrency & Ordering

Ingesting an episode requires comparing incoming knowledge against the existing state of the graph. Concurrent writes to the same graph could cause conflicting facts to be evaluated against an outdated state.

We initially serialized ingestion using a **single application-wide lock.** This simplified write coordination but introduced a bottleneck. A slow ingestion could block unrelated writes to entirely different graphs.

Our solution scoped each lock to an individual graph. Episodes targeting the same graph would continue to be processed sequentially, while independent graphs could ingest concurrently. We also capped concurrent ingestions across graphs at eight by default to avoid overwhelming Neo4j and our local embedding model.

### Agent-Driven vs. Deterministic Memory Activation

We initially considered using hooks to retrieve memory on every prompt. While this ensured predictable retrieval, it introduced additional latency and consumed context window space even when prior knowledge was irrelevant.

Instead, we used portable skills to guide agents in deciding when to store or retrieve memory. This allows agents to use the current task to determine when memory is relevant, but introduces the possibility of missing an opportunity to save or recall information.
