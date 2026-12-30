import { xAtTime } from './time-viewport.js';

var PADDING = 20;
var LABEL_GAP = 24;
var NODE_HEIGHT = 36;
var CHAR_WIDTH = 8;
var TEXT_PAD = 24;
var TOP = 28;
var RIGHT = 36;
var PLOT_PAD = 28;

export function sizeForLabel(text) {
  return {
    width: Math.max(64, String(text).length * CHAR_WIDTH + TEXT_PAD),
    height: NODE_HEIGHT
  };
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
    maxNodeWidth: maxNodeWidth,
    labelOriginX: PADDING,
    plotLeft: PADDING + maxLabelWidth + LABEL_GAP
  };
}

export function layoutTimelines(dataset, size, viewport) {
  var width = size.width;
  var height = size.height;
  var metrics = layoutMetrics(dataset);
  var pad = Math.max(PLOT_PAD, metrics.maxNodeWidth / 2);
  var plotLeft = metrics.plotLeft + pad;
  var plotRight = Math.max(plotLeft + 1, width - RIGHT - pad);
  var plotWidth = plotRight - plotLeft;
  var innerHeight = Math.max(1, height - TOP);
  var trackCount = dataset.timelines.length;
  var trackGap = innerHeight / Math.max(trackCount, 1);
  var labels = [];
  var nodes = [];
  var tracks = [];

  dataset.timelines.forEach(function(timeline, index) {
    var y = TOP + trackGap * (index + 0.5) - NODE_HEIGHT / 2;
    var labelSize = sizeForLabel(timeline.label);
    labels.push({
      id: timeline.id,
      text: timeline.label,
      x: metrics.labelOriginX,
      y: y,
      width: labelSize.width,
      height: labelSize.height
    });
    tracks.push({
      timelineId: timeline.id,
      y: y + NODE_HEIGHT / 2
    });
    var groups = {};
    timeline.nodes.forEach(function(node) {
      var centerX = xAtTime(viewport, Number(node.timestamp), plotLeft, plotWidth);
      var key = String(centerX);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(node);
    });
    timeline.nodes.forEach(function(node) {
      var nodeSize = sizeForLabel(node.label);
      var centerX = xAtTime(viewport, Number(node.timestamp), plotLeft, plotWidth);
      var group = groups[String(centerX)];
      var stackIndex = group.indexOf(node);
      var offset = 0;
      if (group.length > 1) {
        offset = (stackIndex - (group.length - 1) / 2) * 16;
      }
      nodes.push({
        id: node.id,
        timelineId: timeline.id,
        label: node.label,
        timestamp: node.timestamp,
        content: node.content,
        color: timeline.style.color,
        x: centerX - nodeSize.width / 2,
        y: y + offset,
        width: nodeSize.width,
        height: nodeSize.height,
        centerX: centerX
      });
    });
  });

  return {
    labels: labels,
    nodes: nodes,
    tracks: tracks,
    plotLeft: plotLeft,
    plotRight: plotRight,
    plotWidth: plotWidth,
    width: width,
    height: height
  };
}
