var COL_GAP = 80;
var ROW_GAP = 120;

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

export function toCytoscapeElements(dataset) {
  var ranks = timestampRanks(dataset);
  var elements = [];

  dataset.timelines.forEach(function(timeline, timelineIndex) {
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
          x: ranks[node.timestamp] * COL_GAP,
          y: timelineIndex * ROW_GAP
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
