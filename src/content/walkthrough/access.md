Let’s follow Ivy’s team from a fresh Kairos deployment to an agent that remembers.

After deploying Kairos with Docker Compose, the administrator creates the first admin token with `bootstrap`, then signs into the admin dashboard:

```bash
uv run kairos admin-tokens bootstrap --name first-admin
uv run kairos login
```

Next, from the dashboard, the administrator:

1. Creates an application under **Dashboard**.
2. Creates a shared graph under **Graphs**.
3. Invites Ivy and Alex under **Developers**, granting them access to the shared graph.

Ivy and Alex each claim their invitation, receiving a personal user graph, an API key, and an MCP endpoint.
