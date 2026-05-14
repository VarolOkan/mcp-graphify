#!/usr/bin/env node

import { resolve } from "node:path";
import { createServer as createHttpServer } from "node:http";
import {
  StdioServerTransport,
  WebStandardStreamableHTTPServerTransport,
} from "@modelcontextprotocol/server";
import { loadGraph } from "./graph-loader.js";
import { createServer } from "./server.js";
import { install, uninstall } from "./install.js";

function printHelp() {
  console.log(`
mcp-graphify — MCP server for graphify knowledge graphs

Usage:
  mcp-graphify serve [options]    Start the MCP server (default)
  mcp-graphify install [options]  Register with MCP hosts
  mcp-graphify uninstall [options] Remove from MCP hosts

Options (serve):
  --transport    Transport to use (stdio | http)          default: stdio
  --graph-dir    Path to graphify-out directory           default: ./graphify-out
  --port         HTTP server port                         default: 3100
  --help         Show this help

Options (install):
  --host         Target host (claude | opencode | vscode | windsurf | all)
                                                          default: all
  --graph-dir    Absolute path to graphify-out directory  required
  --skill        Also generate opencode SKILL.md

Options (uninstall):
  --host         Target host (claude | opencode | vscode | windsurf | all)
                                                          default: all
`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const val = argv[i + 1];
      if (val !== undefined && !val.startsWith("--")) {
        args[key] = val;
        i++;
      } else {
        args[key] = true;
      }
    } else if (!a.startsWith("-")) {
      args._.push(a);
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv);
  const command = args._[0] || "serve";

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  if (command === "install") {
    const host = args.host || "all";
    const graphDir = args["graph-dir"]
      ? resolve(args["graph-dir"])
      : resolve("./graphify-out");
    install(host, graphDir, { skill: !!args.skill });
    return;
  }

  if (command === "uninstall") {
    const host = args.host || "all";
    uninstall(host);
    return;
  }

  if (command === "serve") {
    const graphDir = resolve(
      args["graph-dir"] ||
        process.env.MCP_GRAPHIFY_GRAPH_DIR ||
        "./graphify-out",
    );
    const transportType = args.transport || "stdio";
    const port = parseInt(
      args.port || process.env.MCP_GRAPHIFY_PORT || "3100",
      10,
    );

    console.error(`Loading graph from ${graphDir}...`);
    const store = loadGraph(graphDir);
    const stats = store.stats();
    console.error(
      `Graph loaded: ${stats.nodes} nodes, ${stats.edges} edges, ${stats.communities} communities`,
    );

    const mcpServer = createServer(store);

    if (transportType === "http") {
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
      });
      await mcpServer.connect(transport);

      const httpServer = createHttpServer(async (nodeReq, nodeRes) => {
        try {
          const body =
            nodeReq.method === "POST" || nodeReq.method === "PUT"
              ? await new Promise((resolve) => {
                  const chunks = [];
                  nodeReq.on("data", (c) => chunks.push(c));
                  nodeReq.on("end", () =>
                    resolve(Buffer.concat(chunks)),
                  );
                })
              : undefined;
          const webReq = new Request(
            `http://localhost:${port}${nodeReq.url || "/"}`,
            {
              method: nodeReq.method,
              headers: nodeReq.headers,
              body,
            },
          );
          const webRes = await transport.handleRequest(webReq);
          const headers = {};
          webRes.headers.forEach((v, k) => {
            headers[k] = v;
          });
          nodeRes.writeHead(webRes.status, headers);
          nodeRes.end(await webRes.text());
        } catch (err) {
          console.error("Request error:", err);
          nodeRes.writeHead(500);
          nodeRes.end("Internal Server Error");
        }
      });

      httpServer.listen(port, () => {
        console.error(
          `mcp-graphify listening on http://localhost:${port} (MCP Streamable HTTP)`,
        );
      });
    } else {
      const transport = new StdioServerTransport();
      await mcpServer.connect(transport);
      console.error("mcp-graphify running on stdio");
    }

    process.on("SIGINT", () => {
      console.error("\nShutting down...");
      process.exit(0);
    });
    process.on("SIGTERM", () => process.exit(0));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
