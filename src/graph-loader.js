import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { GraphStore } from "./graph-store.js";

export function loadGraph(graphDir) {
  const graphPath = join(graphDir, "graph.json");
  const labelsPath = join(graphDir, ".graphify_labels.json");

  let data;
  try {
    const raw = readFileSync(graphPath, "utf-8");
    data = JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to load graph from ${graphPath}: ${err.message}`);
    process.exit(1);
  }

  const store = new GraphStore(data);

  if (existsSync(labelsPath)) {
    try {
      const labels = JSON.parse(readFileSync(labelsPath, "utf-8"));
      store.applyCommunityLabels(labels);
    } catch {
      console.warn(`Warning: failed to parse ${labelsPath}`);
    }
  }

  return store;
}
