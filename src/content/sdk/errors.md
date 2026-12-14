Every SDK error is a `KairosError`. Some are raised before a request is sent; the rest carry the API's response.

| Error | When |
|---|---|
| `MalformedRequestError` | The SDK rejected the input locally, such as an empty query or 21 graph IDs; nothing was sent |
| `InvalidResourceIDError` | An ID is not a UUID (also a `ValueError`) |
| `APIConnectionError` | No response: the server is down, unreachable, or timed out |
| `MalformedResponseError` | The response did not match the expected model |
| `NotFoundError` | `404`: the graph or memory does not exist, or belongs to another application |
| `UnprocessableEntityError` | `422`: the server rejected the input; `detail` lists each problem |
| `UpstreamError` | `502`: Graphiti, Neo4j, or the model provider failed |
| `APIStatusError` | Any other status, including `401`, `409`, `500`, and `503` |

The last four are all `APIStatusError`s, with `status_code`, `detail` (a string, or a list for `422`), and, for memory errors, `episode_id` and `status`. Catch the specific ones first:

```python
from kairos_sdk import APIStatusError, UpstreamError

try:
    memory = await client.episodes.create(
        "Onboarding call",
        "Alice joined Acme as a data engineer in Vancouver.",
        "text",
        graph_id=graph_id,
        idempotency_key="alice-onboarding-1",
    )
except UpstreamError as error:
    # The memory was saved, but ingestion failed or could not be confirmed: retry it by ID.
    if error.episode_id is not None:
        await client.episodes.retry(graph_id=graph_id, episode_id=error.episode_id)
except APIStatusError as error:
    if error.status_code == 409:
        ...  # the same key is still being processed, or was used with other content
    raise
```

Messages never include your API key or admin token: the SDK replaces them with `[REDACTED]`.
