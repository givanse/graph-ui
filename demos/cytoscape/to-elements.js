import { layoutTimelines } from './layout.js';
import { viewportMaxTime, fullViewport } from './time-viewport.js';

var DEFAULT_SIZE = {
  width: 1280,
  height: 800
};

export function toVertexElement(vertex) {
  return {
    data: {
      id: 'vertex:' + vertex.id,
      source: 'node:' + vertex.source,
      target: 'node:' + vertex.target,
      vertexId: vertex.id
    },
    classes: 'vertex'
  };
}

export function toCytoscapeElements(dataset, layout) {
  var resolved = layout;
  if (!resolved) {
    resolved = layoutTimelines(dataset, DEFAULT_SIZE, fullViewport(viewportMaxTime(dataset)));
  }
  var elements = [];

  dataset.timelines.forEach(function(timeline) {
    var parentId = 'timeline:' + timeline.id;
    var color = timeline.style.color;
    elements.push({
      data: {
        id: parentId,
        label: timeline.label,
        color: color,
        timelineId: timeline.id
      }
    });

    timeline.nodes.forEach(function(node, nodeIndex) {
      var point = resolved.points[node.id];
      elements.push({
        data: {
          id: 'node:' + node.id,
          parent: parentId,
          label: node.label,
          color: color,
          timestamp: node.timestamp,
          content: node.content,
          nodeId: node.id,
          timelineId: timeline.id
        },
        position: {
          x: point.x,
          y: point.y
        }
      });

      if (nodeIndex > 0) {
        var previous = timeline.nodes[nodeIndex - 1];
        elements.push({
          data: {
            id: 'seq:' + timeline.id + ':' + previous.id + ':' + node.id,
            source: 'node:' + previous.id,
            target: 'node:' + node.id,
            color: color
          },
          classes: 'sequence'
        });
      }
    });
  });

  dataset.vertices.forEach(function(vertex) {
    elements.push(toVertexElement(vertex));
  });

  return elements;
}
