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

### Management routes

All of these take an admin token:

- `POST/GET /v1/applications` and `GET /v1/applications/{app_id}`
- `POST/GET /v1/applications/{app_id}/api-keys`
- `POST /v1/applications/{app_id}/api-keys/{key_id}/revoke`
- `POST/GET /v1/admin-tokens` and `POST /v1/admin-tokens/{token_id}/revoke`

The dashboard calls the application and API key routes for you; admin tokens are managed with the host CLI (`uv run kairos admin-tokens create`, `list`, and `revoke`).

The first admin token comes from the host CLI, which writes it straight to Postgres and saves it in `.env`:

```bash
uv run kairos admin-tokens bootstrap --name first-admin
```
