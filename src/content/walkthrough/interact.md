While building the checkout feature, Ivy’s team decides that inventory must be verified before an order is accepted. This decision can be written to and read from Kairos in three different ways:

### Option 1: HTTP API

Developers working in any language can interact with Kairos directly through its REST API:

```javascript
// Add memory
await post(`/v1/graphs/${graphId}/episodes`, {
  name: "Checkout rule",
  content: "Checkout must verify inventory before accepting an order.",
  type: "text"
});

// Retrieve memory
const results = await post("/v1/search", {
  query: "What are the checkout requirements?",
  graph_ids: [graphId]
});
```

[View the API Guide](#/api)

### Option 2: Python SDK

Python applications can interact with Kairos through its asynchronous SDK:

```python
# Add memory
await client.episodes.create(
    graph_id=TEAM_GRAPH_ID,
    name="Checkout rule",
    content="Checkout must verify inventory before accepting an order.",
    type="text",
)

# Retrieve memory
results = await client.search(
    "What are the checkout requirements?",
    graph_ids=[TEAM_GRAPH_ID],
)
```

[View the Python SDK Guide](#/sdk)

### Option 3: MCP and Skills

MCP-compatible agents can connect directly to Kairos without integration code:

```bash
claude plugin marketplace add kairos-memory/kairos
claude plugin install kairos-memory@kairos
```

Developers can then interact with their agent as usual. Kairos provides several tools (`list_graphs`, `search_memory`, and `add_memory`) for agents to call when storing and retrieving relevant memories:

```text
# Add memory
Ivy: Our team decided that checkout must verify inventory before accepting an order.

# Retrieve memory
Alex: What are the checkout requirements?
```

[View the MCP Guide](#/mcp)
