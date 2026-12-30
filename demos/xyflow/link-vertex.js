var VERTEX_STROKE = '#333333';

function cloneDataset(dataset) {
  return {
    timelines: dataset.timelines,
    vertices: dataset.vertices.slice()
  };
}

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

function addVertex(dataset, source, target) {
  if (!source || !target || source === target) {
    return {
      dataset: dataset,
      vertex: null
    };
  }

  var vertex = {
    id: nextVertexId(dataset.vertices),
    source: source,
    target: target
  };

  return {
    dataset: {
      timelines: dataset.timelines,
      vertices: dataset.vertices.concat([vertex])
    },
    vertex: vertex
  };
}

function vertexEdge(vertex) {
  return {
    id: 'vertex-' + vertex.id,
    source: vertex.source,
    target: vertex.target,
    style: {
      stroke: VERTEX_STROKE,
      strokeDasharray: '6 4'
    },
    data: {
      kind: 'vertex'
    }
  };
}

function eventNodeIdFromElement(element) {
  var current = element;
  while (current) {
    if (current.getAttribute) {
      var id = current.getAttribute('data-event-node-id');
      if (id) {
        return id;
      }
    }
    current = current.parentElement;
  }
  return null;
}

function eventNodeIdFromPoint(clientX, clientY) {
  var stack = document.elementsFromPoint(clientX, clientY);
  for (var i = 0; i < stack.length; i++) {
    var id = eventNodeIdFromElement(stack[i]);
    if (id) {
      return id;
    }
  }
  return null;
}

export {
  VERTEX_STROKE,
  cloneDataset,
  nextVertexId,
  addVertex,
  vertexEdge,
  eventNodeIdFromElement,
  eventNodeIdFromPoint
};
