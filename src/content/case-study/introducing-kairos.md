### 4.1 Overview

Kairos is an open-source, self-hosted memory system built around bi-temporal knowledge graphs. Rather than relying on paid, managed memory platforms or building complex memory infrastructure themselves, developers can directly integrate Kairos into their AI applications.

Under the hood, Kairos builds upon Graphiti as the underlying open-source knowledge graph framework. Graphiti extracts entities and facts from source episodes, organizes them into an interconnected graph, and stores the result in a Neo4j database.

Let’s recap a few terms you’ll see in this discussion. Remember Ivy? She chats with her AI agent “During checkout, review the inventory first before accepting an order”.

- **Episodes:** The original information we want to preserve.

<visual: the original episode, “During checkout, check the inventory first before accepting an order”>

- **Entities:** Distinct subjects extracted from the episode and represented as nodes in the graph.

<visual: the entities checkout, inventory and order>

- **Facts:** A relationship between entities, represented as a fact in the graph.

<visual: the facts “checkout reviews inventory” and “checkout accepts order”>

- **User graph:** A graph containing knowledge tied to an individual user, such as personal preferences and individual work context.

<visual: one of the developers saying something about how they prefer to code>

- **Shared graph:** A graph containing shared knowledge that multiple authorized users and agents can contribute to and retrieve from.

<visual: one of the developers saying something like the team decided on a specific tech stack>

Kairos provides multiple integration options through its API, SDK, and MCP server. This gives developers and agents access to interconnected, time-aware knowledge while retaining control over their data and infrastructure.

### 4.2 Architecture

#### Conceptual overview

<visual: Kairos architecture with Graphiti and Neo4j, using the developer example: 3 agents retrieving from Kairos, and episodes ingested from agent chats, meeting notes, Linear, GitHub and more>

#### Ingestion and extraction

The first core phase is ingestion. Kairos identifies how incoming knowledge is represented, relates to existing knowledge, and where it should be stored.

#### Step 0: Graph configuration

Every application has different business requirements. For instance, a coding agent may want to capture bugs and architectural decisions, while a healthcare support agent cares about patient symptoms and the resulting diagnoses.

**Custom ontology.** Kairos exposes an ingestion configuration option that can be defined for each graph to cater to the application domain. Developers gain increased control over how to represent knowledge with custom entities, relationships, and prompts for guided LLM extraction.

<visual: what a custom entity, relationship and instructions look like>

**Auto-configuration.** An alternative mechanism is auto-configuration. It automatically suggests custom types and extraction instructions based on previously ingested episodes.

#### Step 1: Episode submission

Kairos accepts plain-text, speaker-labelled messages, and structured JSON as episodes. Each episode is submitted to one authorized user or shared knowledge graph. Through the MCP connection, an agent uses the available skills to decide which authorized graph is the most suitable.

#### Step 2: Provenance

Kairos persists the original episode in PostgreSQL before forwarding it to Graphiti for processing. This durable record enables retries of failed ingestion attempts, prevents duplicate submissions, and allows tracing extracted facts back to its source episode.

#### Step 3: Extraction and entity resolution

An LLM is used to extract entities and facts from the incoming episode. Matching entities in the graph are identified using its name and semantic similarity to determine if one already exists or a new entity should be created. With entity resolution, new information is connected to existing knowledge rather than creating independent records.

#### Step 4: Knowledge reconciliation and storage

Before extracted facts are stored in Neo4j, they are first compared against existing relationships for knowledge reconciliation. This process verifies whether new knowledge is being introduced, provides additional evidence for an existing fact, or invalidates previous facts.

Entity summaries are also continuously updated to provide a consolidated description of the entity.

#### Search and retrieval

The next core phase is retrieval, which involves identifying what knowledge within the graph is most relevant to a given query. Kairos combines retrieval, ranking, and context assembly for optimized context that informs the agent’s response.

#### Step 5: Search configuration

Each search request can choose a preset for how Kairos finds and ranks matches, and one or more scopes for what it returns.

Presets define the search behaviour:

- **Fast:** BM25 keyword search + vector search. Best for direct lookups where low latency matters.
- **Balanced (Default):** Adds nearby facts within the graph. Best for searches that require minimal surrounding context.
- **Accurate:** Traverses deeper within the graph, using a LLM to rerank facts. Best for ambiguous questions where additional context outweigh extra latency and model costs.
- **Kairos Context:** Adds dated facts with source episodes, assembled using the selected preset.

Scopes define the types of knowledge to retrieve:

- **Facts (Default):** Extracted relationships with dates and available source episode IDs.
- **Entities:** Named subjects within the graph.
- **Episodes:** Original source records.

#### Step 6: Results and context block

The context is returned in one of two available formats:

- **Structured search results:** Individual facts, entities, or episodes with their metadata. This provides developers with greater control over how the retrieved knowledge is used.
- **Context Blocks:** Preformatted facts and episodes that are ready to be passed to the LLM.

#### Step 7: LLM response

The relevant context is supplied to the LLM for a final response to the user!
