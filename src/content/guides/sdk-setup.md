The Python SDK is an async client for the Kairos API. It needs Python 3.13 or later and is not on PyPI yet, so install it from GitHub:

```bash
uv add "kairos-sdk @ git+https://github.com/kairos-memory/kairos#subdirectory=sdk"
# or
pip install "kairos-sdk @ git+https://github.com/kairos-memory/kairos#subdirectory=sdk"
```

Create a graph for a user, save a memory to it, and search it:

```python
import asyncio
import os

from kairos_sdk import AsyncKairos


async def main():
    async with AsyncKairos(api_key=os.environ["KAIROS_API_KEY"]) as client:
        graph = await client.users.create(user_id="alice", name="Alice")

        await client.episodes.create(
            graph_id=graph.id,
            name="Team update",
            content="Alice joined Acme as a data engineer in Vancouver.",
            type="text",
            source_description="slack",
        )

        results = await client.search("Where does Alice work?", graph_ids=[graph.id])
        for fact in results.facts:
            print(fact.fact, fact.valid_at, fact.invalid_at)


asyncio.run(main())
```

The SDK does not read `.env` itself, so load it when you run the script:

```bash
uv run --env-file .env python first_steps.py
```

- `users.create` returns the same graph each time it is called with the same `user_id`.
- `episodes.create` waits while Kairos extracts the memory's entities and facts, then returns its ID and status.
- `client.get_context(query, graph_ids=[...])` returns a ready-to-paste block of dated facts for your model's prompt.
- The client talks to `http://localhost:8000` unless you pass `base_url` or set `KAIROS_BASE_URL`. It does not retry failed calls.
