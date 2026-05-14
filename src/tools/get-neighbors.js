export const schema = {
  type: "object",
  properties: {
    nodeId: { type: "string", description: "Node ID to find neighbors for" },
    maxDepth: { type: "number", default: 1, description: "How many hops out" },
  },
  required: ["nodeId"],
};

export function handler(store, { nodeId, maxDepth }) {
  const node = store.getNode(nodeId);
  if (!node) {
    return {
      content: [{ type: "text", text: JSON.stringify({ error: "Node not found", nodeId }) }],
    };
  }
  const { nodes, edges } = store.getNeighbors(nodeId, maxDepth || 1);
  return {
    content: [{ type: "text", text: JSON.stringify({ source: node, nodes, edges, depth: maxDepth || 1 }) }],
  };
}
