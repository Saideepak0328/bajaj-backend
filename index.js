const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("BFHL API is running");
});


app.get("/bfhl", (req, res) => {
  res.send("Use POST method for /bfhl");
});


function isValidEdge(s) {
  if (!s || typeof s !== "string") return false;
  s = s.trim();
  const m = s.match(/^([A-Z])->([A-Z])$/);
  if (!m) return false;
  if (m[1] === m[2]) return false;
  return true;
}


app.post("/bfhl", (req, res) => {
  const input = Array.isArray(req.body.data) ? req.body.data : [];


  const cleaned = input.map(x => (typeof x === "string" ? x.trim() : ""));
  const invalid_entries = [];
  const valid = [];

  for (const s of cleaned) {
    if (!isValidEdge(s)) invalid_entries.push(s);
    else valid.push(s);
  }

  const seen = new Set();
  const duplicate_edges = [];
  const unique = [];

  for (const e of valid) {
    if (seen.has(e)) {
      if (!duplicate_edges.includes(e)) duplicate_edges.push(e);
    } else {
      seen.add(e);
      unique.push(e);
    }
  }


  const children = new Map();
  const parentOf = new Map();

  for (const e of unique) {
    const [p, c] = e.split("->");
    if (!children.has(p)) children.set(p, new Set());

    if (!parentOf.has(c)) {
      parentOf.set(c, p);
      children.get(p).add(c);
    }
  }
  const nodes = new Set();
  for (const e of unique) {
    const [p, c] = e.split("->");
    nodes.add(p);
    nodes.add(c);
  }

  
  const roots = [...nodes].filter(n => !parentOf.has(n));

  function buildFrom(root) {
    let hasCycle = false;

    function dfs(node, path) {
      if (path.has(node)) {
        hasCycle = true;
        return {};
      }

      path.add(node);
      const obj = {};
      const kids = children.get(node) || new Set();

      for (const k of kids) {
        obj[k] = dfs(k, new Set(path));
      }

      return obj;
    }

    const tree = { [root]: dfs(root, new Set()) };

    function depth(node) {
      const kids = children.get(node) || new Set();
      if (kids.size === 0) return 1;

      let mx = 0;
      for (const k of kids) {
        mx = Math.max(mx, depth(k));
      }

      return 1 + mx;
    }

    return {
      root,
      tree: hasCycle ? {} : tree,
      depth: hasCycle ? undefined : depth(root),
      has_cycle: hasCycle || undefined
    };
  }


  let hierarchies = [];

  if (roots.length > 0) {
    for (const r of roots) {
      hierarchies.push(buildFrom(r));
    }
  } else if (nodes.size > 0) {
    const r = [...nodes].sort()[0];
    const h = buildFrom(r);
    h.has_cycle = true;
    h.tree = {};
    delete h.depth;
    hierarchies = [h];
  }

  let total_trees = 0;
  let total_cycles = 0;
  let largest_tree_root = "";
  let bestDepth = -1;

  for (const h of hierarchies) {
    if (h.has_cycle) {
      total_cycles++;
    } else {
      total_trees++;
      if (h.depth > bestDepth) {
        bestDepth = h.depth;
        largest_tree_root = h.root;
      } else if (h.depth === bestDepth) {
        largest_tree_root = [largest_tree_root, h.root].sort()[0];
      }
    }
  }

  
  return res.json({
    user_id: "deepak_24042006",
    email_id: "sp9654@srmist.edu.in",
    college_roll_number: "RA2311003011071",
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root
    }
  });
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});