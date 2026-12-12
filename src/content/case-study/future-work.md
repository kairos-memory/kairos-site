The biggest planned outcomes were **durable saves, higher ingestion throughput, and consistent developer permissions across MCP, HTTP, and the SDK**. Those solve different problems. A save can acknowledge quickly while extraction still takes the same time, and ingestion can run in parallel across graphs while preserving order within each graph.

### Planned or in progress

| Future work | Expected result |
|---|---|
| **Durable asynchronous ingestion for regular episodes** | API, SDK, and MCP callers would receive an episode ID and `queued` status once Postgres commits the source and job. Queued work would survive a restart, and callers could check when facts are ready to search. The first version keeps one worker and treats interrupted attempts with uncertain outcomes separately. |
| **Bounded parallel ingestion across graphs** | A slow ingestion in Graph A would no longer make Graph B wait. Each graph would still process one ingestion at a time, with a cap on total concurrent work. Coordination across API instances is a further step. |
| **Developer graph authorization across MCP, HTTP, and SDK** | A developer granted Graph A would get the same boundary through every client. The direction also includes group read grants and explicit write grants, while trusted integrations could keep application-wide keys. Credential scoping and the group model still need design. |
| **Joint extraction and current-first retrieval** | Eligible episodes would extract entities and dated facts in one call. Distinguishing ongoing states from one-off events would help preserve historical events. Search would prioritize current facts and surface relevant historical facts separately, so an answer can explain both who owns a service now and who owned it before. |
| **Repeatable AWS deployment** | Operators could provision the same Compose stack on EC2, keep secrets in SSM, and preserve data and TLS certificates when replacing the instance. The deployment would still have a single-instance availability boundary. |

### Other

- **Safer recovery and retries.** Add operation-specific retries and reconciliation so transient failures need less manual intervention. The hard part is proving whether an interrupted graph write committed before running it again.
- **Stronger traversal isolation.** Extend graph checks from returned results and context relationships to the nodes and paths used during retrieval. That would constrain which graph data can influence a result.
- **Config reuse and governance.** App-level ingestion defaults would reduce repeated setup across graphs. Attempt history, submitting-key attribution, and retention policies would make it easier to explain who submitted an episode, what happened to it, and when its source should be removed.
- **Operator and agent controls.** The register also tracks scoped or expiring keys, rotation and usage tracking, graph discovery, application lifecycle operations, and a possible search-only agent mode. The skill rollout plan separately records live validation still pending for Claude Code and Gemini CLI.
