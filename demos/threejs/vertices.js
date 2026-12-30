function nodeIds(dataset) {
  var ids = {};
  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      ids[node.id] = true;
    });
  });
  return ids;
}

export function nextVertexId(vertices) {
  var max = 0;
  vertices.forEach(function(vertex) {
    var value = Number(vertex.id);
    if (Number.isFinite(value) && value > max) {
      max = value;
    }
  });
  return String(max + 1);
}

export function addVertex(dataset, sourceId, targetId) {
  if (sourceId === targetId) {
    return null;
  }
  var ids = nodeIds(dataset);
  if (!ids[sourceId] || !ids[targetId]) {
    return null;
  }
  var vertex = {
    id: nextVertexId(dataset.vertices),
    source: sourceId,
    target: targetId
  };
  dataset.vertices.push(vertex);
  return vertex;
}
