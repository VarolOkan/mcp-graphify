export const schema = {
  type: "object",
  properties: {
    topN: { type: "number", default: 10, description: "Number of top nodes" },
  },
};

export function handler(store, { topN }) {
  const result = store.godNodes(topN || 10);
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
}
