import { layoutTimelines, sizeForLabel } from './layout.js';
import { fitViewport } from './time-viewport.js';

var VERTEX_COLOR = '#6b7280';
var DEFAULT_SIZE = {
  width: 1280,
  height: 756
};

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

function defaultLayout(dataset) {
  return layoutTimelines(dataset, DEFAULT_SIZE, fitViewport(dataset));
}

export function toJointCells(dataset, layout) {
  var resolved = layout;
  if (!resolved) {
    resolved = defaultLayout(dataset);
  }
  var cells = [];
  var nodesById = {};
  resolved.nodes.forEach(function(node) {
    nodesById[node.id] = node;
  });

  dataset.timelines.forEach(function(timeline) {
    var color = timeline.style.color;
    timeline.nodes.forEach(function(node, nodeIndex) {
      var placed = nodesById[node.id];
      var nodeSize = sizeForLabel(node.label);
      cells.push({
        type: 'standard.Rectangle',
        id: 'node:' + node.id,
        position: {
          x: placed.x,
          y: placed.y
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

  resolved.labels.forEach(function(label) {
    cells.push({
      type: 'standard.Rectangle',
      id: 'label:' + label.id,
      position: {
        x: label.x,
        y: label.y
      },
      size: {
        width: label.width,
        height: label.height
      },
      attrs: {
        root: {
          magnet: false
        },
        body: {
          fill: '#f4f5f7',
          stroke: 'none',
          strokeWidth: 0,
          magnet: false
        },
        label: {
          text: label.text,
          fill: '#1f2933',
          textAnchor: 'start',
          x: 0
        }
      },
      timelineId: label.id,
      z: 10
    });
  });

  return {
    cells: cells
  };
}
