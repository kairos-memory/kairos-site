The management routes create applications, their API keys, and admin tokens. They take an **admin token**, not an API key, and stay reachable only on the host, not through the HTTPS domain. The dashboard calls the application and API key routes for you.

Every route here can also return `401` with `{"detail": "Invalid admin token"}`, and `503` with `{"detail": "Postgres unavailable"}`. Python examples use a client opened with the admin token:

```python title=Python
admin = AsyncKairos(admin_token=os.environ["KAIROS_ADMIN_TOKEN"])
```

### Applications

An application is one product or service that uses Kairos. It owns graphs, and its API keys reach only its own graphs.

<endpoint: POST /v1/applications — Create an application>

#### Request body

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `name` | string | yes | | 1–255 characters after trimming |

#### Responses

| Status | When | Body |
|---|---|---|
| `201` | The application was created | The application |
| `422` | A missing or invalid `name`, or an unknown field | A list of problems |

#### Example

```bash tab=cURL
curl -i http://localhost:8000/v1/applications \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme assistant"}'
```

```python tab=Python
app = await admin.applications.create(name="Acme assistant")
```

```json title=Response · 201 Created
{"id": "5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630", "name": "Acme assistant", "created_at": "2026-12-10T15:58:12.004517Z"}
```

<endpoint: GET /v1/applications — List applications>

Returns every application, oldest first, as an array of the same objects.

```bash tab=cURL
curl http://localhost:8000/v1/applications \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN"
```

```python tab=Python
apps = await admin.applications.list()
```

<endpoint: GET /v1/applications/{app_id} — Read one application>

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `app_id` | UUID | The application's ID |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The application exists | The application |
| `404` | No such application | `{"detail": "Application not found"}` |
| `422` | `app_id` is not a UUID | A list of problems |

#### Example

```bash tab=cURL
curl http://localhost:8000/v1/applications/5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630 \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN"
```

```python tab=Python
app = await admin.applications.get("5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630")
```

### API keys

<endpoint: POST /v1/applications/{app_id}/api-keys — Create an API key>

Returns the key itself once, in `key`. Kairos stores only a hash, so save it now.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `app_id` | UUID | The application the key will belong to |

#### Request body

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `name` | string | yes | | A label for the key, 1–255 characters |

#### Responses

| Status | When | Body |
|---|---|---|
| `201` | The key was created | The key's details and `key` |
| `404` | No such application | `{"detail": "Application not found"}` |
| `422` | A missing or invalid `name`, or an unknown field | A list of problems |

#### Example

```bash tab=cURL
curl -i http://localhost:8000/v1/applications/5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630/api-keys \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "backend"}'
```

```python tab=Python
created = await admin.api_keys.create(app_id="5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630", name="backend")
```

```json title=Response · 201 Created
{
  "id": "a3d6e8f1-27c4-4b90-8e5a-1f6c9b2d7e04",
  "app_id": "5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630",
  "name": "backend",
  "created_at": "2026-12-10T15:59:40.771208Z",
  "revoked_at": null,
  "key": "kairos_…"
}
```

The SDK does not retry this call, so a timeout never creates a second key.

<endpoint: GET /v1/applications/{app_id}/api-keys — List an application's API keys>

Returns the details of every key, revoked ones included, oldest first, without the keys themselves. `404` if the application does not exist.

```bash tab=cURL
curl http://localhost:8000/v1/applications/5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630/api-keys \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN"
```

```python tab=Python
keys = await admin.api_keys.list(app_id="5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630")
```

<endpoint: POST /v1/applications/{app_id}/api-keys/{key_id}/revoke — Revoke an API key>

The key stops working at once. Revoking it again returns the same details with the first `revoked_at`.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `app_id` | UUID | The key's application |
| `key_id` | UUID | The key's `id`, not the key itself |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The key is revoked | The key's details, with `revoked_at` set |
| `404` | No such key in that application | `{"detail": "API key not found"}` |
| `422` | An ID is not a UUID | A list of problems |

#### Example

```bash tab=cURL
curl -X POST http://localhost:8000/v1/applications/5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630/api-keys/a3d6e8f1-27c4-4b90-8e5a-1f6c9b2d7e04/revoke \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN"
```

```python tab=Python
revoked = await admin.api_keys.revoke(
    app_id="5f3c2a19-8d47-4b6e-9a01-c7e2d4b8f630",
    key_id="a3d6e8f1-27c4-4b90-8e5a-1f6c9b2d7e04",
)
```

### Admin tokens

The first admin token comes from the host CLI (`uv run kairos admin-tokens bootstrap --name first-admin`). These routes make and revoke more, one per operator.

<endpoint: POST /v1/admin-tokens — Create an admin token>

Returns the token itself once, in `token`, and records which admin token created it in `created_by`.

#### Request body

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `name` | string | yes | | A label, such as the operator's name; 1–255 characters |

#### Responses

| Status | When | Body |
|---|---|---|
| `201` | The token was created | The token's details and `token` |
| `422` | A missing or invalid `name`, or an unknown field | A list of problems |

#### Example

```bash tab=cURL
curl -i http://localhost:8000/v1/admin-tokens \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "second-operator"}'
```

```python tab=Python
created = await admin.admin_tokens.create(name="second-operator")
```

```json title=Response · 201 Created
{
  "id": "7c1e4b92-3a58-4f0d-b6e2-9d8a5c1f4e27",
  "name": "second-operator",
  "created_by": "0e9b6d3a-4c71-48f2-a5e8-2b7d1c9f6a40",
  "created_at": "2026-12-10T16:10:05.318842Z",
  "revoked_at": null,
  "token": "kairos_admin_…"
}
```

<endpoint: GET /v1/admin-tokens — List admin tokens>

Returns the details of every admin token, revoked ones included, oldest first, without the tokens themselves.

```bash tab=cURL
curl http://localhost:8000/v1/admin-tokens \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN"
```

```python tab=Python
tokens = await admin.admin_tokens.list()
```

<endpoint: POST /v1/admin-tokens/{token_id}/revoke — Revoke an admin token>

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `token_id` | UUID | The token's `id`, not the token itself |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The token is revoked | The token's details, with `revoked_at` set |
| `404` | No such token | `{"detail": "Admin token not found"}` |
| `409` | It is the last active admin token | `{"detail": "Cannot revoke the last active admin token"}` |
| `422` | `token_id` is not a UUID | A list of problems |

#### Example

```bash tab=cURL
curl -X POST http://localhost:8000/v1/admin-tokens/7c1e4b92-3a58-4f0d-b6e2-9d8a5c1f4e27/revoke \
  -H "Authorization: Bearer $KAIROS_ADMIN_TOKEN"
```

```python tab=Python
revoked = await admin.admin_tokens.revoke("7c1e4b92-3a58-4f0d-b6e2-9d8a5c1f4e27")
```
