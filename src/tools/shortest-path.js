export const schema = {
  type: "object",
  properties: {
    source: { type: "string", description: "Starting node ID or label" },
    target: { type: "string", description: "Target node ID or label" },
  },
  required: ["source", "target"],
};

export function handler(store, { source, target }) {
  const resolve = id => {
    const n = store.getNode(id) || store.findNodeByLabel(id);
    return n ? n.id : null;
  };
  const srcId = resolve(source);
  const tgtId = resolve(target);
  if (!srcId || !tgtId) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            found: false,
            error: !srcId ? `Source "${source}" not found` : `Target "${target}" not found`,
          }),
        },
      ],
    };
  }
  const result = store.shortestPath(srcId, tgtId);
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
}
