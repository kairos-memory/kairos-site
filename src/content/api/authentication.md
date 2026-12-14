Kairos has two kinds of credential, and each route accepts only one of them.

- **Application API keys** start with `kairos_` and authenticate the graph, memory, and search routes. A key reaches every graph its application owns, so your backend is responsible for end users' permissions.
- **Admin tokens** start with `kairos_admin_` and authenticate the management routes for applications, API keys, and admin tokens. They grant full access to every application, so each operator should have their own.

Send either one as a Bearer token:

```bash
curl http://localhost:8000/v1/graphs \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

A missing, invalid, or revoked credential returns `401` with a `WWW-Authenticate: Bearer` header, and the message names the credential the route expected. Graph, memory, and search routes return:

```json
{"detail": "Invalid API key"}
```

Management routes return:

```json
{"detail": "Invalid admin token"}
```

Application keys are not accepted on management routes, and admin tokens are not accepted on graph routes. A graph that does not exist and a graph owned by another application both return `404`, so a key cannot discover other applications' graphs.

### Getting credentials

The first admin token comes from the host CLI, which writes it straight to Postgres and saves it in `.env`:

```bash
uv run kairos admin-tokens bootstrap --name first-admin
```

With it, create an application and an API key in the dashboard, or with the [management routes](#/api/management). Admin tokens are also managed with the host CLI (`uv run kairos admin-tokens create`, `list`, and `revoke`).
