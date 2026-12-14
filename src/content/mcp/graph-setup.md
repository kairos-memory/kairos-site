The MCP server applies no [ingestion config](#/api/ingestion-config) of its own, and has no tool to change one. Set each graph's config through the API before the team starts saving to it.

Without one, casual notes about a team's own software often produce no facts: Graphiti skips generic names such as "the API" or "the nightly job" as not specific enough. The Kairos repository includes [`mcp-server/ingestion-config-kairos.json`](https://github.com/kairos-memory/kairos/blob/main/mcp-server/ingestion-config-kairos.json), a config with `instructions` only, which tells the model that such names mean the team's own components, to prefix them with the project name ("Kairos API"), and which people, services, pull requests, files, decisions, and incidents to treat as entities. In our tests, 33 of 33 casual sentences produced a fact with it, against 13 of 30 without it.

Replace the project name in the file with yours, then send it to each graph the team writes to, with any API key of the application:

```bash
for GRAPH_ID in 0f6e2b1c-5a7d-4c3e-8b9f-1d2a3c4e5f60 3d9a7c42-1b6e-4f08-a5d3-7e2c9b1f4a86; do
  curl -s -X PATCH http://localhost:8000/v1/graphs/$GRAPH_ID/ingestion-config \
    -H "Authorization: Bearer $KAIROS_API_KEY" -H "Content-Type: application/json" \
    -d @mcp-server/ingestion-config-kairos.json
done
```

Each call returns the graph's stored config, as under [Ingestion config](#/api/ingestion-config). Memories saved before it keep what was extracted from them.

### Project instructions

The `kairos-memory` plugin's `setup-kairos` skill tells your agent how to use Kairos in one project. Ask your agent to "set up Kairos for this project", and it writes a managed block into the project's instructions file, `CLAUDE.md` for Claude Code (`AGENTS.md`, `GEMINI.md`, or `.github/copilot-instructions.md` for other clients):

```text
<!-- kairos-memory:begin v2 -->
...when to search Kairos, and what to save as a report or as knowledge...
<!-- kairos-memory:end -->
```

Running it again updates an older block in place and leaves the rest of the file alone; it asks before replacing Kairos instructions you wrote by hand. It then calls `list_graphs` once to check the connection. The companion `kairos-memory` skill follows those instructions: it searches before answering questions about earlier work, saves `report` entries to your own graph and `knowledge` to a shared graph you can write, and does not retry a save reported in `failed_memories` unless you ask.
