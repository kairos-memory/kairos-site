Over MCP, a developer reaches only the graphs an operator granted them. Operators set this in the dashboard under **Developers**, when inviting a developer or later under **Manage access**:

| Graph | Read | Write |
|---|---|---|
| The developer's own user graph, made when they claim the invite | always | always |
| A shared graph | with a read grant | with a write grant |
| A teammate's user graph | with a read grant | never |

A write grant includes read, and a change applies on the developer's next tool call. A key made with **Create API key** is refused by the MCP server until an operator binds it to a developer under **Manage access**.

Grants limit MCP only. The same key used with the HTTP API or the SDK reaches every graph its application owns, so give a developer's key only to that developer's MCP client.

When a tool is refused or fails, the message says what to do:

| Tool | Message |
|---|---|
| `search_memory` | `You cannot read these graphs: <ids>. Use list_graphs to see the graphs you can read.` |
| `search_memory` | `You cannot read any graphs. Ask your Kairos admin for access.` |
| `search_memory` | `You can read 24 graphs, but one search accepts at most 20. Pass graph_ids to choose which graphs to search.` |
| `search_memory` | `Pass at least one graph ID or omit graph_ids to search all readable graphs.` |
| `search_memory` | `Kairos search failed: <error>` |
| `add_memory` | `You cannot write to graph <id>. Use list_graphs to see the graphs you can write to.` |
| Any tool | `Could not check graph access. Try again or contact your Kairos admin.` |
