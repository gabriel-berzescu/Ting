// Where Ting can walk: a net of named points joined by straight edges, as in the old point-and-clicks.
// A point is [x, y, scale]: scale is how big Ting is drawn there (smaller = further away).
//
//   const net = new WalkNet({
//     nodes: { door: [300, 820, 1], lantern: [820, 860, 1], gate: [1500, 800, 0.85] },
//     edges: [['door', 'lantern'], ['lantern', 'gate', { id: 'toGate', open: false }]],
//   });
//   net.setOpen('toGate', true)
//
// Ting can stand anywhere along an open edge. A click on the ground goes to the closest point of the net that can be reached.

export class WalkNet {
  constructor({ nodes = {}, edges = [] } = {}) {
    this.nodes = {};
    for (const k in nodes) {
      const n = nodes[k];
      this.nodes[k] = { name: k, x: n[0], y: n[1], s: n[2] ?? 1 };
    }
    this.edges = edges.map((e, i) => {
      const o = e[2] || {};
      if (!this.nodes[e[0]] || !this.nodes[e[1]]) throw new Error(`walk edge ${e[0]} - ${e[1]}: unknown node`);
      return { a: e[0], b: e[1], id: o.id ?? `e${i}`, open: o.open !== false };
    });
  }

  setOpen(id, open = true) {
    for (const e of this.edges) if (e.id === id) e.open = open;
  }

  node(name) {
    const n = this.nodes[name];
    if (!n) throw new Error('unknown walk node: ' + name);
    return n;
  }

  _len(e) {
    const A = this.nodes[e.a];
    const B = this.nodes[e.b];
    return Math.hypot(B.x - A.x, B.y - A.y);
  }

  _at(e, t) {
    const A = this.nodes[e.a];
    const B = this.nodes[e.b];
    return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, s: A.s + (B.s - A.s) * t, edge: e, t };
  }

  /** Names of nodes reachable from a position over open edges. */
  _reach(pos) {
    const seen = new Set();
    const queue = [];
    if (pos.node) queue.push(pos.node);
    else if (pos.edge) queue.push(pos.edge.a, pos.edge.b);
    while (queue.length) {
      const n = queue.pop();
      if (seen.has(n)) continue;
      seen.add(n);
      for (const e of this.edges) {
        if (!e.open) continue;
        if (e.a === n) queue.push(e.b);
        else if (e.b === n) queue.push(e.a);
      }
    }
    return seen;
  }

  /** Position object for a node name. */
  at(name) {
    const n = this.node(name);
    return { x: n.x, y: n.y, s: n.s, node: name };
  }

  /** The closest point of the net to (x, y), among edges reachable from `from` (a position), or among all open edges. */
  closest(x, y, from = null) {
    const reach = from ? this._reach(from) : null;
    let best = null;
    let bd = Infinity;
    for (const e of this.edges) {
      if (!e.open) continue;
      if (reach && !reach.has(e.a)) continue;
      const A = this.nodes[e.a];
      const B = this.nodes[e.b];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const l2 = dx * dx + dy * dy || 1;
      let t = ((x - A.x) * dx + (y - A.y) * dy) / l2;
      t = Math.max(0, Math.min(1, t));
      const p = this._at(e, t);
      // clicks above the path count for less than clicks beside it: people click on the ground under where they point
      const d = Math.hypot(p.x - x, (p.y - y) * 1.0);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) best.dist = bd;
    return best;
  }

  /**
   * The way from one position to another: a list of points [{x, y, s}, ...] not including the start. Null if there is none.
   * A position is { node } or { edge, t } (as returned by at() and closest()).
   */
  route(from, to) {
    // same edge: walk straight
    if (from.edge && to.edge && from.edge === to.edge) return [to];
    const dist = {};
    const prev = {};
    const todo = new Set(Object.keys(this.nodes));
    for (const k of todo) dist[k] = Infinity;
    const start = [];
    if (from.node) start.push([from.node, 0]);
    else if (from.edge) {
      const L = this._len(from.edge);
      start.push([from.edge.a, L * from.t], [from.edge.b, L * (1 - from.t)]);
    } else return null;
    for (const [n, d] of start) dist[n] = d;
    while (todo.size) {
      let u = null;
      for (const k of todo) if (u === null || dist[k] < dist[u]) u = k;
      if (dist[u] === Infinity) break;
      todo.delete(u);
      for (const e of this.edges) {
        if (!e.open) continue;
        const v = e.a === u ? e.b : e.b === u ? e.a : null;
        if (!v || !todo.has(v)) continue;
        const nd = dist[u] + this._len(e);
        if (nd < dist[v]) {
          dist[v] = nd;
          prev[v] = u;
        }
      }
    }
    let endNode;
    if (to.node) endNode = to.node;
    else if (to.edge) {
      const L = this._len(to.edge);
      const da = dist[to.edge.a] + L * to.t;
      const db = dist[to.edge.b] + L * (1 - to.t);
      endNode = da <= db ? to.edge.a : to.edge.b;
    } else return null;
    if (dist[endNode] === Infinity) return null;
    const names = [];
    for (let n = endNode; n !== undefined; n = prev[n]) names.unshift(n);
    const pts = names.map((n) => this.at(n));
    // do not walk to the first node if we are already heading past it on our own edge
    if (to.edge) pts.push(to);
    return pts;
  }
}
