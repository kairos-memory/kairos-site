Kairos fills that gap as an open-source, self-hosted memory system built on Graphiti’s bi-temporal knowledge graphs. It adds what the team would otherwise need to build themselves: APIs, SDKs, MCP servers, authentication, graph access control, and tenant management. With Kairos, developers can integrate time-aware memory into their agentic applications without relying on a managed service or building their own memory pipeline.

### 4.1 Terminology

First, let’s define some terminology. Remember Ivy? While working on the checkout feature for the e-commerce application, she sends her AI agent the following message:

<visual: the original episode, “During checkout, check the inventory first before accepting an order”>

This is an **episode**: a raw, unprocessed input that we want to preserve in the system.

From each episode, we extract **entities** such as people, objects, and concepts, and store them as **nodes** in the graph. We also extract the relationships between these entities, called **facts**, and store them as **edges** connecting those nodes.

<visual: the facts “checkout reviews inventory” and “checkout accepts order”>

Kairos supports two types of graphs:

1. **User graphs** contain knowledge specific to an individual user, such as Mark’s personal preferences and work context.
2. **Shared graphs** contain knowledge shared between multiple users, such as the team’s architectural decisions and project requirements.

<visual: one of the developers saying something about how they prefer to code>

<visual: one of the developers saying something like the team decided on a specific tech stack>

### 4.2 System Architecture

Kairos provides multiple integration options through its REST API, Python SDK, and MCP server.

At the core of Kairos is a Python API that coordinates memory ingestion and retrieval. Graphiti runs within the API process, interacting with Neo4j, a locally hosted embedding model, and external LLM providers to construct and query the temporal knowledge graph.

<visual: Kairos architecture with Graphiti and Neo4j>

#### Application Architecture

| Component | Responsibility |
|---|---|
| Python API | Coordinates ingestion, retrieval, authentication, and graph access. |
| Graphiti | Handles temporal graph operations, including entity resolution and fact invalidation. |
| PostgreSQL | Stores application records, credentials, graph ownership, ingestion configurations, and original episodes. |
| Neo4j | Stores entities, relationships, and their temporal metadata. |
| Local embedding model | Generates vector embeddings for semantic search and graph ingestion. |
| Dashboard | Provides an administrative interface for managing applications, graphs, and developer access. |
| MCP servers | Allow AI agents to interact with Kairos through MCP tools. |
| External LLM providers | Support extraction, entity resolution, contradiction detection, and optional reranking. |

#### Storage Architecture

Kairos uses two databases to separate application data from graph memory.

While Neo4j provides the graph structure needed to represent interconnected knowledge, we needed an independent store for application records, access credentials, graph ownership, and original episodes. PostgreSQL allowed us to manage these records independently of Graphiti’s extraction and retrieval processes.

We chose Neo4j Community Edition because it supported our graph storage requirements without requiring a paid licence. The tradeoff is that our deployment operates without native clustering. If the Neo4j instance becomes unavailable, graph operations remain unavailable until it recovers.

#### Self-Hosted Deployment

One of our goals with Kairos was to give developers full control over their data and infrastructure while minimizing the operational complexity of deploying a memory system.

**Docker Compose**

We packaged Kairos and its dependencies using Docker Compose, allowing developers to run the API, PostgreSQL, Neo4j, and local embedding model together without provisioning each service independently.

Bundling these services into a single deployment also gave us a consistent environment to develop, test, and maintain.

**AWS Deployment with Terraform**

To simplify cloud deployment, we developed a Terraform proof of concept that provisions Kairos within the developer’s own AWS account.

Terraform provisions a virtual private cloud (VPC) and a single EC2 instance running the same Docker Compose stack. Caddy handles HTTPS, while AWS Systems Manager Parameter Store manages sensitive credentials.

One challenge was preserving application state during infrastructure upgrades. Replacing an EC2 instance could result in the loss of database records and TLS certificates stored on its root volume.

To address this, we separated compute from persistent storage. PostgreSQL data, Neo4j data, and TLS certificates reside on a dedicated, encrypted Elastic Block Store (EBS) volume that persists independently of the EC2 instance. When an upgrade requires replacing the instance, the existing volume is reattached, preserving the application’s state.

While a single-instance deployment reduces infrastructure costs and operational complexity, it introduces a single point of failure and requires temporary downtime during instance replacement.

### 4.3 The Memory Pipeline

At a high level, Kairos’ memory pipeline consists of two core phases: **ingestion** and **retrieval**.

#### Ingestion

During **ingestion**, Kairos extracts entities and facts from an incoming episode, reconciles them with existing knowledge, and stores them in the graph.

#### Step 0: Configure the Graph

Every application has different business requirements. A coding agent might want to track architectural design decisions and ongoing bugs, while a healthcare support agent might need to remember patient histories, prescribed medications, and treatment plans.

To accommodate these differences, Kairos allows developers to define a custom ontology for each graph. Developers can specify the entity and fact types to extract, along with custom extraction instructions catered to their specific application domain.

<visual: what a custom entity, relationship and instructions look like>

Kairos also provides an auto-configuration feature, which suggests or improves a configuration based on previously ingested episodes.

#### Step 1: Submit an Episode

Once the graph is configured, the first step in the ingestion pipeline is **episode submission**. Each episode is submitted to exactly one target graph, in one of three formats: plain-text messages, speaker-labelled conversation turns, or structured JSON data. The target graph is specified either manually (by the developer), or through an MCP skill (by an agent).

#### Step 2: Record the Episode (Provenance)

Once an episode is submitted, Kairos saves the original episode to Postgres before forwarding it to Graphiti for processing. This durable record allows Kairos to retry failed ingestion attempts, detect duplicate submissions, and trace extracted facts back to their source episodes.

#### Step 3: Extract and Resolve Entities

Next, an LLM extracts entities from the incoming episode and resolves them against the existing graph. Kairos uses entity names and semantic similarity to find potential duplicates in the existing graph. If a duplicate entity is found, the existing node is reused; otherwise, a new node is created. This process, known as **entity resolution**, allows new facts to connect to existing knowledge without creating duplicate entities.

#### Step 4: Extract & Resolve Facts

Fact resolution follows a similar process as entity resolution. Kairos compares each incoming fact against existing ones to determine whether it introduces new knowledge, provides additional evidence for an existing fact, or supersedes a previous one. When a fact is superseded, Kairos marks it as invalid while preserving its history.

#### Step 5: Update the Graph

Finally, the episode, entities, and facts are written to the target graph in Neo4j.

#### Retrieval

The second phase of the memory pipeline is **retrieval**, which involves finding, formatting, and returning the most relevant knowledge for a given query.

#### Step 6: Configure the Search

Each search request can specify a **preset** to determine how Kairos finds and ranks results, and one or more **scopes** to determine what it retrieves.

**Presets** define the search behavior:

- **Fast** combines keyword search with vector search. Best for direct lookups where low latency matters.
- **Balanced** builds on Fast by retrieving neighbouring facts in the graph. Best for queries that require a small amount of surrounding context.
- **Accurate** explores a greater number of neighbouring facts and uses an LLM to rerank facts by relevance. Best for complex or ambiguous queries where additional context justifies the increased latency and cost.

**Scopes** define the knowledge types to retrieve. By default, Kairos returns facts, but developers can request any combination of facts, entities, and episodes.

#### Step 7: Retrieve and Rank Results

Once the search is configured, Kairos retrieves and ranks relevant knowledge from the selected graphs using the chosen preset.

Unlike ingestion, which targets a single graph, retrieval can span multiple graphs so that an agent can draw on both personal and shared knowledge in a single request.

#### Step 8: Format & Return the Context

The retrieved knowledge is returned to the application in one of two formats:

- **Structured JSON** returns results grouped by scope (`{ "facts": [...], "entities": [...], "episodes": [...] }`). Best for developers who want greater control over how to use the returned knowledge.
- **Context block** returns results as a pre-formatted text block. Best for agentic workflows where the returned knowledge is passed directly into a LLM’s context window.

Lastly, the application can then supply the retrieved knowledge to the LLM for a final response to the end user!
