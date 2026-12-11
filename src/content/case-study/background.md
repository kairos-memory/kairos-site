Consider the following scenario:

Mark, Ivy, and Alex are a team of engineers building an e-commerce application, each using their own AI coding agents. Their project knowledge is scattered across individual agent conversations, meeting notes, Linear issues, and their GitHub repository.

<visual: the 3 people, their agents, chats, and distributed project knowledge>

### Agentic Application Architecture

In its simplest form, an agentic application such as Claude Code consists of three components: an end user, the application itself, and a large language model (LLM). The application receives the end user’s query, sends it to the LLM, and returns the LLM-generated response to the end user:

<visual: Mark asking his agent a question like ‘What are some common payment methods for an e-commerce application?’>

```
End User     Application     LLM
[Mark] <—> [Claude] <—> [Opus 5.5]
```

### LLMs are stateless

By itself, the LLM remembers nothing between requests:

```
[end user] <—> [chatbot app] <—> [LLM]
[end user] <—> [chatbot app] <—> [LLM]
[end user] <—> [chatbot app] <—> [LLM]
```

<visual: repeated over 2–3 turns with no context or history between turns, showing that LLMs forget everything between turns>

<visual: Mark saying ‘our application only accepts credit cards’ and the LLM responding ‘ok’>

<visual: Mark asking ‘what payment methods do we support?’ and the LLM responding ‘I don’t know’>

So if the model itself doesn’t remember anything, how does an application like Claude seem to remember the things you’ve said to it?

### The Context Window

The answer lies in the LLM’s context window. Behind the scenes, Claude passes your conversation history to the model’s context window, allowing it to “remember” your past messages and answer accordingly:

```
[end user] <—> [chatbot app] <— context=[] —————————————————> [LLM]
[end user] <—> [chatbot app] <— context=[messages...] ——————> [LLM]
[end user] <—> [chatbot app] <— context=[more messages...] —> [LLM]
```

<visual: the same example with Mark over 2–3 turns, now with the history appended, and the LLM correctly responding that the application only accepts credit cards>

The context window is the only way to give an LLM memory. So every memory system ultimately boils down to the same question: “what do we put in the context window?”

To illustrate this, let’s design a memory system for an agentic application like Claude.
