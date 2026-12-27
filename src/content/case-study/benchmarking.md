We benchmarked Kairos to test how it compared against other memory services on four measures: accuracy, latency, context size, and ingestion cost.

To keep comparisons as fair as possible:

- We configured each public benchmark as intended by its developers.
- Wherever possible, we used the same models and judge prompts as other evaluators.
- Whenever benchmark instructions were ambiguous, we chose the interpretation that made the benchmark more difficult.

We wanted the benchmarks to expose our solution’s flaws so that we could address them.

We evaluated end-to-end answer quality using blind judges across four datasets: synthetic multi-graph healthcare- and engineering- team storylines, the full 10-conversation LoCoMo benchmark*, and a 50-question stratified sample of LongMemEval-S. We used the same judge models and prompts as the published baselines, tracked true prompt-cache write billing, and tested every change in controlled ablations.

*Although LoCoMo is not the most rigorous benchmark by modern standards, we still included it in our benchmarking work. By using the same judging prompts and models as other providers, we offer a consistent comparison between Kairos and the leading alternatives.*

Testing exposed several bottlenecks in Graphiti:

| Problem (Graphiti) | Solution (Kairos) | Result (Before → After) |
|---|---|---|
| Graphiti’s entity summaries contained facts that are undated and possibly stale. | Replace entity summaries with dated facts and episode excerpts. | Accuracy (LoCoMo): 79.5% → 88.0%; Context Size: −27% |
| Unconfigured ingestion often produced zero-fact episodes. | Add blind A/B-tested auto-configuration for custom ontologies. | Zero-Fact Episodes (LongMemEval-S): 41% → 2.2% |
| Hosted embedding model calls added round-trip latency during search. | Switch to an open-source, locally-hosted embedding model. | P95 Latency: 656ms → ~92-127ms |
| Graphiti did not utilize prompt caching during ingestion. | Add a rolling 5-episode prompt cache. | Ingestion Token Cost: −39.6% (54.5% cached) |
| Graphiti’s extraction pipeline made separate LLM calls for facts and entities. | Merge extraction into a single-call joint extraction pipeline. | Extraction Token Cost: −54.5% |

<visual: search latency of Kairos, Zep and Mem0>

<visual: chat ingestion cost of Kairos, Mem0 and Graphiti>

Addressing these bottlenecks allowed Kairos to reach 90.8% accuracy on LoCoMo at ~2,185 tokens, and 90.0% (45/50, with 98.9% session recall) on LongMemEval-S at ~2,614 tokens (97.7% smaller than full-history prompts).

<visual: LoCoMo accuracy against context size>

<visual: LongMemEval-S accuracy against context size>

The main takeaway is that reliable AI memory depends less on large context windows or clever heuristics and more on clean extraction, strict temporal boundaries, and compact, verifiable context.
