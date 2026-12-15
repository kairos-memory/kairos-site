Our goal in benchmarking Kairos was to verify whether our open-source, self-hosted temporal knowledge graph could match or beat paid hosted memory services on accuracy, latency, context size, and ingestion cost. A few notes before we go any further. All public benchmarks were configured as intended by the developers. Whenever possible we used identical LLM models and judge prompts as others. If a judgement call had to be made we tried to err on the side of making the benchmark more difficult. We wanted to expose our flaws so we could address them.

How data is presented to an LLM matters, it is not always enough to retrieve the relevant facts. Our system must present data in a way that makes it easy for the LLM to transform that data into a useful answer. So, rather than checking whether expected facts showed up in search results, we evaluated end-to-end answer quality using blind judges across multiple domains: synthetic multi-graph healthcare and engineering-team storylines, the full 10-conversation LoCoMo benchmark*, and a 50-question stratified sample of LongMemEval-S. We matched the exact judge models and prompts used in published baselines, tracked true prompt-cache write billing, and tested every change in controlled ablations.

Testing exposed four major shortcomings in default Graphiti:

1. **Fact retrieval hit a ceiling.** Strict fact retrieval topped out at ~81% accuracy, no matter how many facts we returned. Graphiti’s entity summaries quietly leaked undated, invalidated facts, which only confused the answering LLM and inflated costs. Replacing summaries with dated facts and episode excerpts lifted LoCoMo from 79.5% to 88.0% while cutting context size by 27%.
2. **Ingestion missed facts.** Unconfigured ingestion often produced zero-fact episodes where we would expect multiple facts to be found. Adding a blind A/B-gated, fieldless Auto-Config fixed these extraction gaps without the ~2× token overhead of custom fields.
3. **Search was slow.** Switching to an open-source, locally hosted embedding model avoided cloud embedding round-trips and fees, dropping search latency from 656 ms p95 to ~92–127 ms.
4. **Ingestion was expensive.** We weren’t being judicious with our LLM calls during ingestion. Combining a rolling 5-episode prompt cache, a single-call Joint Extractor with selective low-effort reasoning, and `state` versus `event` fact protection cut chat ingestion costs by 51.8% from Graphiti’s out-of-the-box baseline, and eliminated false invalidation of one-off historical events.

<visual: search latency of Kairos, Zep and Mem0>

<visual: chat ingestion cost of Kairos, Mem0 and Graphiti>

Addressing these bottlenecks allowed Kairos to reach 90.8% accuracy on LoCoMo at ~2,185 tokens. And 90.0% (45/50, with 98.9% session recall) on LongMemEval-S using 2,614 tokens, which is 97.7% smaller than full-history prompts. The main takeaway is that reliable AI memory depends less on larger context windows or clever heuristics and more on clean extraction, strict temporal boundaries, and compact, verifiable context.

<visual: LoCoMo accuracy against context size>

<visual: LongMemEval-S accuracy against context size>

*Though LoCoMo has fallen out of favor we still used it as one of our benchmarks. In a vacuum there are better tests, but by replicating the exact conditions (judging prompts, LLM model selection) we are able to use it to get an idea of how Kairos stacks up vs some of the leading options.
