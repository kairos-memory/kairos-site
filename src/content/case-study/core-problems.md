Consider a team of three developers building an application together where each developer has their individual siloed conversations with their AI coding agent. Their team decisions and discussions are distributed across meeting notes, issue trackers, and individual documents.

### Context Limitations

**Idea:** Given a growing body of knowledge, how can applications retrieve and assemble the most useful context within a limited context window?

Even when information fits within the model's context window, retrieval and reasoning performance can degrade as context grows.

1. **Context bloat:** Introducing redundant or irrelevant information consumes valuable context space that makes it more difficult for the LLM to focus on relevant details.
2. **Lost-in-the-middle phenomenon:** LLMs struggle to utilize relevant information positioned in the middle of lengthy context, instead prioritizing the beginning and end of the context.
3. **Compaction:** Context exceeding the limit must be compressed to fit within the window, losing potentially valuable information in the process.

The challenge is understanding how to provide sufficient information to generate an accurate response while optimizing for the context window limit.

<visual: the chatbot having to parse the entire history of the universe, and how context bloat leads to inflated token cost, worse response quality and lost-in-the-middle errors>

```
# Session 2:
[end user] <— ??? —> [chatbot] <— context=[entire history of the universe] —> [LLM]
```

### Temporal Blindness

**Idea:** How can a memory system distinguish between current and historical facts as relationships between entities evolve over time?

Existing memory approaches do not always account for how knowledge evolves over time, making it difficult to determine when stored information is valid.

1. **Stale facts:** Information that is no longer true can still be retrieved based on semantic similarity, leading agents to present inaccurate facts.
2. **Contradictory facts:** Conflicting but semantically similar information can be retrieved together without a clear indication of which fact supersedes the other.
3. **Historical ambiguity:** Without explicit validity windows, agents cannot reliably determine which facts were true at a specific point in time.

The challenge is discovering a reliable way to track how facts evolve over time to avoid running the risk of presenting outdated information as current or providing inaccurate answers about the past.

For example:

- [September 14, 2024] Alice: "I work at Shopify"
- [May 13, 2025] Alice: "I just got fired from Shopify"
- [December 4, 2026] Alice: "I just got a new job at Acme!"

For the query "Where does Alice work?", vector search would likely return all three memories above, with no indication of which memory is true today.

<visual: a simple vector DB (3D space) holding the three facts above; the query “Where does Alice work?” is embedded and retrieves all three, ordered by relevance (“I work at Shopify”, “I just got a new job at Acme”, “I just got fired from Shopify”), and the LLM has to guess which one is still accurate today>

### Knowledge Fragmentation

**Idea:** How can the agent recognize when information from different sources refers to the same entity or identify relationships between entities?

1. **Lack of entity consolidation:** Information describing the same subject can be treated as two independent entities.
2. **Lack of explicit relationships:** Without explicit relationships between entities, related but semantically dissimilar facts may not be retrieved together.
