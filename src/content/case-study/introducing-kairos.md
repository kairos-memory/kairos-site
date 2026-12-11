### Overview

Kairos is an open-source, self-hosted memory system built around bi-temporal knowledge graphs. Rather than relying on paid, managed memory platforms or building complex memory infrastructure themselves, developers can directly integrate Kairos into their applications.

Under the hood, Kairos builds upon Graphiti as the underlying open-source temporal knowledge graph framework. Graphiti extracts entities and facts from source episodes, organizes them into an interconnected graph, and stores the result in a Neo4j database.

Let’s cover a few terms you’ll see in this discussion. Remember Ivy? She chats with her AI agent: “During checkout, review the inventory first before accepting an order.”

- **Episodes:** The original information we want to preserve.

<visual: the original episode, “During checkout, check the inventory first before accepting an order”>

- **Entities:** Distinct subjects extracted from the episode and represented as nodes in the graph.

<visual: the entities checkout, inventory and order>

- **Facts:** A relationship between entities, represented as an edge in the graph.

<visual: the facts “checkout reviews inventory” and “checkout accepts order”>

- **User graph:** A graph containing knowledge specific to an individual user, such as personal preferences and individual work context.

<visual: one of the developers saying something about how they prefer to code>

- **Shared graph:** A graph containing shared knowledge that multiple authorized users and agents can contribute to and retrieve from.

<visual: one of the developers saying something like the team decided on a specific tech stack>

Kairos provides multiple integration options through its API, SDK, and MCP server. This gives developers and agents access to interconnected, time-aware knowledge while retaining control over their data and infrastructure:

- Control
- Cost
- No vendor lock-in

### Architecture

<visual: Kairos architecture with Graphiti and Neo4j, using the developer example: 3 agents retrieving from Kairos, and episodes ingested from agent chats, meeting notes, Linear, GitHub and more>

### Ingestion & Extraction

The first core phase of a memory system is ingestion. Kairos identifies how incoming knowledge should be represented, how it relates to existing knowledge, and where it should be stored.

#### Step 0: Graph Configuration

Every application has different business requirements. For instance, a coding agent may want to capture bugs and architectural decisions, while a healthcare support agent cares about patient symptoms and the resulting diagnoses.

**Custom Ontology.** Kairos exposes a per-graph ingestion configuration option to cater to these individual needs. Developers gain increased control over how to represent knowledge with custom entities, relationships, and prompts for guided LLM extraction.

<visual: what a custom entity, relationship and instructions look like>

**Auto-Configuration.** An alternative mechanism is auto-configuration. It automatically suggests custom types and extraction instructions based on previously ingested episodes.

#### Step 1: Episode Submission

Kairos accepts plain text, speaker-labelled messages, and structured JSON as episodes. Knowledge from various sources can be incorporated into the same memory system by submitting episodes to one authorized user or shared knowledge graph.

Through the MCP connection, an agent uses the available agent skills to decide which authorized graph is the most suitable.

#### Step 2: Provenance

Before an episode is transformed into structured knowledge, Kairos persists the original episode in PostgreSQL. This provides a durable record that extracted facts can be traced back to. It also enables retries of failed ingestion attempts and prevents duplicate submissions before forwarding the episode and its authorized graph to Graphiti for extraction.

#### Step 3: Extraction & Entity Resolution

An LLM is used to extract entities and facts from the incoming episode. Previous episodes of the same type from the target graph are first retrieved to provide additional background context that helps the LLM interpret the incoming episode. The LLM then extracts meaningful entities and relationships from the incoming episode, using the ingestion configuration, if available.

Matching entities in the graph are identified using their name and semantic similarity to determine whether the entity already exists or a new entity should be created. This entity resolution ensures new information is connected to existing knowledge rather than creating independent records.

#### Step 4: Knowledge Reconciliation & Storage

Before being stored in Neo4j, extracted facts are compared against existing relationships to verify whether they introduce new knowledge, provide additional evidence for an existing fact, or invalidate previous facts.

Entity summaries are also continuously updated to provide a consolidated description for knowledge about the entity.

### Search & Retrieval

The next core phase is retrieval, which involves identifying what knowledge within the graph is most relevant to a given query. Kairos combines retrieval, ranking, and context assembly to provide ready-to-use context that informs the agent’s response.

#### Step 5: Search Configuration

For each search request, the application can define the search scope and preferred preset. The scopes define the type of knowledge to retrieve, which include facts, entities, and episodes. Kairos also defines four search presets: fast, balanced, accurate, and Kairos context. These can be configured depending on the requirements of the query.

Scenarios where each preset is most suitable:

1. **Fast:** cheap, fast, low-latency search for direct results.
2. **Balanced:** to come.
3. **Accurate:** to come.
4. **Kairos Context:** organizes facts by validity and doesn’t remove invalid results, but draws the LLM’s attention to the fact that they’re invalid. It determines which episode the top fact came from, then does another search over the raw episode to find the relevant sentences, and returns them with the facts.

Types of knowledge you can retrieve:

1. Facts
2. Entities
3. Episodes

#### Step 6: Results & Context Block

The retrieved context is returned in two ways:

1. **Structured search results:** Individual facts, entities, or episodes with their metadata and source IDs. This provides developers with greater control over how the retrieved knowledge is used.
2. **Context blocks:** Preformatted facts and source episodes that can be directly passed to the LLM for a final response.

#### Step 7: LLM Response

The relevant context is supplied to the LLM for a final response to the user!
