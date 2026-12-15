Let’s follow Ivy’s team from a fresh Kairos deployment to an agent that remembers.

### Step 1: Set up access

#### Admin key setup

After starting Kairos with Docker Compose, the Admin creates the first admin token on the host and requests a sign-in link:

```
uv run kairos admin-tokens bootstrap --name first-admin
uv run kairos login
```

The single-use link opens the dashboard for a 12-hour session. On the Dashboard tab, the operator creates an application and its API keys. Each key is shown only once.

#### Developer invites

On the Developers tab, the Admin invites Ivy and grants her access to the team’s shared graph. Ivy opens the link within 24 hours and claims the invite. Kairos creates her personal work graph and shows her API key and the MCP endpoint.

### Step 2: Inspect ingestion

#### Available configurations

Each graph can have an ingestion config: custom entity and relationship types, plus instructions that guide extraction. Ivy could also use the auto-configuration, it proposes a config from the graph’s recent episodes, and keeps it only if an LLM judge rates it at least as good as the current one.

#### Ingesting an episode

Ivy’s application saves her message with the Python SDK (or `POST /v1/graphs/{graph_id}/episodes` over HTTP):

```
episode = await client.episodes.create(
    graph_id=graph.id,
    name="Checkout rule",
    content="During checkout, review the inventory first before accepting an order.",
    type="text",
)
```

In the dashboard, the Episodes tab shows the stored original, its status, and when it was received. The Graphs tab shows the entities it produced and the facts between them, each linked back to its source episode.

### Step 3: Search and inspect retrieval

#### API & SDK

Later, Alex’s agent asks how checkout handles orders:

```
results = await client.search("How does checkout handle orders?", graph_ids=[team_graph.id])
```

Each fact comes back with its dates and source episode IDs. For a prompt-ready version, `client.get_context` (or `POST /v1/search/context`) returns a context block of dated facts and source excerpts. The dashboard’s Search & traces panel shows which facts were found, how they ranked, and exactly what the model was sent.

#### MCP

Developers can also skip code entirely. Ivy adds the MCP endpoint to her client with her API key, for example in Claude Code:

```
claude mcp add --transport http kairos https://kairos.example.com/mcp --header "Authorization: Bearer <API key>"
```

Her agent can now call `list_graphs`, `search_memory`, and `add_memory`. With the Kairos skills installed (`gh skill install kairos-memory/kairos --all --agent universal`), the agent recalls relevant memory when a task starts and saves decisions and progress as it works, only to graphs Ivy can write to.

For full setup steps, see the Kairos README and SDK guide on GitHub.
