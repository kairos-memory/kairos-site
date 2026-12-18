While researching the agentic memory problem domain, we explored several existing solutions. Each took a slightly different approach to storing and retrieving memories, with tradeoffs that helped shape what we wanted to build with Kairos.

<visual: comparison table of DIY, an open-source library, a managed service and Kairos>

### 3.1 DIY

For applications with relatively simple memory requirements, building a basic vector database and similarity search may be sufficient.

However, as facts change and relationships grow more complex, developers would need to handle entity resolution, contradiction detection, fact invalidation, and retrieval themselves. Given the engineering effort required to build and maintain their own memory pipeline, it may be worth considering a pre-built solution.

### 3.2 Open-Source Solutions

*Several solutions come in both open-source and managed versions. This section looks at the open-source cores only.*

- **Mem0 OSS takes a vector-first approach,** using an LLM to extract and retrieve facts from conversations. It is well suited for applications that need to remember stable facts and preferences with minimal integration overhead. Mem0’s main limitation is that its open-source version does **not** provide temporal or relational reasoning.
- **Cognee combines vector search with knowledge graphs to** map complex multi-hop relationships across data from multiple sources. Out of the box, it can answer time-based queries such as “What happened in 2012?”, but not validity-based queries such as “Which of these facts is still true today?”
- **Graphiti** is an open-source framework for building and querying bi-temporal knowledge graphs. It provides the core operations needed to answer time-based, validity-based, and multi-hop queries. However, it is **not a complete solution on its own**. Developers would need to build a service around it to manage access, preserve source data, and customize ingestion and retrieval behaviour.

Open-source self-hosted solutions give developers full control over their data and infrastructure, but it makes them responsible for the deployment, maintenance, and scaling of their memory systems. Teams looking for a more hands-off approach may want to consider a managed solution instead.

### 3.3 Managed Solutions (Memory-as-a-Service)

Many open-source solutions offer managed platforms as a paid service. For example, **Mem0 Platform** and **Cognee Cloud** are managed versions of Mem0 and Cognee, respectively. **Zep** is a memory-as-a-service (MaaS) layer built on Graphiti, adding production features that extend Graphiti’s capabilities: APIs, SDKs, graph access control, tenant management, and hosted infrastructure.

While managed solutions are convenient, they come with their own tradeoffs:

- **Data Custody:** User data typically lives on the provider’s infrastructure, which can be an issue for teams with strict data compliance requirements.
- **Vendor Lock-In:** Switching providers can involve considerable engineering effort to rewrite integration code and migrate data.
- **Pricing:** Teams have limited control over pricing and remain subject to the provider’s billing model.

### 3.4 Where This Leaves Us

Each of these solutions address part of what Mark, Ivy, and Alex need. Of the open-source solutions we explored, Graphiti most closely met their temporal and relational reasoning needs. However, Graphiti is a library the team would have to turn into a secure, multi-user service themselves. Zep provides that service, but introduces dependencies on a managed provider’s infrastructure and pricing model.

How can a team gain the bi-temporal capabilities of Graphiti and the ease of integration of a managed service, all while retaining control over their infrastructure and data?
