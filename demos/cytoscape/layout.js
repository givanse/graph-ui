import { TIME_ORIGIN, xAtTime } from './time-viewport.js';

export function layoutTimelines(dataset, size, viewport) {
  var width = size.width;
  var height = size.height;
  var margin = {
    top: 28,
    right: 36,
    bottom: 44,
    left: 104
  };
  var innerWidth = Math.max(1, width - margin.left - margin.right);
  var innerHeight = Math.max(1, height - margin.top - margin.bottom);
  var plotPad = 28;
  var xRange = [margin.left + plotPad, margin.left + innerWidth - plotPad];
  if (xRange[1] <= xRange[0]) {
    xRange = [margin.left, margin.left + innerWidth];
  }
  var trackCount = dataset.timelines.length;
  var trackGap = innerHeight / Math.max(trackCount, 1);
  var tracks = [];
  var points = {};
  var links = [];

  function xOf(timestamp) {
    var value = Number(timestamp);
    if (value < TIME_ORIGIN) {
      value = TIME_ORIGIN;
    }
    return xAtTime(viewport, value, xRange);
  }

  dataset.timelines.forEach(function(timeline, index) {
    var y = margin.top + trackGap * (index + 0.5);
    var xs = timeline.nodes.map(function(node) {
      return xOf(node.timestamp);
    });
    var x0 = Math.min.apply(null, xs);
    var x1 = Math.max.apply(null, xs);
    var groups = {};

    tracks.push({
      timelineId: timeline.id,
      label: timeline.label,
      color: timeline.style.color,
      y: y,
      x0: x0,
      x1: x1
    });

    timeline.nodes.forEach(function(node, nodeIndex) {
      var key = String(xs[nodeIndex]);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(node);
    });

    timeline.nodes.forEach(function(node, nodeIndex) {
      var x = xs[nodeIndex];
      var group = groups[String(x)];
      var stackIndex = group.indexOf(node);
      var offset = 0;
      if (group.length > 1) {
        offset = (stackIndex - (group.length - 1) / 2) * 16;
      }
      points[node.id] = {
        id: node.id,
        x: x,
        y: y + offset,
        timestamp: node.timestamp,
        timelineId: timeline.id
      };
    });
  });

  dataset.vertices.forEach(function(vertex) {
    var source = points[vertex.source];
    var target = points[vertex.target];
    links.push({
      id: vertex.id,
      source: vertex.source,
      target: vertex.target,
      x1: source.x,
      y1: source.y,
      x2: target.x,
      y2: target.y
    });
  });

  return {
    tracks: tracks,
    points: points,
    links: links,
    xRange: xRange,
    axisY: height - margin.bottom,
    margin: margin
  };
}
