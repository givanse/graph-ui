import { vertexEdge } from './link-vertex.js';
import {
  TIME_ORIGIN,
  fullViewport,
  plotMetrics,
  timestampValue,
  xAtTime
} from './time-viewport.js';

var NODE_WIDTH = 120;
var DEFAULT_SIZE = {
  width: 1280,
  height: 800
};

function resolveView(dataset, view) {
  var size = DEFAULT_SIZE;
  var viewport = fullViewport(dataset);
  if (view && view.size) {
    size = view.size;
  }
  if (view && view.viewport) {
    viewport = view.viewport;
  }
  return {
    size: size,
    viewport: viewport,
    metrics: plotMetrics(size)
  };
}

function rowY(timelineIndex, timelineCount, metrics) {
  var innerHeight = Math.max(1, metrics.graphHeight - metrics.top * 2);
  var gap = innerHeight / Math.max(timelineCount, 1);
  return metrics.top + gap * (timelineIndex + 0.5);
}

export function toFlow(dataset, view) {
  var resolved = resolveView(dataset, view);
  var viewport = resolved.viewport;
  var metrics = resolved.metrics;
  var nodes = [];
  var edges = [];
  var timelineCount = dataset.timelines.length;

  dataset.timelines.forEach(function(timeline, timelineIndex) {
    var y = rowY(timelineIndex, timelineCount, metrics);
    var color = timeline.style.color;

    nodes.push({
      id: 'timeline-label-' + timeline.id,
      type: 'timelineLabel',
      position: {
        x: 0,
        y: y
      },
      data: {
        label: timeline.label,
        color: color
      },
      draggable: false
    });

    var previousX = null;
    var previousId = null;

    timeline.nodes.forEach(function(node) {
      var time = timestampValue(node.timestamp);
      if (time < TIME_ORIGIN) {
        time = TIME_ORIGIN;
      }
      var x = xAtTime(viewport, metrics, time) - NODE_WIDTH / 2;
      if (previousX !== null && x <= previousX) {
        x = previousX + 40;
      }

      nodes.push({
        id: node.id,
        type: 'timelineNode',
        position: {
          x: x,
          y: y
        },
        data: {
          label: node.label,
          content: node.content,
          color: color,
          timestamp: node.timestamp,
          timelineId: timeline.id
        },
        draggable: false
      });

      if (previousId !== null) {
        edges.push({
          id: 'seq-' + timeline.id + '-' + previousId + '-' + node.id,
          source: previousId,
          target: node.id,
          style: {
            stroke: color
          },
          data: {
            kind: 'sequence'
          }
        });
      }

      previousX = x;
      previousId = node.id;
    });
  });

  dataset.vertices.forEach(function(vertex) {
    edges.push(vertexEdge(vertex));
  });

  return {
    nodes: nodes,
    edges: edges
  };
}
