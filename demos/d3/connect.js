function nodeExists(dataset, id) {
  for (var i = 0; i < dataset.timelines.length; i++) {
    var nodes = dataset.timelines[i].nodes;
    for (var j = 0; j < nodes.length; j++) {
      if (nodes[j].id === id) {
        return true;
      }
    }
  }
  return false;
}

function nextVertexId(vertices) {
  var used = {};
  var max = 0;
  vertices.forEach(function(vertex) {
    used[vertex.id] = true;
    var numeric = Number(vertex.id);
    if (String(numeric) === vertex.id && numeric > max) {
      max = numeric;
    }
  });
  var next = max + 1;
  while (used[String(next)]) {
    next += 1;
  }
  return String(next);
}

export function addVertex(dataset, source, target) {
  if (source === target) {
    return null;
  }
  if (!nodeExists(dataset, source) || !nodeExists(dataset, target)) {
    return null;
  }
  if (!dataset.vertices) {
    dataset.vertices = [];
  }
  var vertex = {
    id: nextVertexId(dataset.vertices),
    source: source,
    target: target
  };
  dataset.vertices.push(vertex);
  return vertex;
}
