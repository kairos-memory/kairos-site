### Kairos: design decisions and trade-offs

Compiled 2026-12-10 from the `kairos-memory/kairos` pull requests (PR numbers given as sources), the README on `main`, the Nov 1 deployment recommendation, and the team's benchmark and answer-test results. Status is "merged" unless marked otherwise.

Each entry: **what we chose**, then the trade-off (what it cost or what we gave up).

#### Foundations

1. **Wrap Graphiti instead of building a temporal knowledge graph from scratch; Zep is the product reference.**
   Trade-off: fast start and bi-temporal facts for free, but we inherit Graphiti's bugs and prompts (BM25 group bug, entity names never updated, stale entity summaries) and pin `graphiti-core` 0.31.2 to stay stable.
2. **Stack: Python, Pydantic, FastAPI, Neo4j (through Graphiti).**
   Trade-off: matches Graphiti's language; Neo4j is the only supported graph database (FalkorDB and others not evaluated).
3. **Self-hosted, single-tenant deployment per customer** rather than a hosted service.
   Trade-off: customer owns data and model keys; customer also pays for OpenAI usage, backups, and network restriction.
4. **Code organized into `api/`, `services/`, `db/`, `dev/` packages** (PR #9).

#### Storage

5. **Two databases: Postgres for identity, configs, and source episodes; Neo4j for graph memory** (PRs #5, #7).
   Trade-off: Graphiti has no place for applications, keys, or job state; the cost is two stores to keep consistent (see item 23). The first deployment recommendation (Nov 1) had no relational database, queue, or Redis; Postgres was added once authentication and graph ownership needed a home.
6. **One Neo4j database; each graph is a Graphiti `group_id` (the graph's UUID)** rather than one database per tenant (PRs #8, #21).
   Trade-off: cheap and simple; isolation depends on every query filtering by `group_id` (hence the ownership checks in item 12 and the result check in item 42).
7. **Graph kinds `user` (one per application end user) and `shared` (named, application-wide)** (PR #5, #8).
   Trade-off: covers personal + team knowledge; per-kind default configs not built yet (see item 72).
8. **Schema setup runs `kairos/db/schema.sql` at every API startup** (PR #20).
   Trade-off: no manual migration step for new tables/indexes; changes to existing tables still need explicit SQL (`CREATE TABLE IF NOT EXISTS` does not alter). No migration tool.
9. **Source episodes are saved in Postgres before Graphiti runs; public episode IDs are Kairos UUIDs** (PR #34).
   Trade-off: durable history, retry, and provenance; Graphiti keeps its own UUIDs, mapped through the episode name `kairos:<kairos-uuid>:<original-name>`.

#### Authentication and access

10. **API keys belong to an application; keys are stored as hashes** (PR #7, #14).
11. **Separate admin tokens for management routes; the first one is created by a CLI `bootstrap` command writing directly to Postgres** (PR #31).
    Trade-off: solves the chicken-and-egg problem; was a breaking change for CLI/SDK management calls.
12. **Every graph, episode, ingestion-config, and search route checks that the application owns the graph; foreign graphs return 404, not 403** (PRs #21, #26, #28, #49).
    Trade-off: does not leak which graph IDs exist. The caller's own backend still controls end-user permissions.
13. **Search requires 1–20 explicit owned `graph_ids`** (PR #28), replacing "no `group_ids` = search every group".
14. **Dashboard uses browser sessions: an admin token is exchanged for a 12-hour `HttpOnly`, `SameSite=Strict` cookie; cookie mutations must pass a same-origin check** (PR #37). `Secure` flag set over HTTPS (PR #68).
    Trade-off: tokens never live in browser storage; session routes are browser-only and kept out of `openapi.json`.
15. **One-time admin sign-in links issued by the CLI** (PR #65).
16. **Single-use, 24-hour developer invites; developers claim their own API key** (PR #67).
    Trade-off: operators share a link, never a secret; the key is shown once.
17. **MCP access is controlled by Postgres graph grants managed from the dashboard** (PRs #67, #79), replacing the first version's admin-kept users file (PR #47).
    Trade-off: grants apply to MCP only, not to the public API.
18. **Dashboard-only routes (purge, app-wide episode lists, graph explorer, traced search) accept the session only, never API keys, and are not in `openapi.json` or the SDK** (PRs #39, #40, #41, #58).
    Trade-off: agents and the MCP server cannot purge records or read across graphs.

#### API contract and SDK

19. **Generate SDK models from FastAPI's OpenAPI spec; a test fails if generated files are stale** (PR #10).
    Trade-off: replaces hand-synced models; every API change needs a regeneration step.
20. **Async-only Python SDK (`AsyncKairos`) as a separate uv workspace package** (PR #2).
21. **Ingestion config is defined in the SDK as restricted Pydantic classes (`BaseEntity`, `BaseEdge`)** (PR #22). Server validates reserved names and per-kind limits (PR #16); PATCH merges, explicit `null` clears a field.
22. **Episode creation requires an `Idempotency-Key`, scoped to the graph, replayable for 24 hours** (PRs #35, #36). The SDK supplies one automatically.
    Trade-off: safe retries without double extraction; direct HTTP callers must send the header.
23. **Recovery and retry: a lost Postgres acknowledgment is repaired by verifying the committed Neo4j episode; failed episodes can be retried on the same ID with the graph's current config** (PR #36).
24. **NUL bytes rejected with 422** before they reach Postgres (PR #68).

#### Ingestion

25. **Ingestion is synchronous behind one in-process `ingestion_lock`, so Kairos runs one API worker** (PR #20; README "Current limits").
    Trade-off: simple and correct ordering per process; no horizontal scaling, and requests block for the whole extraction. *Unmerged follow-up:* branch `feat/per-graph-ingestion-locks` replaces the global lock with per-graph locks and a concurrency cap.
26. **If Postgres is down, ingestion returns 503 instead of ingesting with Graphiti defaults** (PR #32).
    Trade-off: no silently mis-configured episodes; availability depends on Postgres.
27. **Per-graph ingestion config (entity types, edge types, edge-type map, excluded types, instructions), applied at ingestion** (PRs #16, #32).
28. **Auto-Config (AC): fieldless configs only (`fields: []`), verified by a blind A/B extraction gate before saving, with one retry and auto-revert** (PR #70).
    Trade-off: our tests showed custom fields roughly doubled input tokens with no score gain, so AC never proposes fields; configs that already have custom fields return 409 (PR #81). Background AC is off by default (`KAIROS_AUTO_CONFIG=0`) and runs at episode milestones 5 and 10.
    Evidence: LoCoMo conv-26 recall 77.6% → 84.9%; LongMemEval-S zero-edge episodes ~41% → 2.2%.
    An applied proposal replaces the graph's whole config, so `{"apply": false}` previews it first. Safeguards: a second review on the same graph returns 409; the save is compare-and-swap, so a PATCH made during a review is never overwritten; the gate uses the same model and LLM client as production extraction (no separate AC model).
29. **AC writes to the existing `kairos.ingestion_configs` table** (zero migrations), and never writes to Neo4j while testing (PR #70).
30. **Selective reasoning: `reasoning="low"` for entity and edge extraction only; deduplication, edge resolution, and summaries stay at `none`** (PR #71, `KAIROS_EXTRACT_REASONING`).
    Trade-off: +2.1 pts on a 3-conversation LoCoMo A/B (87.5% → 89.6%), about cost-neutral, slightly faster.
31. **Explicit GPT-6 prompt caching: static instructions moved into `system`; chat history pinned in an "anchored" 5-episode block that rolls forward** (PR #63, `KAIROS_PROMPT_CACHE=1`).
    Trade-off: ingestion cost −37.6% (text) and −39.6% (chat); we pad `resolve_edge` with ~270 tokens of examples to cross the 1,024-token cache minimum. Skips itself on non-GPT-6 models.
    Rejected variants: putting the 5 anchored transcripts in `system` saved slightly more but dropped conv-26 accuracy by 5.9 pts; a prefix shared across prompts got 0% hits because OpenAI hashes each prompt's JSON response schema into the cache key.
    - **31a. Kept an LLM call for every `resolve_edge` (fact deduplication and contradiction check)** even though it was ~65% of ingestion LLM calls and 84% of calls found nothing.
      We tried four ways to skip or batch it and rejected all four: an embedding-similarity gate (skipped only 3.1% without losing contradictions), a local NLI cross-encoder (skipped 7.1%; flagged different-date events as contradictions), a larger local classifier (4.9%, too slow on CPU), and one batched call per episode (input −72% but output +389%, slower, and duplicate/contradiction recall fell to 54%/33%). Prompt caching (item 31) cut its cost instead.
32. **Configurable embedder; optional local TEI sidecar (`BAAI/bge-base-en-v1.5`) behind a Compose profile; OpenAI stays the default** (PR #62).
    Trade-off: search latency 318/656 ms → 81/96 ms (p50/p95) and no embedding API cost, for ~950 MiB RAM, at 83.6% vs 84.9% on LoCoMo conv-26. Changing models requires `scripts/reembed.py` (batches of 32, TEI's limit); nothing stops a mismatched model at startup.
    Other candidates: `bge-small-en-v1.5` (82.9%, half the RAM; a lighter option), `nomic-embed-text-v1.5` (broke under TEI's ONNX runtime), `Qwen3-Embedding-0.6B` (too heavy for CPU: 3.6 GiB, 248 ms p95).
33. **No file parsing or automatic chunking**; content must fit the model's context window (README).
34. *Open (PR #82):* single-call joint entity + temporal-fact extractor; `state` vs `event` fact classification so past events are not invalidated; skip entity-summary LLM calls; flatten Markdown tables; AC requires a larger win (`net >= 2`) to replace a non-blank config.
    Details: the joint extractor (`KAIROS_JOINT_EXTRACTOR=1`) hands JSON episodes and configs with custom fields back to Graphiti's own pipeline; skipping summaries (`KAIROS_SKIP_ENTITY_SUMMARIES=1`) follows from the context block no longer using them (item 45); table flattening changes only the text sent to Graphiti, never the stored Postgres content.
35. *Open (PR #15):* bulk ingestion with a background worker, Postgres advisory lock (one worker per database), all-or-nothing batches retried once, separate tables.
    Trade-off under discussion: bulk episodes are not regular episodes (no per-episode retry/delete, no `episode_ids` in search).

#### Search and retrieval

36. **Presets instead of raw Graphiti recipes: `fast` (BM25 + vector, RRF), `balanced` (fast + context facts, default), `accurate` (adds BFS traversal + cross-encoder)** (PR #12).
    Trade-off: simple API; `accurate` makes one LLM call per candidate and was ~4× slower for a small gain, so it is not the default. Default `limit` is 20 for every preset.
37. **Replaced graph traversal in `balanced` with "context facts": up to 5 facts within 2 hops of each graph's top fact, closest to the query** (PR #12).
    Trade-off: traversal fanned out from high-degree nodes and ignored the query (scored below `fast` in our test); context facts help cross-graph questions. They don't count toward `limit`.
38. **Fixed Graphiti's BM25 query (missing parentheses meant only the last `group_id` returned keyword hits)** in Kairos rather than limiting search to one graph (PR #12).
    Trade-off: multi-graph search is a product requirement (shared knowledge + one person's data); Graphiti has a second query builder with the same bug, so an upgrade could reintroduce it.
39. **Each request uses a copy of the preset** because Graphiti's recipes are shared module-level objects (PR #12).
40. **Embed the query once per search** and share it between ranked search and context facts (PR #12; ~0.51 s → 0.34 s).
41. **If the context step fails, return the ranked facts instead of an error** (PR #12).
42. **Search results are re-checked against the selected graphs; anything from an unselected graph returns 502** (PR #28, README).
    Trade-off: defense in depth over silent filtering.
43. **Search `scopes` (`facts`, `entities`, `episodes`; default `facts`)** (PR #43).
44. **Context expansion only for graphs that produced a ranked fact, run concurrently; 2-hop paths constrained to one `group_id`** (PR #69).
    Trade-off: removed up to 60 sequential Neo4j round-trips and unrelated cross-graph facts.
45. **`POST /v1/search/context` returns a formatted, ready-to-paste context block** (PR #50), later changed to **dated `<FACTS>` + verbatim `<EXCERPTS>` from top source episodes, with no entity summaries** (PR #64).
    Trade-off: Graphiti's entity summaries keep invalidated facts and repeat facts; dropping them gave LoCoMo 81.2% → 88.0% with 27% fewer tokens (median 1,928). Excerpt windows are heuristic (term matching). Retired facts are labelled with their dates, never rewritten by an LLM.
    Rejected along the way: whole episodes instead of excerpts (85.2%; long chats used up the budget), ±2-line windows (no better than ±1), `MENTIONS` links (−0.3 pts and +40 ms on all 10 conversations), adjacent episodes (−1.0), six shorter excerpts (−1.4), compressed date formatting (−1.8; saved only 133 tokens).
46. *Open (PR #82):* valid facts first, with separate historical slots for invalidated/expired facts; default context limit 15 → 25; dedupe identical facts; relative dates (`as_of`).

#### Deletion and governance

47. **Episode delete removes only the graph memory that episode alone supports; the Postgres row becomes a tombstone (`status = 'deleted'`)** (PR #52).
    Trade-off: shared facts survive; text is retained unless purged. Pending episodes return 409.
48. **Permanent deletion ("Delete forever") is dashboard-only** (PR #58).
    Trade-off: admins can purge; agents cannot. Purge also removes idempotency keys, so a replayed old request re-ingests.
49. **Graph and application deletion not supported yet**; applications can't be renamed (README).

#### MCP server

50. **Separate `kairos-mcp` package that calls Kairos through `kairos_sdk`**, so the API's validation and auth apply (PR #47).
51. **Remote Streamable HTTP, stateless,** instead of stdio (PR #47).
    Trade-off: one shared server for a team and any client; needs HTTPS (Caddy) and host checks (`KAIROS_MCP_ALLOWED_HOSTS`).
52. **Three tools: `list_graphs`, `search_memory` (searches every readable graph by default), `add_memory` (background save; failures reported on the next tool result)** (PR #47).
    Trade-off: agents don't wait for extraction; errors arrive late.
53. **`add_memory` takes `entry_type`: `report` (stored as a message with the user as speaker) or `knowledge` (text unchanged)** — plain-text progress reports lost the person in 10 of 10 tests.
54. **Agent behavior is set through distributable skills (`kairos-memory`, `setup-kairos`)** instead of an MCP setup prompt (PR #61).

#### Dashboard and dev UI

55. **Dev UI (`/dev/ui`) streams one trace per request (NDJSON) with no stored trace state; off unless `KAIROS_DEV=1`** (PR #4).
    Graphiti is not modified and its OpenTelemetry tracer is not used: Kairos passes wrapped `llm_client` and `embedder` objects into `Graphiti(...)`, and records only requests that ask for a trace (PR #41).
56. **Dashboard: React/TypeScript/Vite/Ant Design, built in a Docker Node stage and served by FastAPI at `/dashboard/`** (PR #37).
    Trade-off: one container serves API + UI.
57. **Graph explorer on React Flow with our own bounded radial layout (cap 200 entities / 400 facts), not Mastra** (PR #40).
    Trade-off: avoids Mastra's licence restrictions; more layout code to own. PR #45 lists accepted trade-offs (line crossings, truncated labels when zoomed out).
58. **Traced dashboard search always uses `balanced`, limit 20; answer preview cites facts as `[F1]`, capped at 40 facts / 16,000 characters** (PR #41).
    Trade-off: `accurate`'s reranker calls aren't recorded, so the trace couldn't show them. History lives only in the browser tab.
59. **Dashboard built in stacked slices** (PRs #37–#45); later grouped into one PR (#78) because stacked merges left work off `main` (PR #46).

#### Deployment and operations

60. **The Compose file is the product: one `compose.yaml`, one `.env`, one command** (PR #20).
61. **Bundled databases only in the first version** (PR #20).
    Trade-off: the Nov 1 recommendation wanted Kairos to point at any Neo4j the customer already runs (including AuraDB); the first release narrowed that to keep setup to one command.
62. **API port bound to `127.0.0.1`; public access only through Caddy over HTTPS** (PRs #20, #47).
    Trade-off: safe by default; remote use needs the `https` profile.
63. **Caddy (automatic Let's Encrypt) chosen over nginx**; `sslip.io` for DNS on the demo EC2 instance.
64. **Image built on the server from the repository; no registry image** (PR #20).
    Trade-off: no publishing pipeline; outside developers need repo access.
65. **Server-side exception logging while client errors stay generic** (PR #68).
66. *Open (PR #66):* Terraform proof-of-concept: one EC2 instance in a new VPC running the same Compose stack; secrets in SSM Parameter Store; data and TLS certificates on a separate EBS volume; upgrade = replace the instance.
    Trade-off: simple and survivable upgrades; single instance, no high availability. Terraform chosen over AWS CDK (multi-provider, no CDK bootstrap); Terraform vs OpenTofu licensing not settled.

#### Evaluation approach

67. **Judge search by answer quality, not by whether expected facts appear in results**: LLM-written answers scored against a guide written before answers existed, with decision rules fixed in advance (net question wins; a margin of 1 or 2 counts as a tie).
68. **Benchmarks: LoCoMo (shipped context block 88.0%; 87.3% on 9 unseen conversations) and LongMemEval-S**, plus our own healthcare and dev-team storylines so configs are tested across domains, not tuned to one benchmark.
69. **Extraction-only A/B with a blind pairwise judge** for config decisions (cheap: ~$0.10–0.15 per test), using net wins rather than lost-episode counts because of run-to-run noise.

#### Considered and deferred

70. **Entity rename** — Graphiti never updates an entity's name; a rename route was designed but not built. Rejected: modelling names as `HAS_NAME` edges.
71. **Swappable LLM providers (Anthropic, OpenAI-compatible)** — designed, not built; only the embedder is swappable today.
72. **Default ingestion config per graph kind / shared config per data kind** — not designed yet.
73. **Search over episode text, not only facts** — partly addressed by `<EXCERPTS>` in the context block (PR #64) and the `episodes` scope (PR #43).
74. **Multi-worker / multi-instance concurrency, queues** — deferred; see item 25.

---

### Bulk ingestion: design decisions and trade-offs

#### How it runs

- **A. Background task inside the API process.** A Postgres advisory lock keeps it to one worker per database.
  - Trade-off: reuses the API's Graphiti client, so prompt caching and selective reasoning apply to bulk, and there is no extra service to deploy. But a bulk backlog shares CPU and memory with the API, and queued batches wait while the API is down.
- **B. Separate worker service in compose.**
  - Trade-off: isolates bulk load from the API, but adds a service to deploy and its own Graphiti client (no shared prompt cache or reasoning setup).

**Status: chose A.** Reusing the API's Graphiti client brings caching and selective reasoning with no new service.

#### Where data lives

- **A. Own tables:** `kairos.bulk_ingestions`, `kairos.batch_processes`, `kairos.batch_episodes`.
  - Trade-off: bulk keeps per-batch state (attempts, cancelled) that episodes don't need, and regular episodes stay clean, since bulk is aimed at documents rather than messages. But bulk episodes don't appear in the episode routes, and status logic exists in two places.
- **B. Rows in `kairos.episodes`.**
  - Trade-off: one status model and one set of routes, but bulk rows and batch state mix into the episodes table and lists meant for messages.

**Status: chose A.** Keeping documents apart from messages keeps regular episodes clean and gives batches their own state.

#### Batching

- **A. Fixed episode count per batch.** Default 10 (`KAIROS_BULK_DEFAULT_BATCH_SIZE`); the caller may set `batch_size`. Each batch is one `add_episode_bulk` call.
  - Trade-off: simple and predictable for callers, and each episode is already capped at 10,000 characters. But a batch can reach ~100k characters, take longer and be more likely to time out (`KAIROS_BULK_BATCH_TIMEOUT_SECONDS`, default 600).
- **B. Also cap each batch by total characters.**
  - Trade-off: more even batch cost, but batch count is harder for callers to predict.

**Status: chose A.** Simplicity, with the per-episode cap limiting the worst case.

#### Safe retries of the request (idempotency)

- **A. Required `Idempotency-Key` header plus a SHA-256 of the validated request.** The same key and data replay the bulk ingestion (200); the same key with different data returns 409. Unique per graph.
  - Trade-off: matches episodes on `main`, and resending a 1,000-episode request after a network drop doesn't queue it twice. Callers must supply and keep a key.
- **B. No key; the client dedupes.**
  - Trade-off: simpler API, but a dropped response leads to duplicate bulk ingestions.

**Status: chose A.** It is consistent with episodes and protects large requests from double submission.

#### Failure handling and recovery (no automatic retries)

- **A. No automatic retries.** A batch that fails, times out or is interrupted by an API restart becomes `unconfirmed` (the bulk ingestion too, once nothing is waiting or running). One route per bulk ingestion, `POST /v1/graphs/{graph_id}/bulk-ingestions/{bulk_id}/retry`, queues every unconfirmed batch again. Each attempt first reconciles with Graphiti by episode name:
  - if every episode is saved and has extracted facts or entities, the batch is marked succeeded without calling Graphiti;
  - otherwise episodes already saved are sent again with their Graphiti UUID (extracted again, not saved twice), and the missing ones are sent as new.
  - Trade-off: never writes duplicates into Graphiti, mirroring regular episodes (PR #36). But a failed batch waits for a person or client to call `/retry`.
- **B. Automatic retries** (previously `MAX_AUTOMATIC_ATTEMPTS = 2`, `retry_scheduled`, and `recover_interrupted_batches` queuing interrupted batches again).
  - Trade-off: recovers transient failures unattended, but `add_episode_bulk` is not atomic (episodes are saved in one transaction, extractions in a second), so a rerun can duplicate Graphiti writes.
- Rejected for partial batches: refuse and require deleting the whole bulk ingestion. Safer but clumsier.

**Status: chose A.** Graphiti bulk writes aren't atomic, so retries must reconcile first and be requested.

#### Tracing graph data back to Kairos

- **A. Graphiti episode names `kairos-bulk:<bulk_id>:<sequence_index>:<name>`.**
  - Trade-off: Graphiti's bulk result doesn't map cleanly back to inputs, while the name survives partial writes, so deletion and retry can both find episodes in Neo4j. But lookups match on names and prefixes, and changing the format would break existing data.
- **B. Store each episode's Graphiti UUID in a Postgres column.**
  - Trade-off: exact lookups, but the mapping is lost when a write is partial or recording the outcome fails.

**Status: chose A.** The name is the one link that survives partial writes.

#### Deletion

- **A. In the background, one Graphiti episode per step under both locks**, with Neo4j as the record of what is left. Statuses `deleting` → `deleted` or `delete_failed` (send the delete again to retry). Pending and unconfirmed batches are cancelled. Postgres rows and episode text are kept unless deleted forever (`purge_on_delete`, dashboard only), which removes the rows once the graph is clear.
  - Trade-off: a large delete never blocks regular ingestion for long, and after a restart it continues from what Neo4j still holds. But deletion is slow and is a status the caller has to follow.
- **B. Synchronous delete of everything at once.**
  - Trade-off: immediate result, but it holds the locks for a long time and can't resume after a crash. Accidental deletions means raw data is permanently lost.

**Status: chose A.** Regular ingestion stays responsive and deletion survives restarts.

#### Ingestion config

- **A. Read when each batch runs.**
  - Trade-off: matches regular episodes. But changing the config partway through gives one bulk ingestion mixed extraction settings. (If a few batches failed and the user changes the config, new batches won’t have the same saved config as the ones that passed, leading to inconsistent extraction.)
- **B. Fixed when the request is submitted.**
  - Trade-off: consistent within a bulk ingestion, but behaves differently from episodes. If a user wants to change the config for a few failed batches, they’d have to submit a new request and apply that config to the entire bulk.

**Status: chose B.** Since a retry only re-runs unconfirmed batches, this keeps data extraction consistent for the bulk as a whole.

#### Visibility

- **A. Status route with paged batches, a list route, the dashboard bulk page, and the SDK** (`client.bulk_ingestions`, including `wait`, which stops at `deleted` or `delete_failed` after a delete).
  - Trade-off: more surface to maintain, but every client can follow progress.
- **B. Status route only.**
  - Trade-off: less to maintain, but no overview or tooling.

**Status: chose A.** Bulk ingestion can take minutes per batch. Users need a way to see progress. List shows every bulk ingestion at a glance and paged batches show which one failed and why. With only the status route, every client would have to build that tooling itself or continue without knowing the condition of the batches.

#### Privacy of errors

- **A. Store and return only the exception type** (`error_type` on batches and the bulk ingestion).
  - Trade-off: episode content never leaks through errors, but debugging needs server logs.
- **B. Store the full error message.**
  - Trade-off: easier debugging, but messages can contain episode content.

**Status: chose A.** Error messages can contain episode content. Since bulk ingestion is something for devs and admins, the access they have is already more than what the documents would contain.

#### `reference_time`

- **A. Optional.** It defaults to the time the request is accepted and is then fixed in the stored request, so retries reuse it.
  - Trade-off: consistent with episodes. But a backfill that omits it gets the submission time, not when the content happened.
- **B. Required on every episode.**
  - Trade-off: forces real timestamps for backfills, but differs from episodes.

**Status: chose A.** It is consistent with episodes so users can expect consistent data. Since the entire bulk is being processed, a safe assumption is that they share the same ingestion time: one bulk, one ingestion.

---

### Key decisions at a glance

The most consequential decision was to **let Graphiti own extraction and graph memory while Kairos owns the application boundary, source records, and retrieval policy**. That let the team ship a temporal memory system quickly. It also created the main engineering trade-offs: coordinating two databases, controlling model cost, and adapting Graphiti’s defaults to the accuracy and latency Kairos needed.

#### Architecture Decisions

| Decision | What it brought us | Trade-off |
|---|---|---|
| Wrap Graphiti and pin its version. | Temporal facts, entity resolution, contradiction handling, and graph retrieval without building them from scratch. | Kairos inherits Graphiti’s prompt behavior and bugs. The team patched multi-graph keyword search locally and owns compatibility when upgrading. |
| Keep Postgres as the source record and Neo4j as graph memory. | Original episodes survive extraction failures. Callers use a stable Kairos episode ID for history, retry, and provenance. Multiple episodes can support one fact, so deleting one source can preserve a fact supported elsewhere. | The stores cannot commit atomically. Kairos uses graph-scoped idempotency, explicit retry, and mapping recovery. Search keeps authorized facts when a source mapping is missing, so the returned source list can be incomplete. |
| Use logical graph namespaces in one Neo4j database. | User and shared graphs are inexpensive to provision and can be searched together. | Isolation depends on application ownership checks, graph filters, and result checks. Public HTTP keys authorize at the application level. Individual Postgres grants narrow MCP access, while the application backend owns end-user authorization over HTTP. |
| Serialize regular ingestion in one API worker. | A straightforward write-ordering model. The HTTP request reports success after extraction and graph storage. | One slow extraction can hold up other ingestion requests, including requests for other graphs. Search can continue while ingestion is waiting on I/O. MCP’s early acknowledgment comes from an in-memory task, so a restart before the API saves the source can lose that submission. |
| Ship a self-hosted Compose stack with separate operator and agent surfaces. | Customers control storage and model credentials. Operators provision access and handle permanent deletion through the dashboard. Agents use portable skills and MCP for recall and saving. | Customers operate the databases, TLS, backups, and model billing. MCP has its own access checks, and the team maintains the dashboard and SDK alongside the API. |

#### Performance and quality decisions

| Decision | Trade-off |
|---|---|
| Make ingestion configurable per graph, and gate fieldless auto-config with an extraction A/B test. | Teams can tune extraction to their data. Manual configs support typed attributes. Auto-config uses descriptions and instructions because the team’s custom-field tests added substantial input tokens without improving recall. The gate adds model calls up front and saves a proposal only if it passes. Reported results include **77.6% → 84.9% recall** on LoCoMo conv-26 and **~41% → 2.2% zero-edge episodes** on LongMemEval-S |
| Keep LLM-based fact resolution and reduce its cost with prompt caching. | The team’s attempts to skip or batch contradiction checks either saved little or hurt recall. Caching the stable prompt and a rolling five-episode history block preserved the resolution step and cut reported ingestion cost by **37.6% for text** and **39.6% for chat**. The cache layout adds complexity and can omit older entries from the fetched history window. Selective `low` reasoning on extraction improved **87.5% → 89.6%** on a separate three-conversation A/B at roughly equal cost |
| Run embeddings locally with BGE and TEI. | The team measured search latency dropping from **318/656 ms to 81/96 ms p50/p95** on LoCoMo conv-26. The trade-off was roughly **950 MiB RAM**, a small measured accuracy drop, and the need to regenerate stored vectors when switching models. The final Compose setup uses local BGE by default. |
| Default to bounded `balanced` retrieval. | `fast` combines keyword and vector ranks. `balanced` adds up to five query-relevant facts within two hops for each matched graph. `accurate` adds broader traversal and model reranking. The team found broader traversal could fan out into irrelevant facts, and model reranking was roughly **4× slower** for a small gain in its tests. Reusing one query embedding and expanding only matched graphs reduced extra work on the default path. |
| Give the answer model dated facts and source excerpts. | The team replaced entity summaries with dated facts and short, query-focused excerpts. This reduced duplication and made superseded facts visible as history. The reported 10-conversation LoCoMo evaluation rose from 81.2% to 88.0% answer accuracy with 27% fewer context tokens. The trade-off is that excerpt selection uses keyword heuristics and can miss relevant wording |

#### Implementation Choices

| Decision | Trade-off |
|---|---|
| Apply ingestion config changes to future episodes and explicit retries. | This avoids automatically reprocessing the graph every time a config changes. A graph can contain facts extracted under different rules. |
| Use LLM reranking only for facts in `accurate` | Kairos keeps rank fusion for entities and episodes because the model-based reranker can collapse distinct records with identical names or content. This preserves those results while giving up model-based reranking for those scopes. |
| Manage developer invites separately from graph permissions. | An invite issues a credential. MCP checks current grants, so redeeming an old invite cannot restore access an operator revoked. Canceling an invite leaves its grant records in place, so access changes are managed separately. |
| Separate removing graph memory from permanently erasing the source. | Ordinary delete preserves the source record for history. Admin purge erases that record and its replay key, so resubmitting the old request can create a fresh episode. |
| Kairos enforces per-developer graph grants at the MCP layer. | The same developer key can also call the HTTP API directly or through the SDK. On that path, Kairos checks whether the application owns the graph. For example, an MCP grant can limit a developer to Graph A in MCP while the same key can access Graph B through the API if both graphs belong to the same application. |

#### Other

- **Durable regular ingestion is an accepted design.** ADR 022 puts source acceptance and job creation in one Postgres transaction and keeps a single writer. That gets callers a durable receipt quickly. They then need to check status when they depend on the extracted facts.
- **Bulk ingestion is a separate open PR.** It uses an in-process worker coordinated by a Postgres advisory lock, separate bulk tables, and fixed-count batches. This avoids another service and reuses the extraction client, while sharing API resources and giving bulk episodes a separate lifecycle. Graphiti can write part of a batch, so retries are explicit and reconcile existing writes first. The current diff **snapshots the ingestion config at submission** for consistent retries, even though the PR description still says each batch reloads it.
- **Joint extraction and current-first search are still open.** PR #82 combines extraction calls for eligible episodes, distinguishes ongoing states from historical events, and reserves room for historical facts in search. The Terraform proof of concept is also open. It simplifies single-instance AWS deployment and preserves data across instance replacement, with a single instance as the availability boundary.
