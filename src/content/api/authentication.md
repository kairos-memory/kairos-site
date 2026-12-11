Kairos has two kinds of credential, and each route accepts only one of them.

- **Application API keys** authenticate graph, episode, and search routes. A key can reach every graph its application owns; your backend is responsible for end-user permissions.
- **Admin tokens** authenticate the management routes for applications, API keys, and admin tokens. They grant full access to every application, so each operator should have their own.

Send either one as a Bearer token:

```bash
curl http://127.0.0.1:8000/v1/graphs \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

A missing, invalid, or revoked credential returns `401`. Application keys are not accepted on management routes, and admin tokens are not accepted on graph routes.

### Management routes

All of these require an admin token:

- `POST/GET /v1/applications` and `GET /v1/applications/{app_id}`
- `POST/GET /v1/applications/{app_id}/api-keys`
- `POST /v1/applications/{app_id}/api-keys/{key_id}/revoke`
- `POST/GET /v1/admin-tokens` and `POST /v1/admin-tokens/{token_id}/revoke`

The first admin token comes from the host CLI, which writes directly to Postgres:

```bash
uv run python -m kairos.cli admin-tokens bootstrap --name first-admin-token
```
