# mcp-graphify

An **MCP server** for [graphify](https://github.com/safishamsi/graphify) knowledge graphs. Exposes graphify's output as live, queryable MCP tools so any MCP host (Claude Desktop, opencode, VS Code, windsurf, etc.) can navigate your knowledge graph in real time.

Built with the official `@modelcontextprotocol/server` SDK. No TypeScript, no build step — plain Node.js ESM.

---

## Quick Start

```bash
# Install globally
npm install -g mcp-graphify

# Run on an existing graphify project
cd my-project
mcp-graphify --graph-dir ./graphify-out
```

Or run without installing:

```bash
npx mcp-graphify --graph-dir ./graphify-out
```

---

## MCP Host Setup

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mcp-graphify": {
      "command": "node",
      "args": [
        "/path/to/mcp-graphify/src/index.js",
        "--graph-dir",
        "/absolute/path/to/graphify-out"
      ]
    }
  }
}
```

### opencode

Add to your `opencode.json` (project-local or global `~/.config/opencode/opencode.json`):

```json
{
  "mcpServers": {
    "mcp-graphify": {
      "command": "node",
      "args": [
        "/path/to/mcp-graphify/src/index.js",
        "--graph-dir",
        "/absolute/path/to/graphify-out"
      ]
    }
  }
}
```

### VS Code (GitHub Copilot)

Add to your `.vscode/mcp.json` or global VS Code MCP config:

```json
{
  "servers": {
    "mcp-graphify": {
      "command": "node",
      "args": [
        "/path/to/mcp-graphify/src/index.js",
        "--graph-dir",
        "/absolute/path/to/graphify-out"
      ]
    }
  }
}
```

### Auto-install

```bash
# Detect and install for all supported MCP hosts
mcp-graphify install --graph-dir /absolute/path/to/graphify-out

# Or target a specific host
mcp-graphify install --host claude --graph-dir /absolute/path/to/graphify-out
mcp-graphify install --host opencode --graph-dir /absolute/path/to/graphify-out
mcp-graphify install --host vscode --graph-dir /absolute/path/to/graphify-out
mcp-graphify install --host windsurf --graph-dir /absolute/path/to/graphify-out
```

The installer detects each host's config location, reads the existing config, and inserts or updates the `mcp-graphify` entry. It prints a confirmation of what was changed.

To uninstall:

```bash
mcp-graphify uninstall --host claude
mcp-graphify uninstall              # remove from all detected hosts
```

---

## Agent Definition (opencode SKILL.md)

For opencode, you can auto-generate a SKILL.md that teaches the agent how to use the graph tools:

```bash
mcp-graphify install --skill
```

This writes `~/.claude/skills/mcp-graphify/SKILL.md` with instructions telling the agent to:

- Query the graph before answering codebase questions
- Use `get_node` and `get_neighbors` for focused lookups
- Use `query_graph` for broad exploration across communities
- Use `shortest_path` to trace unexpected connections
- Fall back to reading files when the graph lacks detail
- Rebuild the graph after making code changes

The skill file is written once. It activates automatically when opencode detects graphify output in a project.

---

## CLI Reference

```
mcp-graphify <command> [options]

Commands:
  install   Register this server with one or more MCP hosts
  uninstall Remove this server from MCP host configs
  serve     (default) Start the MCP server

Options (serve):
  --transport    Transport to use (stdio | http)          [default: "stdio"]
  --graph-dir    Path to the graphify-out directory       [default: "./graphify-out"]
  --port         HTTP server port                         [default: 3100]
  --labels       Path to community labels JSON            [default: "<graph-dir>/.graphify_labels.json"]
  --help         Show this help

Options (install):
  --host         Target MCP host (claude | opencode | vscode | windsurf | all)
                                                                        [default: "all"]
  --graph-dir    Absolute path to graphify-out directory                [required]
  --skill        Also generate opencode SKILL.md
  --help         Show this help

Environment variables:
  MCP_GRAPHIFY_GRAPH_DIR   Override the graph directory path
  MCP_GRAPHIFY_PORT        Override the HTTP port
```

---

## Tool Reference

All 7 tools are registered on the MCP server and available to any connected host.

### `query_graph`

Traverse the graph starting from nodes matching a natural-language question. Default mode is BFS (broad context); use `--dfs` for deep chain tracing.

**Input:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `question` | `string` | — | Natural-language query |
| `mode` | `"bfs" \| "dfs"` | `"bfs"` | Traversal mode |
| `budget` | `number` | `500` | Max nodes to visit |

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"nodes\":[{\"id\":\"auth_login\",\"label\":\"login\",\"file_type\":\"code\",\"source_file\":\"src/auth/login.ts\"},{\"id\":\"auth_session\",\"label\":\"SessionManager\",\"file_type\":\"code\",\"source_file\":\"src/auth/session.ts\"}],\"edges\":[{\"source\":\"auth_login\",\"target\":\"auth_session\",\"relation\":\"calls\",\"confidence\":\"EXTRACTED\"}]}"
    }
  ]
}
```

---

### `get_node`

Look up a single node by ID or label.

**Input:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `string` | — | Exact node ID |
| `label` | `string` | — | Fuzzy label match (returns best match) |

At least one of `id` or `label` is required. If both are given, `id` takes precedence.

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"node\":{\"id\":\"auth_login\",\"label\":\"login\",\"file_type\":\"code\",\"source_file\":\"src/auth/login.ts\"},\"edges\":[{\"source\":\"auth_login\",\"target\":\"auth_session\",\"relation\":\"calls\",\"confidence\":\"EXTRACTED\"}]}"
    }
  ]
}
```

---

### `get_neighbors`

Get all neighboring nodes of a given node.

**Input:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `nodeId` | `string` | — | Node ID to find neighbors for |
| `maxDepth` | `number` | `1` | How many hops out to traverse |

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"nodes\":[{\"id\":\"auth_session\",\"label\":\"SessionManager\",\"file_type\":\"code\",\"source_file\":\"src/auth/session.ts\"}],\"edges\":[{\"source\":\"auth_login\",\"target\":\"auth_session\",\"relation\":\"calls\",\"confidence\":\"EXTRACTED\"}],\"depth\":1}"
    }
  ]
}
```

---

### `get_community`

Get all nodes belonging to a community (cluster from graphify's community detection).

**Input:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `communityId` | `string \| number` | — | Community ID (0-indexed or named) |

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"community\":\"3\",\"label\":\"Authentication & Session Management\",\"nodeCount\":12,\"nodes\":[{\"id\":\"auth_login\",\"label\":\"login\",\"file_type\":\"code\"},{\"id\":\"auth_session\",\"label\":\"SessionManager\",\"file_type\":\"code\"}]}"
    }
  ]
}
```

---

### `god_nodes`

Get the most connected nodes in the graph (highest degree centrality).

**Input:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `topN` | `number` | `10` | Number of top nodes to return |

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"nodes\":[{\"id\":\"app_index\",\"label\":\"App\",\"degree\":42,\"file_type\":\"code\"},{\"id\":\"db_query\",\"label\":\"QueryBuilder\",\"degree\":38,\"file_type\":\"code\"}],\"totalNodes\":187}"
    }
  ]
}
```

---

### `graph_stats`

Get summary statistics for the loaded graph.

**Input:** None.

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"nodes\":187,\"edges\":1243,\"communities\":14,\"density\":0.036,\"avgDegree\":6.65,\"fileTypes\":{\"code\":142,\"document\":28,\"paper\":12,\"image\":5}}"
    }
  ]
}
```

---

### `shortest_path`

Find the shortest path between two nodes using BFS.

**Input:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `source` | `string` | — | Starting node ID or label |
| `target` | `string` | — | Target node ID or label |

**Example response:**

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"found\":true,\"pathLength\":3,\"nodes\":[{\"id\":\"auth_login\",\"label\":\"login\"},{\"id\":\"api_middleware\",\"label\":\"AuthMiddleware\"},{\"id\":\"db_query\",\"label\":\"QueryBuilder\"}],\"edges\":[{\"source\":\"auth_login\",\"target\":\"api_middleware\",\"relation\":\"calls\"},{\"source\":\"api_middleware\",\"target\":\"db_query\",\"relation\":\"references\"}]}"
    }
  ]
}
```

---

## Data Format

The server expects a `graph.json` file in the graph directory (typically `graphify-out/graph.json`), produced by graphify.

### graph.json

```json
{
  "nodes": [
    {
      "id": "auth_login",
      "label": "login",
      "file_type": "code",
      "source_file": "src/auth/login.ts",
      "source_location": "src/auth/login.ts:42"
    }
  ],
  "edges": [
    {
      "source": "auth_login",
      "target": "auth_session",
      "relation": "calls",
      "confidence": "EXTRACTED",
      "confidence_score": 1.0,
      "source_file": "src/auth/login.ts"
    }
  ],
  "hyperedges": [
    {
      "id": "auth_flow",
      "label": "Authentication Flow",
      "nodes": ["auth_login", "auth_session", "auth_logout"],
      "relation": "form",
      "confidence": "EXTRACTED",
      "confidence_score": 0.95
    }
  ]
}
```

### Community labels (optional)

If a `.graphify_labels.json` file exists in the graph directory, it is loaded to provide human-readable community names:

```json
{
  "0": "Authentication & Session Management",
  "1": "Database & Query Layer",
  "2": "API Routes & Middleware"
}
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     MCP Host                             │
│  (Claude Desktop / opencode / VS Code / windsurf)       │
└──────────────┬──────────────────────────────────────────┘
               │ JSON-RPC 2.0 (stdio or HTTP)
               ▼
┌─────────────────────────────────────────────────────────┐
│                mcp-graphify server                       │
│                                                          │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  CLI     │  │  McpServer   │  │    GraphStore     │  │
│  │  (index) │──▶  (tool reg)  │──▶  (in-memory       │  │
│  │          │  │              │  │   indexes)        │  │
│  └──────────┘  └──────────────┘  └────────┬─────────┘  │
│                                            │            │
│  ┌──────────┐  ┌──────────────┐            │            │
│  │ install  │  │ graph-loader │◀───────────┘            │
│  │          │  │              │                         │
│  └──────────┘  └──────────────┘                         │
│                                                          │
│  Tools: query_graph  get_node  get_neighbors             │
│         get_community  god_nodes  graph_stats            │
│         shortest_path                                    │
└─────────────────────────────────────────────────────────┘
```

On startup:

1. **index.js** parses CLI args and dispatches to `serve` or `install`
2. **graph-loader.js** reads `graph.json` (and `.graphify_labels.json`) from the graph directory
3. **graph-store.js** builds in-memory indexes: node map, adjacency list, community membership
4. **server.js** creates an `McpServer`, registers all 7 tools with JSON Schema inputs
5. **Transport** connects — `StdioServerTransport` or `NodeStreamableHTTPServerTransport`

Each tool call queries the in-memory store and returns structured JSON results.

---

## Project Structure

```
mcp-graphify/
├── package.json
├── README.md
├── src/
│   ├── index.js              # CLI entry — dispatch to install or serve
│   ├── install.js            # Install/uninstall for MCP host configs + SKILL.md
│   ├── server.js             # Create McpServer, register tools
│   ├── graph-loader.js       # Read & parse graphify-out/graph.json
│   ├── graph-store.js        # In-memory graph indexes
│   └── tools/
│       ├── query-graph.js
│       ├── get-node.js
│       ├── get-neighbors.js
│       ├── get-community.js
│       ├── god-nodes.js
│       ├── graph-stats.js
│       └── shortest-path.js
└── graphify-out/
    └── graph.json             # Example/symlink to actual graphify output
```

---

## Development

```bash
# Clone and install
git clone <repo-url>
cd mcp-graphify
npm install

# Run locally
node src/index.js --graph-dir ./graphify-out

# HTTP mode
node src/index.js --transport http --port 3100 --graph-dir ./graphify-out

# Install to a specific host during development
node src/index.js install --host claude --graph-dir $(pwd)/graphify-out
```

### Test with MCP Inspector

```bash
npx @modelcontextprotocol/inspector node src/index.js --graph-dir ./test/fixtures
```

---

## License

MIT
