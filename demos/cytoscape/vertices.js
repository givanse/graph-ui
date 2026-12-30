export function cloneGraphData(dataset) {
  return {
    timelines: dataset.timelines,
    vertices: (dataset.vertices || []).map(function(vertex) {
      return Object.assign({}, vertex);
    })
  };
}

export function nextVertexId(vertices) {
  var max = 0;
  vertices.forEach(function(vertex) {
    if (/^[0-9]+$/.test(vertex.id)) {
      var value = Number(vertex.id);
      if (value > max) {
        max = value;
      }
    }
  });
  return String(max + 1);
}

export function addVertex(graphData, source, target) {
  if (!source || !target || source === target) {
    return null;
  }
  var vertex = {
    id: nextVertexId(graphData.vertices),
    source: source,
    target: target
  };
  graphData.vertices.push(vertex);
  return vertex;
}
