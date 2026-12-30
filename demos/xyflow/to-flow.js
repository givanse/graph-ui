var LABEL_GUTTER = 180;
var TIME_WIDTH = 2400;
var ROW_HEIGHT = 120;
var NODE_WIDTH = 120;
var NODE_GAP = 28;
var VERTEX_STROKE = '#333333';

function timestampValue(timestamp) {
  return Number(timestamp);
}

function collectTimestampRange(dataset) {
  var min = Infinity;
  var max = -Infinity;
  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      var value = timestampValue(node.timestamp);
      if (value < min) {
        min = value;
      }
      if (value > max) {
        max = value;
      }
    });
  });
  return {
    min: min,
    max: max
  };
}

function scaleTimestamp(timestamp, range) {
  if (range.max === range.min) {
    return LABEL_GUTTER;
  }
  return LABEL_GUTTER + ((timestampValue(timestamp) - range.min) / (range.max - range.min)) * TIME_WIDTH;
}

export function toFlow(dataset) {
  var range = collectTimestampRange(dataset);
  var nodes = [];
  var edges = [];

  dataset.timelines.forEach(function(timeline, timelineIndex) {
    var y = timelineIndex * ROW_HEIGHT;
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
      var x = scaleTimestamp(node.timestamp, range);
      if (previousX !== null && x < previousX + NODE_WIDTH + NODE_GAP) {
        x = previousX + NODE_WIDTH + NODE_GAP;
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
        }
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
    edges.push({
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
    });
  });

  return {
    nodes: nodes,
    edges: edges
  };
}
