import { vertexEdge } from './link-vertex.js';
import {
  TIME_ORIGIN,
  fullViewport,
  plotMetrics,
  timestampValue,
  xAtTime
} from './time-viewport.js';

var NODE_WIDTH = 120;
var NODE_HEIGHT = 36;
var VIEW_MARGIN = 120;
var MAX_CARD_OVERLAP = 8;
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

function cardOnScreen(node, size, metrics) {
  var left = node.position.x;
  var right = left + NODE_WIDTH;
  var top = node.position.y;
  var bottom = top + NODE_HEIGHT;
  return right >= -VIEW_MARGIN
    && left <= size.width + VIEW_MARGIN
    && bottom >= -VIEW_MARGIN
    && top <= metrics.graphHeight + VIEW_MARGIN;
}

function cardsOverlap(left, right) {
  return left.position.x < right.position.x + NODE_WIDTH
    && right.position.x < left.position.x + NODE_WIDTH
    && left.position.y < right.position.y + NODE_HEIGHT
    && right.position.y < left.position.y + NODE_HEIGHT;
}

function visibleTimelineNodes(laidOut, size, metrics) {
  var onScreen = laidOut.filter(function(node) {
    return cardOnScreen(node, size, metrics);
  });
  var ordered = onScreen.slice().sort(function(left, right) {
    if (left.position.x !== right.position.x) {
      return left.position.x - right.position.x;
    }
    return left.position.y - right.position.y;
  });
  var keptIds = {};
  var kept = [];
  ordered.forEach(function(node) {
    var overlappingKept = kept.filter(function(other) {
      return cardsOverlap(node, other);
    }).length;
    if (overlappingKept < MAX_CARD_OVERLAP) {
      kept.push(node);
      keptIds[node.id] = true;
    }
  });
  return laidOut.filter(function(node) {
    return keptIds[node.id];
  });
}

export function toFlow(dataset, view) {
  var resolved = resolveView(dataset, view);
  var viewport = resolved.viewport;
  var metrics = resolved.metrics;
  var nodes = [];
  var edges = [];
  var timelineCount = dataset.timelines.length;
  var visibleIds = {};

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

    var groups = {};
    var laidOut = [];

    timeline.nodes.forEach(function(node) {
      var time = timestampValue(node.timestamp);
      if (time < TIME_ORIGIN) {
        time = TIME_ORIGIN;
      }
      var key = String(xAtTime(viewport, metrics, time));
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(node);
    });

    timeline.nodes.forEach(function(node) {
      var time = timestampValue(node.timestamp);
      if (time < TIME_ORIGIN) {
        time = TIME_ORIGIN;
      }
      var centerX = xAtTime(viewport, metrics, time);
      var x = centerX - NODE_WIDTH / 2;
      var group = groups[String(centerX)];
      var stackIndex = group.indexOf(node);
      var offset = 0;
      if (group.length > 1) {
        offset = (stackIndex - (group.length - 1) / 2) * NODE_HEIGHT;
      }

      laidOut.push({
        id: node.id,
        type: 'timelineNode',
        position: {
          x: x,
          y: y + offset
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
    });

    var visible = visibleTimelineNodes(laidOut, resolved.size, metrics);
    var previousId = null;
    visible.forEach(function(node) {
      nodes.push(node);
      visibleIds[node.id] = true;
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
      previousId = node.id;
    });
  });

  dataset.vertices.forEach(function(vertex) {
    if (visibleIds[vertex.source] && visibleIds[vertex.target]) {
      edges.push(vertexEdge(vertex));
    }
  });

  return {
    nodes: nodes,
    edges: edges
  };
}
