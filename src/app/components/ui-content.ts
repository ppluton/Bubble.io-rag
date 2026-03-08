export const UI_CONTENT = {
  productName: "Bubble Knowledge Assistant",
  subtitle:
    "A source-grounded RAG assistant built on exported Bubble documentation.",
  snapshotLabel: "Knowledge base snapshot: March 8, 2026",
  snapshotShort: "Snapshot: Mar 8, 2026",
  signals: [
    "RAG-powered answers",
    "Grounded in exported Bubble documentation",
    "Documentation was exported, analyzed, and chunked before indexing",
    "Responses may miss Bubble changes published after March 8, 2026",
  ],
  promptSuggestions: [
    "Explain Bubble workflows and when to use backend workflows.",
    "How should I structure privacy rules for a multi-tenant Bubble app?",
    "Compare option sets, app data types, and custom states in Bubble.",
  ],
  featureCards: [
    {
      title: "Ask the Bubble docs",
      description:
        "Query the exported knowledge base in natural language without browsing the docs manually.",
    },
    {
      title: "See cited sources",
      description:
        "Each grounded answer surfaces the Bubble pages and sections used during retrieval.",
    },
    {
      title: "Understand the snapshot date",
      description:
        "This assistant relies on documentation exported, analyzed, and chunked on March 8, 2026.",
    },
  ],
  about: [
    "This is a Retrieval-Augmented Generation assistant that retrieves relevant Bubble documentation chunks before generating an answer.",
    "Answers are grounded in exported Bubble documentation, not just a model's general knowledge.",
  ],
  knowledgeBase:
    "Bubble documentation exported, analyzed, and chunked on March 8, 2026.",
  howToRead:
    "Use the source cards under assistant messages to inspect the documentation sections that informed the answer.",
  limits:
    "Bubble changes published after March 8, 2026 may not be reflected in the knowledge base.",
  trustBullets: [
    "Top matching documentation chunks are retrieved before generation.",
    "Source links remain visible under each grounded answer.",
    "You can switch providers or use your own API key without changing the knowledge base.",
  ],
} as const;
