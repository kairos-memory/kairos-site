Create a user graph, ingest an episode, and search it. Kairos extracts entities and facts from the episode and writes them into a temporal knowledge graph.

```python
import asyncio
import os

from kairos_sdk import AsyncKairos


async def main():
    async with AsyncKairos(api_key=os.environ["KAIROS_API_KEY"]) as client:
        graph = await client.users.create(user_id="sdk-example-user", name="Alice")

        episode = await client.episodes.create(
            graph_id=graph.id,
            name="Team update",
            content="Alice joined Acme as a data engineer in Vancouver.",
            type="text",
            source_description="slack",
        )

        results = await client.search("Where does Alice work?", graph_ids=[graph.id])
        for fact in results.facts:
            print(fact.fact, fact.valid_at)

        block = await client.get_context("Where does Alice work?", graph_ids=[graph.id])
        print(block.context)


asyncio.run(main())
```

Ingestion waits for extraction, so `episodes.create` returns once the episode's facts are stored. Kairos saves the original content first: use the returned episode ID with `client.episodes.get(...)` to read it back, or `client.episodes.list(...)` to browse submission history.

`get_context` returns a ready-to-paste context block of dated facts and verbatim excerpts from the top source episodes, which you can place straight into your model's prompt.

Through MCP, the same thing is one sentence to your agent, for example: “Remember that our application only accepts credit cards.”
