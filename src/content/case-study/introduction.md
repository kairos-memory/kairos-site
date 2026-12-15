Like human memory, AI memory must account for a world that continuously evolves. Information that was once accurate may no longer reflect the current state, yet it remains valuable for understanding the past and how facts changed over time.

This knowledge must be represented in a way that allows agents to reliably retrieve relevant information that fits the LLM’s limited context window for an accurate response to users.

**Kairos** is an open-source, self-hosted memory system that gives agentic applications accurate, time-aware context over changing, interconnected information.

### In this case study

- [Background](#/case-study/background): what AI memory is, and why agents need it.
- [Designing a Memory System](#/case-study/designing-a-memory-system): from full conversation history to vector search, temporal metadata and temporal knowledge graphs.
- [Existing Solutions](#/case-study/existing-solutions): how Mem0, Cognee, Graphiti and Zep compare.
- [Introducing Kairos](#/case-study/introducing-kairos): its architecture, ingestion and retrieval.
- [Walkthrough](#/case-study/walkthrough): from a fresh deployment to a first search and an MCP-connected agent.
- [Benchmarking](#/case-study/benchmarking): how Kairos performs on LoCoMo and LongMemEval.
- [Challenges, Design Decisions & Tradeoffs](#/case-study/design-decisions): the choices we made while building it, and what each one cost.
- [Future Work](#/case-study/future-work): what comes next.

If you're already familiar with memory, [skip ahead to Introducing Kairos](#/case-study/introducing-kairos).
