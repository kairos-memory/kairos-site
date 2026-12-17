### 2.1 Full-Context Memory

Let’s start with the simplest possible approach: **full-context memory**. Like the name suggests, this approach passes the entire conversation history to the LLM on every turn:

<visual: full-context memory saving everything and retrieving everything>

Full-context memory works best when the history fits comfortably within the context window and complete historical context is important. Its simplicity makes it a reasonable first default.

However, full-context memory has significant limitations:

- Every request contains the full conversation history, so token costs and latency scale poorly.
- Filling the context window with noise reduces the model’s ability to identify relevant details, causing response quality to suffer.
- The context window is finite, so an unbounded conversation history will eventually outgrow it.

As the context window approaches capacity, we can reclaim some space by **compacting** the existing context. However, compaction is inherently lossy, so it cannot be repeated indefinitely without compounding data loss. We can prevent data loss by **persisting** the full history to an external source of truth, such as a database. But once the history outgrows the context window, the same problems remain.

Let’s try a different approach: instead of supplying the context window with the entire conversation history, what if we only passed in the *relevant* history?

### 2.2 Optimizing the Context Window

One possible solution is to use a **vector-based memory system**. In this approach, each message is converted into a **vector embedding** that represents its meaning. The system can then search for messages based on their semantic similarity to the user’s query:

<visual: vector-based memory retrieving similar chunks only>

Vector-based memory works well for simple queries over a stable, unchanging knowledge base. But if the system needs to answer more complex queries involving **temporal** or **relational reasoning**, vector search alone can fall short.

<visual: the two main failure modes of vector search>

Let’s see what we can do to address these failures.

### 2.3 Improving Temporal Reasoning

One possible approach to improve our system’s temporal reasoning is to add **temporal metadata** to each fact, describing when that fact was true:

<visual: Alice’s first episode stored as a fact with its date>

When a new fact enters the system, we retrieve semantically similar facts, and mark them as invalid if they contradict the new fact:

<visual: Alice’s second episode invalidating the older Shopify fact>

Validity windows and fact invalidation allow our system to distinguish between historical and current knowledge, but there is one major limitation: **invalidation relies on similarity**. An existing fact must be considered “similar enough” to an incoming fact to be retrieved and evaluated for contradictions.

### 2.4 Improving Relational Reasoning

Improving relational reasoning in a vector-based system is challenging because each embedding represents a distinct, isolated fact. One possible approach is to use **multi-hop retrieval**:

1. Search the vector store for facts similar to the user query.
   “Where does Ivy’s manager live?” → “Ivy reports to Bob”
2. Using an LLM, extract relevant entities from the retrieved facts.
   “Bob”
3. Using an LLM, generate a follow-up question using the user query and the extracted entities.
   “Where does Ivy’s manager Bob live?”
4. Search the vector store for facts similar to the follow-up question.
   “Where does Bob live?” → “Bob lives in Vancouver.”
5. Repeat until the original question can be answered.

Multi-hop retrieval allows our system to reason across relationships by using the results of one search to inform the next. However, there are two major flaws with this approach:

1. **Entities are not consolidated.** “Ivy reports to Bob” and “Bob lives in Vancouver” exist as two distinct facts, and nothing specifies whether the two “Bob”s are the same entity.
2. **Relationships are not structured.** “Ivy reports to Bob” describes a relationship, but that relationship exists only in text. The system must infer it each time during retrieval.

### 2.5 Adding Explicit Structure: Temporal Knowledge Graphs

Both our solutions for temporal and relational blindness share the same root problem: **facts are only connected by semantic similarity**.

- “Ivy retired from her job” contradicts “Ivy works at Google”. But if the two facts aren’t sufficiently similar, the old fact may never be retrieved and invalidated.
- “Ivy reports to Bob” and “Bob reports to Ivy” appear nearly-identical, even though they describe opposite relationships.

Rather than treat each fact as an isolated chunk of meaning, what if we stored facts as explicit relationships between entities instead? We can accomplish this using a **temporal knowledge graph**.

**Knowledge graphs** organize information as interconnected networks of **nodes** and **edges**. Each node represents an entity, and each edge represents a relationship between entities. This allows our memory system to discover facts about an entity by simply following the edges connected to its node.

<visual: a small labeled diagram of two nodes connected by an edge>

**Temporal knowledge graphs** extend basic knowledge graphs with temporal metadata (`valid_at` and `invalid_at`) on each fact. This allows our memory system to answer two questions:

1. When did a fact become true?
2. When did it stop being true?

<visual: the same diagram with one timestamp added>

**Bi-temporal knowledge graphs** extend temporal knowledge graphs with a second dimension of time, allowing the system to distinguish between **event time** and **system time**:

**Event Time** describes when a fact was true in the world:

- `valid_at`: when the fact became true.
- `invalid_at`: when the fact stopped being true.

**System Time** describes when the system considered a fact to be true:

- `created_at`: when the system recorded the fact.
- `expired_at`: when the system invalidated the fact.

<visual: the same diagram with timestamps for both real-world validity and entry time>

By tracking two dimensions, we can reconstruct both what was true at a given point in time, and what the system knew at that time.

Let’s revisit our earlier examples using a temporal knowledge graph:

- **Temporal Reasoning:** When Ivy retires, the system compares the new fact against the existing facts connected to Ivy’s node, finds `Ivy--WORKS_AT-->Google`, and invalidates it.
- **Relational Reasoning:** When asked where Ivy’s manager lives, the system searches for facts connected to Ivy’s node, finds `Ivy--REPORTS_TO-->Bob`, then follows the edges on Bob’s node to find `Bob--LIVES_IN-->Vancouver`.

In both scenarios, the graph provides the explicit connections between facts that would otherwise need to be inferred during retrieval.

Next, let’s look at how some existing systems approach these same challenges.
