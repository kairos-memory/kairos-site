`kairos-sdk` is an async Python client for the [Kairos API](#/api). It needs Python 3.13 or later and is not on PyPI yet, so install it from GitHub:

```bash
uv add "kairos-sdk @ git+https://github.com/kairos-memory/kairos#subdirectory=sdk"
```

Open one client and reuse it; `async with` closes its connections when you are done:

```python
import os

from kairos_sdk import AsyncKairos

async with AsyncKairos(api_key=os.environ["KAIROS_API_KEY"]) as client:
    health = await client.health()
```

| Argument | Default | Notes |
|---|---|---|
| `base_url` | `KAIROS_BASE_URL`, else `http://localhost:8000` | The API's address. `KAIROS_BASE_URL` is the only environment variable the SDK reads |
| `timeout` | `90.0` | Seconds to wait for each request. Ingestion runs inside the request, so leave room for it |
| `http_client` | a new `httpx.AsyncClient` | Your own client, for proxies or custom TLS; `timeout` is then ignored |
| `api_key` | none | Keyword only. Sent on graph, memory, and search calls |
| `admin_token` | none | Keyword only. Sent on the management calls: applications, API keys, admin tokens |

The SDK does not read `KAIROS_API_KEY` or `.env` on its own, so pass the key in, and it does not retry failed requests. Every method returns a Pydantic model with the same fields as the API's JSON. Each route in the [API reference](#/api) has a Python tab showing its method.

| Area | Methods |
|---|---|
| Graphs | `users.create(*, user_id, name=None)`, `graphs.create(*, name=None, idempotency_key=None)`, `graphs.list()`, `graphs.get(graph_id)` |
| Ingestion config | `graphs.set_or_update_ingestion_config(graph_id, config)`, `graphs.get_ingestion_config(graph_id)`, `graphs.delete_ingestion_config(graph_id)` |
| Memories | `episodes.create(name, content, type, source_description="", reference_time=None, *, graph_id, idempotency_key=None)`, `episodes.list(*, graph_id, limit=20, ...)`, `episodes.get(...)`, `episodes.retry(...)`, `episodes.delete(...)` |
| Search | `search(query, limit=None, preset=None, *, graph_ids, scopes=None)`, `get_context(query, limit=None, preset=None, *, graph_ids)` |
| Management | `applications.*`, `api_keys.*`, `admin_tokens.*` (need `admin_token`) |

When you leave out `idempotency_key`, `graphs.create` and `episodes.create` make a new random key for that call, so calling the method again writes again. To retry a write safely after a timeout or restart, choose the key yourself and reuse it.
