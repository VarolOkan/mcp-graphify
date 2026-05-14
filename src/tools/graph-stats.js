export const schema = {
  type: "object",
  properties: {},
};

export function handler(store) {
  const result = store.stats();
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
}
