var PADDING = 20;
var ROW_GAP = 88;
var LABEL_GAP = 24;
var COL_EXTRA = 48;
var NODE_HEIGHT = 36;
var CHAR_WIDTH = 8;
var TEXT_PAD = 24;
var VERTEX_COLOR = '#6b7280';

function compareDecimalStrings(left, right) {
  var leftParts = String(left).split('.');
  var rightParts = String(right).split('.');
  var leftInt = leftParts[0];
  var rightInt = rightParts[0];
  if (leftInt.length !== rightInt.length) {
    return leftInt.length - rightInt.length;
  }
  if (leftInt !== rightInt) {
    return leftInt < rightInt ? -1 : 1;
  }
  var leftFrac = leftParts[1] || '';
  var rightFrac = rightParts[1] || '';
  var width = Math.max(leftFrac.length, rightFrac.length);
  leftFrac = leftFrac.padEnd(width, '0');
  rightFrac = rightFrac.padEnd(width, '0');
  if (leftFrac === rightFrac) {
    return 0;
  }
  return leftFrac < rightFrac ? -1 : 1;
}

function timestampRanks(dataset) {
  var timestamps = [];
  var seen = {};
  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      if (!seen[node.timestamp]) {
        seen[node.timestamp] = true;
        timestamps.push(node.timestamp);
      }
    });
  });
  timestamps.sort(compareDecimalStrings);
  var ranks = {};
  timestamps.forEach(function(timestamp, index) {
    ranks[timestamp] = index;
  });
  return ranks;
}

function sizeForLabel(text) {
  return {
    width: Math.max(64, String(text).length * CHAR_WIDTH + TEXT_PAD),
    height: NODE_HEIGHT
  };
}

function contrastingText(hex) {
  var value = String(hex).replace('#', '');
  var r = parseInt(value.slice(0, 2), 16);
  var g = parseInt(value.slice(2, 4), 16);
  var b = parseInt(value.slice(4, 6), 16);
  var luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (luminance > 0.6) {
    return '#1f2933';
  }
  return '#ffffff';
}

function layoutMetrics(dataset) {
  var maxLabelWidth = 0;
  var maxNodeWidth = 0;
  dataset.timelines.forEach(function(timeline) {
    var labelSize = sizeForLabel(timeline.label);
    if (labelSize.width > maxLabelWidth) {
      maxLabelWidth = labelSize.width;
    }
    timeline.nodes.forEach(function(node) {
      var nodeSize = sizeForLabel(node.label);
      if (nodeSize.width > maxNodeWidth) {
        maxNodeWidth = nodeSize.width;
      }
    });
  });
  return {
    maxLabelWidth: maxLabelWidth,
    colGap: maxNodeWidth + COL_EXTRA,
    nodeOriginX: PADDING + maxLabelWidth + LABEL_GAP
  };
}

export function toJointCells(dataset) {
  var ranks = timestampRanks(dataset);
  var metrics = layoutMetrics(dataset);
  var cells = [];

  dataset.timelines.forEach(function(timeline, timelineIndex) {
    var color = timeline.style.color;
    var y = PADDING + timelineIndex * ROW_GAP;
    var labelSize = sizeForLabel(timeline.label);

    cells.push({
      type: 'standard.Rectangle',
      id: 'label:' + timeline.id,
      position: {
        x: PADDING,
        y: y
      },
      size: labelSize,
      attrs: {
        root: {
          magnet: false
        },
        body: {
          fill: 'transparent',
          stroke: 'none',
          strokeWidth: 0,
          magnet: false
        },
        label: {
          text: timeline.label,
          fill: '#1f2933',
          textAnchor: 'start',
          x: 0
        }
      },
      timelineId: timeline.id
    });

    timeline.nodes.forEach(function(node, nodeIndex) {
      var nodeSize = sizeForLabel(node.label);
      cells.push({
        type: 'standard.Rectangle',
        id: 'node:' + node.id,
        position: {
          x: metrics.nodeOriginX + ranks[node.timestamp] * metrics.colGap,
          y: y
        },
        size: nodeSize,
        markup: [
          {
            tagName: 'rect',
            selector: 'body'
          },
          {
            tagName: 'text',
            selector: 'label'
          },
          {
            tagName: 'circle',
            selector: 'spawn',
            className: 'spawn-handle'
          }
        ],
        attrs: {
          body: {
            fill: color,
            stroke: color,
            magnet: 'passive'
          },
          label: {
            text: node.label,
            fill: contrastingText(color)
          },
          spawn: {
            magnet: true,
            r: 6,
            cx: 'calc(w)',
            cy: 0,
            fill: '#ffffff',
            stroke: '#1f2933',
            strokeWidth: 1.5,
            cursor: 'crosshair',
            ariaLabel: 'Spawn vertex from ' + node.label
          }
        },
        timestamp: node.timestamp,
        content: node.content,
        timelineId: timeline.id,
        nodeId: node.id
      });

      if (nodeIndex > 0) {
        var previous = timeline.nodes[nodeIndex - 1];
        cells.push({
          type: 'standard.Link',
          id: 'seq:' + timeline.id + ':' + previous.id + ':' + node.id,
          source: {
            id: 'node:' + previous.id
          },
          target: {
            id: 'node:' + node.id
          },
          attrs: {
            line: {
              stroke: color,
              targetMarker: {
                fill: color,
                stroke: color
              }
            }
          },
          timelineId: timeline.id
        });
      }
    });
  });

  dataset.vertices.forEach(function(vertex) {
    cells.push({
      type: 'standard.Link',
      id: 'vertex:' + vertex.id,
      source: {
        id: 'node:' + vertex.source
      },
      target: {
        id: 'node:' + vertex.target
      },
      attrs: {
        line: {
          stroke: VERTEX_COLOR,
          strokeDasharray: '6 4',
          targetMarker: {
            fill: VERTEX_COLOR,
            stroke: VERTEX_COLOR
          }
        }
      },
      vertexId: vertex.id
    });
  });

  return {
    cells: cells
  };
}
