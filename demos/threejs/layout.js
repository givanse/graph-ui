var WIDTH = 20;
var TRACK_GAP = 2.5;
export var LINK_Z = 0.4;

function timestampRange(dataset) {
  var min = Infinity;
  var max = -Infinity;

  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      var value = Number(node.timestamp);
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

function xFromTimestamp(timestamp, min, max) {
  if (max === min) {
    return 0;
  }
  return ((Number(timestamp) - min) / (max - min)) * WIDTH;
}

export function layoutTimelines(dataset) {
  var range = timestampRange(dataset);
  var tracks = [];
  var nodes = [];
  var nodesById = {};

  dataset.timelines.forEach(function(timeline, timelineIndex) {
    var y = -timelineIndex * TRACK_GAP;
    var color = timeline.style.color;
    var firstX = 0;
    var lastX = 0;

    timeline.nodes.forEach(function(node, nodeIndex) {
      var laidOut = {
        id: node.id,
        timelineId: timeline.id,
        label: node.label,
        content: node.content,
        timestamp: node.timestamp,
        color: color,
        x: xFromTimestamp(node.timestamp, range.min, range.max),
        y: y,
        z: 0
      };

      if (nodeIndex === 0) {
        firstX = laidOut.x;
      }
      lastX = laidOut.x;
      nodes.push(laidOut);
      nodesById[node.id] = laidOut;
    });

    tracks.push({
      timelineId: timeline.id,
      label: timeline.label,
      color: color,
      y: y,
      x0: firstX,
      x1: lastX
    });
  });

  var links = dataset.vertices.map(function(vertex) {
    var source = nodesById[vertex.source];
    var target = nodesById[vertex.target];
    return {
      id: vertex.id,
      sourceId: vertex.source,
      targetId: vertex.target,
      x1: source.x,
      y1: source.y,
      z1: LINK_Z,
      x2: target.x,
      y2: target.y,
      z2: LINK_Z
    };
  });

  return {
    tracks: tracks,
    nodes: nodes,
    links: links
  };
}
