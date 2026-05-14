export const schema = {
  type: "object",
  properties: {
    id: { type: "string", description: "Exact node ID (e.g. auth_login)" },
    label: { type: "string", description: "Fuzzy label match" },
  },
};

export function handler(store, { id, label }) {
  const node = id ? store.getNode(id) : store.findNodeByLabel(label);
  if (!node) {
    return {
      content: [{ type: "text", text: JSON.stringify({ error: "Node not found", id, label }) }],
    };
  }
  const { edges } = store.getNeighbors(node.id, 1);
  return {
    content: [{ type: "text", text: JSON.stringify({ node, edges }) }],
  };
}
