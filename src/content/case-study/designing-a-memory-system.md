### Full-Context Memory

Let’s start with the simplest possible approach: **full-context memory**. Like the name suggests, this approach simply passes the entire conversation history into context on every turn:

```
# Session 1:
[end user] <—> [chatbot] <— context=[session 1 context] —> [LLM]
                                    |
                           extract (everything)
                                    ↓
---                     [ DATABASE FOR MEMORIES ]
                                    |
                           retrieve (everything)
# Session 2:                        ↓
[end user] <—> [chatbot] <— context=[entire history of the universe] —> [LLM]
```

<visual: the chatbot having to parse the entire history of the universe, and how context bloat leads to inflated token cost, worse response quality and lost-in-the-middle errors>

Full-context memory works best when the history is small enough to fit comfortably into the context window, especially if the history is append-only and therefore cacheable. It’s also the simplest possible memory system, which makes it a reasonable first default.

However, full-context memory does have significant limitations. Every request resends the full history, so token cost and latency scale poorly. Response quality suffers as well, since filling the context window with redundant or irrelevant information negatively impacts the model’s ability to identify relevant details. And because the context window is finite, any unbounded history will eventually outgrow it.

When the context window reaches near-capacity, we can reclaim some space by **compacting** the existing context. Compaction is inherently lossy, so it cannot be repeated indefinitely without compounding data loss. The only real way to prevent data loss is to add **persistence**: save the full history to an external source of truth, such as a database. But once the history outgrows the context window, the same problem remains.

Let’s try a different approach: instead of supplying the context window with the entire conversation history, what if we only passed in the *relevant* history?

### Optimizing the Context Window

One possible solution is to use a **vector-based memory system**. In this approach, each message is converted into a **vector embedding**, a numerical representation of its meaning. The system can then search for messages based on their similarity to the user’s query:

```
# Session 1:
[end user] <—> [chatbot] <— context=[session 1 context] —> [LLM]
                                    |
                           extract (everything)
                                    ↓
---                     [ DATABASE FOR MEMORIES ]
                                    |
             retrieve (only chunks similar to the user query)
# Session 2:                        ↓
[end user] <—> [chatbot] <— context=[similar chunks only] —> [LLM]
```

<visual: how vector databases and vector similarity search work (3D space, vector clusters, embedding the query and pulling out similar vectors)>

When the system only needs to support simple queries over a stable, unchanging knowledge base, vector-based memory is usually sufficient. But if the system needs to answer more complex queries involving **temporal** or **relational reasoning**, vector search alone falls short.

<visual: the two main failure modes of vector search>

- **Temporal blindness:** “Where does Ivy work?”
  - surfaces both “Ivy works at Google” and “Ivy works at Shopify” with no distinction between which is current, since they are equally *similar* meaning-wise
- **Relational blindness:** “Where does Ivy’s manager live?”
  - assuming “Ivy reports to Bob” and “Bob lives in Vancouver”
  - the query only mentions Ivy, so “Bob lives in Vancouver” is not surfaced

Let’s see what we can do to address these failures.

### Improving Temporal Reasoning

One possible approach to improve a vector-based memory system’s temporal reasoning is to add **temporal metadata** to each fact describing when that fact was true:

```
# Episode 1
[September 14, 2024] Alice: "I work at Shopify"
--> stored as ("Alice: I work at Shopify")--valid_at: September 14, 2024
```

Then, when a new fact enters the system, pull out similar facts and mark them as invalid if they contradict the new fact:

```
# Episode 2
[May 13, 2025] Alice: "I just got fired from Shopify"
--> ("Alice: I just got fired from Shopify")--valid_at: May 13, 2025

--> find similar facts
      ("Alice: I work at Shopify")--valid_at: September 14, 2024

--> evaluate each similar fact for contradictions
      does ("Alice: I just got fired from Shopify") contradict
      ("Alice: I work at Shopify")?
      --> yes
--> update temporal metadata on contradicted facts
      ("Alice: I work at Shopify")--invalid_at: May 13, 2025
```

<visual: the episodes above in a simple vector DB diagram, showing how each chunk’s temporal metadata answers “is this fact still valid?”>

Validity windows and fact invalidation allow our system to distinguish between historical and current knowledge, but there is one major flaw: **invalidation relies on similarity**. Existing facts that a new fact contradicts, but doesn’t sound similar to, are never surfaced, and therefore never invalidated.

### Improving Relational Reasoning

Improving relational reasoning in a vector-based system is difficult, as each embedding represents a distinct, isolated fact. One possible approach is to use **multi-hop retrieval**:

1. Search the vector store for facts similar to the user query.
   “Where does Ivy’s manager live?” → “Ivy reports to Bob”
2. Using an LLM, extract relevant entities from the retrieved facts.
   “Bob”
3. Using an LLM, generate a follow-up question using the user query and the extracted entities.
   “Where does Ivy’s manager Bob live?”
4. Search the vector store for facts similar to the follow-up question.
   “Where does Bob live?” → “Bob lives in Vancouver.”
5. Repeat until the original question can be answered.

Multi-hop retrieval allows our system to, in theory, reason across relationships. However, there are two major flaws with this approach:

1. **Entities are not consolidated.** “Ivy reports to Bob” and “Bob lives in Vancouver” exist as two distinct facts, and nothing specifies whether the two “Bob”s are the same entity.
2. **Relationships are not structured.** “Ivy reports to Bob” describes a relationship, but only in text. Nothing records the relationship itself, so the system has to re-derive each relationship during retrieval.

### Adding Explicit Structure: Temporal Knowledge Graphs

Both our solutions for temporal and relational blindness share the same root problem: **facts are only connected by semantic similarity**.

- “Ivy retired from her job” contradicts “Ivy works at Google”. But the two facts don’t appear similar, so the old fact is never invalidated.
- “Ivy reports to Bob” and “Bob reports to Ivy” appear nearly identical, even though they describe opposite relationships.

There’s another approach we can take. Rather than treat each fact as an isolated chunk of meaning, we can instead define those facts as explicit, structured relationships between entities, using a **temporal knowledge graph**.

---

**Knowledge graphs** organize information as interconnected networks of **nodes** and **edges**. Each node represents an entity, and each edge represents a relationship between entities. This allows our memory system to find information about an entity by simply following the edges connected to that entity’s node.

<visual: a small labeled diagram of two nodes connected by an edge>

**Temporal knowledge graphs** extend basic knowledge graphs with temporal metadata (`valid_at` and `invalid_at`) on each fact. This allows our memory system to answer two questions:

1. When was a fact first true?
2. When did a fact first stop being true?

<visual: the same diagram with one timestamp added>

**Bi-temporal knowledge graphs** extend temporal knowledge graphs with a second axis of temporal metadata, allowing the system to distinguish between **event time** and **system time**:

**Event time:**

- `valid_at`: when the fact first became true in the world.
- `invalid_at`: when the fact first stopped being true.

**System time:**

- `created_at`: when the fact was first recorded by the system.
- `expired_at`: when the fact was first invalidated by the system.

<visual: the same diagram with timestamps for both real-world validity and entry time>

With a temporal knowledge graph, both of our earlier problems are resolved:

- When Ivy retires, the system compares the new fact against the existing facts connected to Ivy’s node, finds `Ivy--WORKS_AT-->Google`, and invalidates it.
- When asked where Ivy’s manager lives, the system searches for facts connected to Ivy’s node, finds `Ivy--REPORTS_TO-->Bob`, and follows the edges on Bob’s node to find `Bob--LIVES_IN-->Vancouver`.

During retrieval, a combination of BM25 (keyword search), vector similarity, and graph traversal is used to search context. Graph traversal enables discovery of interconnected facts that may have been overlooked by the first two methods. The retrieved context can be further refined using the validity window associated with facts to reflect the time period in question.

<visual: the graph database growing with each episode>

Next, let’s look at how existing memory solutions approach these same problems.
