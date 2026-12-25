// Simple static checks on the scene graph: unreachable scenes, dead ends, endless jumps.
const blocking = ["say", "once", "movie", "title", "pause", "wait", "waitKill", "interact", "encounter"];

export function graph(pack) {
  const out = [],
    edges = {};
  const choiceTargets = (ids, seen = new Set()) => {
    const found = [];
    for (const id of ids) {
      const node = pack.nodes[id];
      if (!node || seen.has(id)) continue;
      seen.add(id);
      for (const c of node.choices || []) {
        if (c.goto) found.push(c.goto);
        found.push(...choiceTargets([c.next], seen));
      }
      found.push(...choiceTargets([node.next, node.else], seen));
    }
    return found;
  };
  for (const [id, scene] of Object.entries(pack.scenes)) {
    const list = [];
    for (const c of scene.steps) {
      if (c.do === "goto") list.push(c.scene);
      if (c.lose) list.push(c.lose);
      if (c.do === "say") list.push(...choiceTargets([c.node]));
      if (c.do === "once") list.push(...choiceTargets(c.pool));
    }
    if (scene.next) list.push(scene.next);
    edges[id] = list;
    const last = scene.steps.at(-1),
      leaves = scene.next || (last && (last.do === "ending" || (last.do === "goto" && !last.if))) || list.length;
    if (!leaves) out.push({ level: "warning", scene: id, reason: "Akış bu sahnede durur: @son, devam: ya da git yok." });
  }
  const reached = new Set();
  const visit = (id) => {
    if (reached.has(id) || !pack.scenes[id]) return;
    reached.add(id);
    edges[id].forEach(visit);
  };
  visit(pack.story.start);
  for (const id of Object.keys(pack.scenes))
    if (!reached.has(id)) out.push({ level: "warning", scene: id, reason: "Bu sahneye başlangıçtan ulaşılamıyor: " + id });
  // A loop of scenes that only jump, with nothing that waits, would spin forever.
  const instant = (id) => pack.scenes[id].steps.every((c) => !blocking.includes(c.do));
  const jumps = (id) => {
    const scene = pack.scenes[id],
      jump = scene.steps.find((c) => c.do === "goto" && !c.if);
    return jump?.scene ?? scene.next;
  };
  const reported = new Set();
  for (const id of Object.keys(pack.scenes)) {
    const path = [];
    let at = id;
    while (at && pack.scenes[at] && instant(at) && !path.includes(at)) {
      path.push(at);
      at = jumps(at);
    }
    if (path.includes(at) && !reported.has(at)) {
      path.forEach((p) => reported.add(p));
      out.push({ level: "error", scene: at, reason: "Beklemesiz sonsuz sahne döngüsü: " + path.join(" → ") });
    }
  }
  return out;
}
