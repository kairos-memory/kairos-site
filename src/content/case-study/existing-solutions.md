Several tools already give AI agents memory. We look at four of the most widely used, in the same order as section 2: from vector-based memory to full temporal knowledge graphs.

<visual: comparison table of Zep, Mem0, Graphiti and Cognee>

### 3.1 Mem0

**What:** A memory and context layer for AI apps. It remembers user preferences, facts, and past context across sessions so models don't have to replay the entire chat history. Mem0 comes as an open-source library and as a managed platform.

**How:** An LLM pulls short "memories" (facts and preferences) out of conversations and stores them as embeddings in a vector database. Retrieval combines semantic similarity, keyword matching, and entity matching.

**The catch:** Facts have no validity windows. Old memories are kept rather than marked as no longer true which could confuse the LLM. Graph memory is only available on the paid platform.

**Best for:** Remembering user preferences across sessions, in assistants and customer support.

### 3.2 Cognee

**What:** An open-source memory engine that turns documents, code, and conversations into a knowledge graph plus vector embeddings. While Mem0 focuses on extracting per-user preferences and chat facts, Cognee maps complex relationships across multiple files, codebases, and agents.

**How:** A pipeline uses an LLM to extract entities and relationships into a graph, optionally following a custom ontology, and stores text chunks as vectors. Searches choose between graph and vector retrieval automatically.

**The catch:** It extracts dates for time-based queries but doesn't track when a fact stops being true.

**Best for:** Grounding agents in a body of documents or domain knowledge, such as a company knowledge base or a collection of research papers.

**Link back:** Cognee solves the relationship problem from section 2.4, connecting facts about the same entity (like "Ivy reports to Bob" and "Bob lives in Vancouver"). It doesn't solve the time problem from 2.3: knowing which facts are no longer true.

### 3.3 Graphiti

**What:** An open-source Python framework from the Zep team for building temporal knowledge graphs. It is the engine inside Zep, and Kairos builds on it.

**How:** Episodes are added one at a time. An LLM extracts entities and facts and matches them to existing nodes. Every fact carries bi-temporal validity windows, and contradicted facts are invalidated rather than deleted. Search combines BM25, vector similarity, and graph traversal, then reranks the results. It runs on Neo4j, FalkorDB, or Amazon Neptune.

**The catch:** It's a library, not a service. It has no authentication, user management, or access control, and its own README describes its reference servers as not production-ready.

**Best for:** Developers building their own memory layer over data that keeps changing.

### 3.4 Zep

**What:** A commercial, managed context and memory platform built on Graphiti.

**How:** Applications send chat messages or business data. Zep builds temporal graphs for each user, plus shared graphs, and returns a ready-made context block for the prompt. It can be reached through Python, TypeScript, and Go SDKs, a REST API, and MCP.

**The catch:** It runs only in Zep's cloud since the self-hosted Community Edition was discontinued in April 2025. You pay per use, and your data lives on their servers.

**Best for:** Production teams that want time-aware memory without running the infrastructure themselves.

### Where this leaves us

Each of these tools covers part of what Mark, Ivy, and Alex need. Mem0 and Cognee don't track when facts stop being true. Graphiti does, but it's a library the team would have to turn into a secure, multi-user service themselves. Zep is that service, but only as a paid cloud product that holds their data.

Kairos fills that gap. It's open source and self-hosted, built on Graphiti's bi-temporal knowledge graph, and supports user and shared graphs with API-key access through an API, SDK, and MCP server.
