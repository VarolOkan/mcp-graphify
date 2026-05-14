export class GraphStore {
  constructor(data) {
    this.nodes = new Map();
    this.adjacency = new Map();
    this.communities = new Map();
    this.labels = {};
    this.hyperedges = data.hyperedges || [];

    for (const n of data.nodes || []) {
      this.nodes.set(n.id, n);
    }

    for (const e of data.edges || []) {
      if (!this.adjacency.has(e.source)) this.adjacency.set(e.source, []);
      if (!this.adjacency.has(e.target)) this.adjacency.set(e.target, []);
      this.adjacency.get(e.source).push(e);
      this.adjacency.get(e.target).push(e);
    }
  }

  applyCommunityLabels(labels) {
    this.labels = labels || {};
  }

  getNode(id) {
    return this.nodes.get(id) || null;
  }

  findNodeByLabel(label) {
    const lower = label.toLowerCase();
    let best = null;
    let bestScore = 0;
    for (const n of this.nodes.values()) {
      const l = (n.label || "").toLowerCase();
      if (l === lower) return n;
      if (l.includes(lower) && lower.length > bestScore) {
        best = n;
        bestScore = lower.length;
      }
    }
    return best;
  }

  getNeighbors(nodeId, maxDepth = 1) {
    const seen = new Set([nodeId]);
    const nodes = [];
    const edges = [];
    const queue = [{ id: nodeId, depth: 0 }];
    while (queue.length) {
      const { id, depth } = queue.shift();
      const nodeEdges = this.adjacency.get(id) || [];
      for (const e of nodeEdges) {
        if (edges.includes(e)) continue;
        edges.push(e);
        const other = e.source === id ? e.target : e.source;
        if (!seen.has(other)) {
          const n = this.nodes.get(other);
          if (n) nodes.push(n);
          seen.add(other);
          if (depth + 1 < maxDepth) {
            queue.push({ id: other, depth: depth + 1 });
          }
        }
      }
    }
    return { nodes, edges };
  }

  _nodeCommunity(n) {
    const v = n.community !== undefined ? n.community : n.community_id;
    return v !== undefined ? String(v) : null;
  }

  getCommunity(communityId) {
    const cid = String(communityId);
    const label = this.labels[cid] || "Community " + cid;
    const nodes = [];
    for (const n of this.nodes.values()) {
      if (this._nodeCommunity(n) === cid) {
        nodes.push(n);
      }
    }
    return { community: cid, label, nodeCount: nodes.length, nodes };
  }

  godNodes(topN = 10) {
    const sorted = [...this.nodes.values()]
      .map(n => ({
        ...n,
        degree: (this.adjacency.get(n.id) || []).length,
      }))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, topN);
    return { nodes: sorted, totalNodes: this.nodes.size };
  }

  stats() {
    const fileTypes = {};
    for (const n of this.nodes.values()) {
      const ft = n.file_type || "unknown";
      fileTypes[ft] = (fileTypes[ft] || 0) + 1;
    }
    const totalEdges = [...this.adjacency.values()].reduce(
      (sum, arr) => sum + arr.length,
      0,
    );
    const nodeCount = this.nodes.size;
    const edgeCount = totalEdges / 2;
    const density =
      nodeCount > 1
        ? ((2 * edgeCount) / (nodeCount * (nodeCount - 1))).toFixed(4)
        : 0;
    const avgDegree =
      nodeCount > 0 ? ((2 * edgeCount) / nodeCount).toFixed(2) : 0;
    return {
      nodes: nodeCount,
      edges: edgeCount,
      communities: Object.keys(this.labels).length,
      density: parseFloat(density),
      avgDegree: parseFloat(avgDegree),
      fileTypes,
    };
  }

  shortestPath(sourceId, targetId) {
    if (sourceId === targetId) {
      const n = this.nodes.get(sourceId);
      return { found: true, pathLength: 0, nodes: n ? [n] : [], edges: [] };
    }

    const visited = new Set([sourceId]);
    const queue = [[sourceId]];
    while (queue.length) {
      const path = queue.shift();
      const last = path[path.length - 1];
      const neighbors = this.adjacency.get(last) || [];
      for (const e of neighbors) {
        const other = e.source === last ? e.target : e.source;
        if (!visited.has(other)) {
          const newPath = [...path, other];
          if (other === targetId) {
            const nodes = newPath
              .map(id => this.nodes.get(id))
              .filter(Boolean);
            const edges = [];
            for (let i = 0; i < newPath.length - 1; i++) {
              const a = newPath[i];
              const b = newPath[i + 1];
              const edge = (this.adjacency.get(a) || []).find(
                e =>
                  (e.source === a && e.target === b) ||
                  (e.source === b && e.target === a),
              );
              if (edge) edges.push(edge);
            }
            return {
              found: true,
              pathLength: newPath.length - 1,
              nodes,
              edges,
            };
          }
          visited.add(other);
          queue.push(newPath);
        }
      }
    }
    return { found: false, pathLength: 0, nodes: [], edges: [] };
  }

  allNodeLabels() {
    const labels = {};
    for (const n of this.nodes.values()) {
      labels[n.id] = n.label || n.id;
    }
    return labels;
  }
}
