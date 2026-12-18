### API & SDK

Later, Alex’s agent asks how checkout handles orders:

```
results = await client.search("How does checkout handle orders?", graph_ids=[team_graph.id])
```

Each fact comes back with its dates and source episode IDs. For a prompt-ready version, `client.get_context` (or `POST /v1/search/context`) returns a context block of dated facts and source excerpts. The dashboard’s Search & traces panel shows which facts were found, how they ranked, and exactly what the model was sent.

### MCP

Developers can also skip code entirely. Ivy adds the MCP endpoint to her client with her API key, for example in Claude Code:

```
claude mcp add --transport http kairos https://kairos.example.com/mcp --header "Authorization: Bearer <API key>"
```

Her agent can now call `list_graphs`, `search_memory`, and `add_memory`. With the Kairos skills installed (`gh skill install kairos-memory/kairos --all --agent universal`), the agent recalls relevant memory when a task starts and saves decisions and progress as it works, only to graphs Ivy can write to.

For full setup steps, see the [Quick Start](#/guides), the [SDK](#/sdk) and the [MCP server](#/mcp) pages.
