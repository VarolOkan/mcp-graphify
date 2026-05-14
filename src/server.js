import { McpServer, fromJsonSchema } from "@modelcontextprotocol/server";
import * as queryGraph from "./tools/query-graph.js";
import * as getNode from "./tools/get-node.js";
import * as getNeighbors from "./tools/get-neighbors.js";
import * as getCommunity from "./tools/get-community.js";
import * as godNodes from "./tools/god-nodes.js";
import * as graphStats from "./tools/graph-stats.js";
import * as shortestPath from "./tools/shortest-path.js";

function wrap(module) {
  return (store) => ({
    schema: fromJsonSchema(module.schema),
    handler: (args) => module.handler(store, args),
  });
}

export function createServer(store) {
  const server = new McpServer({
    name: "mcp-graphify",
    version: "0.1.0",
  });

  const tools = [
    ["query_graph", "Query the knowledge graph", queryGraph],
    ["get_node", "Get a single graph node", getNode],
    ["get_neighbors", "Get neighbors of a node", getNeighbors],
    ["get_community", "Get a community (cluster)", getCommunity],
    ["god_nodes", "Get the most connected nodes", godNodes],
    ["graph_stats", "Get graph statistics", graphStats],
    ["shortest_path", "Find shortest path between two nodes", shortestPath],
  ];

  for (const [name, description, mod] of tools) {
    const wrapped = wrap(mod)(store);
    server.registerTool(
      name,
      { title: name, description, inputSchema: wrapped.schema },
      wrapped.handler,
    );
  }

  return server;
}
