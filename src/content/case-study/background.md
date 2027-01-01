Throughout this case study, we'll follow a team of engineers to illustrate how AI memory works and the challenges of managing it as knowledge evolves.

Mark, Ivy, and Alex are a team of engineers building an e-commerce application, each using their own AI coding agents. Their project knowledge is scattered across individual agent conversations, meeting notes, Linear issues, and their GitHub repository.

<visual: the 3 people, their agents, chats, and distributed project knowledge>

### 1.1 Agentic Application Architecture

In its simplest form, an agentic application such as Claude consists of three components: an end user, the application itself, and a large language model (LLM). The application receives the end user’s query, sends it to the LLM, and returns the LLM-generated response to the end user:

<visual: Mark asking his agent a question like ‘What are some common payment methods for an e-commerce application?’>

### 1.2 LLMs are stateless

By itself, the LLM retains no memory between requests:

<visual: repeated over 2–3 turns with no context or history between turns, showing that LLMs forget everything between turns>

So if the model itself doesn’t remember anything, how does an application like Claude seem to remember previous conversations?

### 1.3 The Context Window

The answer lies in the LLM’s **context window**. Behind the scenes, Claude passes your conversation history with each request, giving the model access to your previous messages:

<visual: the same example with Mark over 2–3 turns, now with the history appended, and the LLM correctly responding that the application only accepts credit cards>

If LLMs rely on the context window to recall information, then every memory system ultimately boils down to the same question:

> What do we put in the context window?

To illustrate this, let’s walk through the design of an agentic memory system.
