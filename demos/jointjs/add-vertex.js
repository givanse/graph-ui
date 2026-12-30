function nextVertexId(vertices) {
  var max = 0;
  vertices.forEach(function(vertex) {
    var value = Number(vertex.id);
    if (Number.isFinite(value) && value > max) {
      max = value;
    }
  });
  return String(max + 1);
}

export function addVertex(dataset, source, target) {
  if (typeof source !== 'string' || typeof target !== 'string') {
    return null;
  }
  if (source === '' || target === '' || source === target) {
    return null;
  }
  if (!Array.isArray(dataset.vertices)) {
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
