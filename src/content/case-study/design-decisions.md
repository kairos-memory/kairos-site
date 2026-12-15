### Adopting a Graph Framework vs. Building Our Own

From the inception of Kairos, we faced two choices: build on Graphiti or create our own graph infrastructure? Building our own engine would give us more autonomy over its default behaviour, but it would also mean handling the nuances of episode extraction, entity matching, contradiction handling, and bi-temporal validity.

By letting Graphiti handle the core graph operations, we gained temporal graph capabilities early on. Kairos built on those operations for more precise control over ingestion and retrieval behaviour. In addition, Kairos owns who can access the memory, how original sources are preserved, and what callers get back.

The tradeoff was taking responsibility for how we integrate with Graphiti. We pinned its version, adapted its prompts for caching, and worked around upstream behaviour/bugs that affected extraction or search.

### Logical Graph Isolation & Authorization

Our initial prototype kept all memory in one single graph, which mixed individual preferences with shared team knowledge. We then isolated disjointed information within the graph using namespaces so callers could specify the graph(s) of interest during search. Keeping those namespaces in one Neo4j database avoided provisioning a database per tenant and let callers combine results in a single search.

Since Graphiti’s graph isolation were simply namespaces rather than authorization boundaries, Kairos handled graph authorization. We check that the application owns the requested graphs, scopes search to those graphs, and rejects the response if any result falls outside that selection.

We left end-user authorization to the developer building the application. Their backend already knows who is signed in and which personal or shared graphs that user should be able to access. Through HTTP or the SDK, an application key can access every graph in its application. A supplied `user_id` identifies a personal graph, so the backend must verify the user’s identity and choose which graphs to query on their behalf.

For agents connecting directly through MCP, we added per-developer graph grants. Operators manage those grants in the dashboard, Kairos stores them in Postgres, and MCP checks them on every call. The same key retains its application-wide scope through HTTP and the SDK.
