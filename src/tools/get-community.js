export const schema = {
  type: "object",
  properties: {
    communityId: {
      type: ["string", "number"],
      description: "Community ID (e.g. '0', '1')",
    },
  },
  required: ["communityId"],
};

export function handler(store, { communityId }) {
  const result = store.getCommunity(communityId);
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
}
