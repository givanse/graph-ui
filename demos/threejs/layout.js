import { fullTimeWindow } from './time.js';

export var WIDTH = 20;
var TRACK_GAP = 2.5;
export var LINK_Z = 0.4;

function xFromTimestamp(timestamp, window) {
  var span = window.end - window.start;
  if (span === 0) {
    return 0;
  }
  return ((Number(timestamp) - window.start) / span) * WIDTH;
}

export function layoutTimelines(dataset, timeWindow) {
  var window = timeWindow || fullTimeWindow(dataset);
  var tracks = [];
  var nodes = [];
  var nodesById = {};

  dataset.timelines.forEach(function(timeline, timelineIndex) {
    var y = -timelineIndex * TRACK_GAP;
    var color = timeline.style.color;

    timeline.nodes.forEach(function(node) {
      var laidOut = {
        id: node.id,
        timelineId: timeline.id,
        label: node.label,
        content: node.content,
        timestamp: node.timestamp,
        color: color,
        x: xFromTimestamp(node.timestamp, window),
        y: y,
        z: 0
      };

      nodes.push(laidOut);
      nodesById[node.id] = laidOut;
    });

    var xs = timeline.nodes.map(function(node) {
      return nodesById[node.id].x;
    });
    var firstX = Math.min.apply(null, xs);
    var lastX = Math.max.apply(null, xs);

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
    links: links,
    timeWindow: window,
    width: WIDTH
  };
}
