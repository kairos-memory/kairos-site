### Full-Context Memory

Let’s start with the simplest possible approach: full-context memory. Like the name suggests, this approach simply passes the entire conversation history into context on every turn:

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

Full-context memory works best when the history is small enough to fit comfortably into the context window, especially if the history is append-only and therefore cacheable. It’s also the simplest possible memory system, which makes it a reasonable first default.

However, full-context memory does have significant limitations. Every request resends the full history, so token cost and latency scale poorly. Response quality suffers as well, since filling the context window with redundant or irrelevant information negatively impacts the model’s ability to identify relevant details. And because the context window is finite, any unbounded history will eventually outgrow it.

When the context window reaches near-capacity, we can reclaim some space by compacting the existing context. Compaction is inherently lossy, so it cannot be repeated indefinitely without compounding data loss. The only real way to prevent data loss is to add persistence: save the full history to an external source of truth, such as a database. But once the history outgrows the context window, the same problem remains.

Let’s try a different approach: instead of supplying the context window with the entire conversation history, what if we only passed in the relevant history?

### Optimizing the Context Window

One possible solution is to use a vector-based memory system. In this approach, each message is converted into a vector embedding — a numerical representation of its meaning. The system can then search for messages based on their similarity to the user’s query:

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

When the system only needs to support simple queries over a stable, unchanging knowledge base, vector-based memory is usually sufficient. But if the system needs to answer more complex queries involving temporal or relational reasoning, vector search alone falls short.

<visual: the two main failure modes of vector search>

- **Temporal blindness:** “Where does Ivy work?”
  - surfaces both “Ivy works at Google” and “Ivy works at Shopify” with no distinction between which is current, since they are equally similar meaning-wise
- **Relational blindness:** “Where does Ivy’s manager live?”
  - assuming “Ivy reports to Bob” and “Bob lives in Vancouver”
  - the query only mentions Ivy, so “Bob lives in Vancouver” is not surfaced

Let’s see what we can do to address these failures.

Semantic similarity relies on how closely information relates in meaning without accounting for temporal validity or relationships between subjects. As a result, outdated or contradictory facts can be retrieved alongside current facts leading to imprecise answers.

### Improving Temporal Reasoning

One possible approach to improve a vector-based memory system’s temporal reasoning is to add metadata to each fact describing when that fact was true:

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

Validity windows and fact invalidation allow our system to distinguish between historical and current knowledge, but there is one major flaw: invalidation relies on similarity. Existing facts that a new fact contradicts but doesn’t resemble are never surfaced, and therefore never invalidated.

**Idea:** Introduce temporal metadata and fact invalidation to distinguish current knowledge from historical knowledge.

Storing temporal metadata alongside vector embeddings introduces a time-aware dimension to vector-based memory. When new information arrives, semantically similar facts are evaluated for contradictions and invalidated when superseded.

Temporal metadata helps establish when facts are valid but knowledge remains fragmented across independent records without explicit relationships. If two related facts are not sufficiently similar in meaning, the system may fail to identify an existing fact should be invalidated.

<visual: the episodes below in a simple vector DB diagram, showing how each chunk’s temporal metadata answers “is this fact still valid?”>

```
# Episode 1
[September 14, 2024] Alice: "I work at Shopify"
--> stored as ("Alice: I work at Shopify")--valid_at: September 14, 2024

---

# Episode 2
[May 13, 2025] Alice: "I just got fired from Shopify"
--> embed & store w/ metadata
      ("Alice: I just got fired from Shopify")--valid_at: May 13, 2025
--> find similar facts
      ("Alice: I work at Shopify")--valid_at: September 14, 2024
--> evaluate each similar fact for contradictions
      does ("Alice: I just got fired from Shopify") contradict
      ("Alice: I work at Shopify")?
      --> yes
--> update temporal metadata on contradicted facts
      ("Alice: I work at Shopify")--invalid_at: May 13, 2025
```

### Improving Relational Reasoning

Improving relational reasoning is tricky, as each fact is embedded and retrieved in isolation. One possible approach is to use multi-hop retrieval:

1. Search the vector store for facts similar to the user query.
   “Where does Ivy’s manager live?” → “Ivy reports to Bob”
2. Using an LLM, extract relevant entities from the retrieved facts.
   “Bob”
3. Using an LLM, generate a follow-up question using the user query and the extracted entities.
   “Where does ~~Ivy’s manager~~ Bob live?”
4. Search the vector store for facts similar to the follow-up question.
   “Where does Bob live?” → “Bob lives in Vancouver.”
5. Repeat until the original question can be answered.

Multi-hop retrieval allows our system to reason across relationships, but it has limitations:

- Iterative retrieval: query → extract entities → re-query vectors for the extracted entities → and so on.
- Every hop costs an LLM call at read time (a graph, by contrast, is extracted by an LLM once at write time and then simply followed at read time).
- There is no way to tell whether the “Bob lives in Vancouver” found on hop 2 is the same Bob as Ivy’s manager.

### Adding Explicit Structure

Both failure modes stem from the same root cause: a lack of structure, which points to graphs.
