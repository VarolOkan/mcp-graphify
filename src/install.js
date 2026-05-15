import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CONFIG_PATHS = {
  claude: join(homedir(), ".config", "Claude", "claude_desktop_config.json"),
  windsurf: join(homedir(), ".config", "windsurf", "mcp_config.json"),
  vscode: null,
  opencode: null,
};

function findVSCodeConfig() {
  const candidates = [
    join(homedir(), ".vscode", "mcp.json"),
    join(homedir(), "AppData", "Roaming", "Code", "User", "globalStorage", "github.copilot-chat", "mcp.json"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return candidates[0];
}

function findOpencodeConfig() {
  const candidates = [
    join(process.cwd(), "opencode.json"),
    join(homedir(), ".config", "opencode", "opencode.json"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return null;
}

function getConfigPath(host) {
  if (host === "vscode") {
    if (!CONFIG_PATHS.vscode) CONFIG_PATHS.vscode = findVSCodeConfig();
    return CONFIG_PATHS.vscode;
  }
  if (host === "opencode") {
    return findOpencodeConfig();
  }
  return CONFIG_PATHS[host] || null;
}

function getMcpKey(host) {
  if (host === "vscode" || host === "windsurf") return "servers";
  if (host === "opencode") return "mcp";
  return "mcpServers";
}

export function install(host, graphDir, { skill } = {}) {
  const serverPath = new URL("index.js", import.meta.url).pathname;

  const hosts =
    host === "all"
      ? ["claude", "opencode", "vscode", "windsurf"]
      : [host];

  for (const h of hosts) {
    const configPath = getConfigPath(h);
    if (!configPath) {
      console.log(`[${h}] No config path found — skipping`);
      continue;
    }

    let config = {};
    try {
      if (existsSync(configPath)) {
        config = JSON.parse(readFileSync(configPath, "utf-8"));
      }
    } catch {
      console.warn(`[${h}] Failed to parse ${configPath} — starting fresh`);
      config = {};
    }

    const entry =
      h === "opencode"
        ? { type: "local", command: ["node", serverPath, "--graph-dir", graphDir] }
        : { command: "node", args: [serverPath, "--graph-dir", graphDir] };

    const key = getMcpKey(h);
    if (!config[key]) config[key] = {};
    config[key]["graphify"] = entry;

    const dir = configPath.split("/").slice(0, -1).join("/");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

    writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
    console.log(`[${h}] Installed to ${configPath}`);
  }

  if (skill) {
    installSkill(graphDir);
  }
}

export function uninstall(host) {
  const hosts =
    host === "all"
      ? ["claude", "opencode", "vscode", "windsurf"]
      : [host];

  for (const h of hosts) {
    const configPath = getConfigPath(h);
    if (!configPath || !existsSync(configPath)) {
      console.log(`[${h}] No config found — skipping`);
      continue;
    }

    try {
      const config = JSON.parse(readFileSync(configPath, "utf-8"));
      const key = getMcpKey(h);
      if (config[key]?.["graphify"]) {
        delete config[key]["graphify"];
        writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
        console.log(`[${h}] Removed from ${configPath}`);
      } else {
        console.log(`[${h}] mcp-graphify not found in config — skipping`);
      }
    } catch (err) {
      console.error(`[${h}] Failed to update config: ${err.message}`);
    }
  }
}

function installSkill(graphDir) {
  const skillDir = join(homedir(), ".claude", "skills", "mcp-graphify");
  const skillPath = join(skillDir, "SKILL.md");

  const skillContent = `# mcp-graphify

This project has a knowledge graph built by graphify at \`${graphDir}/graph.json\`.
An MCP server exposes live graph query tools to answer questions about the codebase.

## MCP tools available

| Tool | Purpose |
|------|---------|
| \`query_graph\` | Traverse the graph — BFS for broad context, DFS for deep traces |
| \`get_node\` | Look up a single node by ID or label |
| \`get_neighbors\` | Get connected nodes (1+ hops) |
| \`get_community\` | Get all nodes in a cluster |
| \`god_nodes\` | Most connected (hub) nodes |
| \`graph_stats\` | Summary statistics |
| \`shortest_path\` | Path between two nodes |

## When to use

- Before answering codebase questions, check the graph with \`query_graph\`
- Use \`get_node\` + \`get_neighbors\` for focused lookups on specific concepts
- Use \`shortest_path\` to trace unexpected cross-module connections
- Use \`get_community\` to understand a whole feature area
- Fall back to reading source files when the graph lacks detail

## After making code changes

Run \`/graphify --update\` to re-extract and keep the graph in sync.
`;

  if (!existsSync(skillDir)) mkdirSync(skillDir, { recursive: true });
  writeFileSync(skillPath, skillContent);
  console.log(`[skill] Generated SKILL.md at ${skillPath}`);
}
