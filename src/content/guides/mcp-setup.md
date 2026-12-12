The Kairos MCP server gives AI agents a shared memory. It runs next to the API over the Streamable HTTP transport, and each developer's client sends that developer's own API key.

MCP keys come from a developer invite, which ties the key to one developer and the graphs they may use:

1. The operator opens **Developers** in the dashboard, chooses **Invite developer**, picks any shared graphs to grant, and sends the link. It expires after 24 hours.
2. The developer opens the link and chooses **Claim invite**. Kairos creates their work graph and shows their API key once, with the MCP endpoint: `http://localhost:8001/mcp` on a local install.

Add the server to Claude Code with that key:

```bash
claude mcp add --transport http kairos http://localhost:8001/mcp \
  --header "Authorization: Bearer <your API key>"
```

Any other MCP client works the same way: the Streamable HTTP (or "HTTP") transport, the endpoint, and the `Authorization` header. Keep the key private: anyone holding it acts as you.

Your agent then has three tools:

| Tool | What it does |
|---|---|
| `list_graphs()` | Lists the graphs you can read, which of them you can write, and your name |
| `search_memory(query, graph_ids?, limit?, preset?)` | Searches your readable graphs, up to 20 at once |
| `add_memory(content, graph_id, entry_type)` | Saves to a graph you can write, in the background. `entry_type` is `report` for your own work, in the first person, or `knowledge` for decisions and conventions |

Grants only limit MCP. An application API key from the dashboard's **Create API key** is refused by the MCP server until an operator binds it to a developer under **Manage access**, and over the HTTP API any key reaches every graph its application owns.

### Optional: the Kairos skills

The `kairos-memory` plugin adds two skills to Claude Code: `kairos-memory` tells your agent when to search and save memory, and `setup-kairos` sets up a project to use it.

```bash
claude plugin marketplace add kairos-memory/kairos
claude plugin install kairos-memory@kairos
```
