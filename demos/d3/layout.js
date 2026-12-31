var DAY_IN_YEARS = 1 / 365.25;
var YEAR_AFTER_LAST_NODE = 1;

export function layoutTimelines(dataset, size) {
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
  var timestamps = [];

  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      timestamps.push(Number(node.timestamp));
    });
  });

  var minTimestamp = 0;
  var maxTimestamp = Math.max.apply(null, timestamps);
  if (maxTimestamp <= minTimestamp) {
    maxTimestamp = minTimestamp + 1;
  }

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
    return xRange[0] + ((timestamp - minTimestamp) / (maxTimestamp - minTimestamp)) * (xRange[1] - xRange[0]);
  }

  dataset.timelines.forEach(function(timeline, index) {
    var y = margin.top + trackGap * (index + 0.5);
    var xs = timeline.nodes.map(function(node) {
      return xOf(Number(node.timestamp));
    });
    var x0 = Math.min.apply(null, xs);
    var x1 = Math.max.apply(null, xs);
    var groups = {};

    tracks.push({
      timelineId: timeline.id,
      label: timeline.label,
      color: timeline.style.color,
      strokeWidth: timeline.style.strokeWidth,
      dash: timeline.style.dash,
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
        label: node.label,
        content: node.content,
        timestamp: node.timestamp,
        color: timeline.style.color,
        timelineId: timeline.id,
        stackOffset: offset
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
    xDomain: [minTimestamp, maxTimestamp],
    xRange: xRange,
    axisY: height - margin.bottom,
    margin: margin,
    maxTime: maxTimestamp + YEAR_AFTER_LAST_NODE
  };
}

export function maxTimeScale(layout) {
  var span = layout.xDomain[1] - layout.xDomain[0];
  return span / DAY_IN_YEARS;
}

export function clampTimeTransform(transform, layout) {
  var originX = layout.xRange[0];
  var maxX = originX * (1 - transform.k);
  var spanT = layout.xDomain[1] - layout.xDomain[0];
  var spanX = layout.xRange[1] - layout.xRange[0];
  var maxTimeX = layout.xRange[0] + ((layout.maxTime - layout.xDomain[0]) / spanT) * spanX;
  var minX = layout.xRange[1] - transform.k * maxTimeX;
  var x = transform.x;
  if (x > maxX) {
    x = maxX;
  }
  if (x < minX) {
    x = minX;
  }
  if (x > maxX) {
    x = maxX;
  }
  return {
    k: transform.k,
    x: x,
    y: transform.y
  };
}
