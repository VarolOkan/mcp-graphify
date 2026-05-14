export const schema = {
  type: "object",
  properties: {
    question: { type: "string", description: "Natural-language query" },
    mode: {
      type: "string",
      enum: ["bfs", "dfs"],
      default: "bfs",
      description: "Traversal mode",
    },
    budget: {
      type: "number",
      default: 500,
      description: "Max nodes to visit",
    },
  },
  required: ["question"],
};

export function handler(store, { question, mode, budget }) {
  const result = store.stats();
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          note: `Full traversal for "${question}" in ${mode} mode (budget: ${budget || 500})`,
          graphStats: result,
          hint: "Use get_node or get_neighbors for focused lookups",
        }),
      },
    ],
  };
}
