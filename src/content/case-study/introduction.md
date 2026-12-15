The world is constantly evolving: what was true yesterday might not be true today, and every change ripples outwards. Agents need memory that keeps up. **Kairos** is an open-source, self-hosted memory system that gives agentic applications accurate, time-aware context.

### Why memory matters

Large language models are stateless: each request starts from nothing, and the model remembers only what the application sends along with it. As a project grows, so does what an agent needs to know: decisions made in meetings, conventions agreed in chat, issues and code changes spread across a team. Sending all of it with every request quickly stops working. Context windows fill up, costs rise, and answers get worse.

Knowledge also changes. A fact that was true last month may not be true today, and an agent that cannot tell the difference will confidently present outdated information as current.

### What Kairos does

Kairos turns conversations and documents into a bi-temporal knowledge graph. It extracts the entities in each piece of content and the facts that connect them, records both when each fact became true and when Kairos learned it, and marks facts invalid when newer information contradicts them. Applications and AI agents then retrieve only the relevant, dated context, through an HTTP API, a Python SDK, or an MCP server.

Kairos runs in your own environment, locally or in the cloud. It builds on Graphiti, an open-source temporal knowledge graph framework, and stores its data in Neo4j and Postgres.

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
