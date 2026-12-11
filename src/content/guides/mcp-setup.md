The Kairos MCP server gives AI agents shared memory. Any MCP client (Claude Code, Cursor, Codex CLI, VS Code, and others) can connect to it, whatever model it uses. It runs next to the Kairos API over the Streamable HTTP transport, and each user's client sends that user's Kairos API key.

Open the invite link from your operator and select **Claim invite**. Save the API key when it appears, then copy the MCP endpoint, such as `https://kairos.example.com/mcp`, and add it to your client.

Claude Code:

```bash
claude mcp add --transport http kairos https://kairos.example.com/mcp \
  --header "Authorization: Bearer <your API key>"
```

Other MCP clients: add an MCP server with the Streamable HTTP (or "HTTP") transport, the URL above, and the header `Authorization: Bearer <your API key>`. Keep your API key private: anyone with it can act as you.

Your agent can then call three tools:

- `list_graphs()`: lists the graphs you can read, which of them you can write, and your name.
- `search_memory(query, graph_ids?, limit?, preset?)`: searches up to 20 readable graphs.
- `add_memory(content, graph_id, entry_type)`: schedules a background save to a graph you can write to. `entry_type` is `report` for your own work, written in the first person, or `knowledge` for requirements, decisions, and conventions.

### Install the Kairos skills

The skills tell your agent when to recall and save memory (`kairos-memory`) and how to set up a project (`setup-kairos`). Claude Code:

```bash
claude plugin marketplace add kairos-memory/kairos
claude plugin install kairos-memory@kairos
```

Codex CLI:

```bash
codex plugin marketplace add kairos-memory/kairos
codex plugin add kairos-memory@kairos
```

Other agents that use `.agents/skills`:

```bash
gh skill install kairos-memory/kairos --all --agent universal
```
