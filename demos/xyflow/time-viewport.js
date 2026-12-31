var TIME_ORIGIN = 0;
var LABEL_GUTTER = 180;
var AXIS_HEIGHT = 44;
var PLOT_PAD = 28;
var NODE_HALF_WIDTH = 60;
var MARGIN_RIGHT = 36;
var MARGIN_TOP = 28;
var MIN_SCALE = 1;
var DAY_IN_YEARS = 1 / 365.25;
var MIN_PLOT_WIDTH = 1;
var MIN_FULL_END = 1;
var YEAR_AFTER_LAST_NODE = 1;

function timestampValue(timestamp) {
  return Number(timestamp);
}

function maxTimestamp(dataset) {
  var max = TIME_ORIGIN;
  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      var value = timestampValue(node.timestamp);
      if (value > max) {
        max = value;
      }
    });
  });
  if (max <= TIME_ORIGIN) {
    return MIN_FULL_END;
  }
  return max;
}

function timelineBounds(timeline) {
  var min = Infinity;
  var max = -Infinity;
  timeline.nodes.forEach(function(node) {
    var value = timestampValue(node.timestamp);
    if (value < min) {
      min = value;
    }
    if (value > max) {
      max = value;
    }
  });
  return {
    min: min,
    max: max
  };
}

function longestTimeline(dataset) {
  var longest = null;
  var longestSpan = -1;
  dataset.timelines.forEach(function(timeline) {
    if (!timeline.nodes.length) {
      return;
    }
    var bounds = timelineBounds(timeline);
    var span = bounds.max - bounds.min;
    if (span > longestSpan) {
      longest = timeline;
      longestSpan = span;
    }
  });
  return longest;
}

function fullEnd(dataset) {
  var dataMax = maxTimestamp(dataset);
  var longest = longestTimeline(dataset);
  if (!longest) {
    return dataMax;
  }
  var cap = timelineBounds(longest).max + YEAR_AFTER_LAST_NODE;
  if (dataMax > cap) {
    return cap;
  }
  return dataMax;
}

function fullViewport(dataset) {
  return {
    start: TIME_ORIGIN,
    end: fullEnd(dataset)
  };
}

function spanOf(viewport) {
  return viewport.end - viewport.start;
}

function clampViewport(viewport, full) {
  var fullSpan = spanOf(full);
  var minSpan = DAY_IN_YEARS;
  var maxSpan = fullSpan / MIN_SCALE;
  if (minSpan > maxSpan) {
    minSpan = maxSpan;
  }
  var span = spanOf(viewport);
  if (!(span > 0) || !Number.isFinite(span)) {
    span = maxSpan;
  }
  if (span < minSpan) {
    span = minSpan;
  }
  if (span > maxSpan) {
    span = maxSpan;
  }
  var start = viewport.start;
  if (!Number.isFinite(start) || start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
  }
  if (start + span > full.end) {
    start = full.end - span;
  }
  if (start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
  }
  return {
    start: start,
    end: start + span
  };
}

function plotMetrics(size) {
  var width = size.width;
  var height = size.height;
  var left = LABEL_GUTTER + PLOT_PAD + NODE_HALF_WIDTH;
  var right = Math.max(left + MIN_PLOT_WIDTH, width - MARGIN_RIGHT - PLOT_PAD - NODE_HALF_WIDTH);
  var plotWidth = Math.max(MIN_PLOT_WIDTH, right - left);
  var graphHeight = Math.max(1, height - AXIS_HEIGHT);
  return {
    left: left,
    width: plotWidth,
    top: MARGIN_TOP,
    graphHeight: graphHeight,
    axisHeight: AXIS_HEIGHT,
    labelGutter: LABEL_GUTTER
  };
}

function timeAtX(viewport, metrics, x) {
  var span = spanOf(viewport);
  if (metrics.width <= 0) {
    return viewport.start;
  }
  return viewport.start + ((x - metrics.left) / metrics.width) * span;
}

function xAtTime(viewport, metrics, time) {
  var span = spanOf(viewport);
  if (span <= 0) {
    return metrics.left;
  }
  return metrics.left + ((time - viewport.start) / span) * metrics.width;
}

function scaleViewport(viewport, full, anchorTime, factor) {
  var current = clampViewport(viewport, full);
  var span = spanOf(current);
  var safeFactor = factor;
  if (!(safeFactor > 0) || !Number.isFinite(safeFactor)) {
    safeFactor = 1;
  }
  var nextSpan = span / safeFactor;
  var frac = 0.5;
  if (span > 0) {
    frac = (anchorTime - current.start) / span;
  }
  if (frac < 0) {
    frac = 0;
  }
  if (frac > 1) {
    frac = 1;
  }
  var start = anchorTime - frac * nextSpan;
  return clampViewport({
    start: start,
    end: start + nextSpan
  }, full);
}

function panViewport(viewport, full, deltaTime) {
  var current = clampViewport(viewport, full);
  return clampViewport({
    start: current.start - deltaTime,
    end: current.end - deltaTime
  }, full);
}

function wheelFactor(event) {
  var delta = event.deltaY;
  if (event.deltaMode === 1) {
    delta = delta * 16;
  } else if (event.deltaMode === 2) {
    delta = delta * 800;
  }
  return Math.pow(2, -delta * 0.002);
}

function niceStep(span, count) {
  var raw = span / Math.max(count, 1);
  if (!(raw > 0) || !Number.isFinite(raw)) {
    return 1;
  }
  var magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  var residual = raw / magnitude;
  if (residual >= 5) {
    return 10 * magnitude;
  }
  if (residual >= 2) {
    return 5 * magnitude;
  }
  if (residual >= 1) {
    return 2 * magnitude;
  }
  return magnitude;
}

function axisTicks(viewport, count) {
  var currentStart = viewport.start < TIME_ORIGIN ? TIME_ORIGIN : viewport.start;
  var currentEnd = viewport.end;
  var span = currentEnd - currentStart;
  var step = niceStep(span, count);
  var first = Math.ceil((currentStart - step * 1e-12) / step) * step;
  if (first <= TIME_ORIGIN) {
    first = TIME_ORIGIN;
  }
  var ticks = [];
  var tick = first;
  var guard = 0;
  while (tick <= currentEnd + step * 1e-9 && guard < 64) {
    if (tick >= currentStart - step * 1e-9 && tick >= TIME_ORIGIN) {
      ticks.push(tick);
    }
    tick = tick + step;
    guard = guard + 1;
  }
  return ticks;
}

function formatTick(value, span) {
  if (!Number.isFinite(value) || value <= TIME_ORIGIN) {
    return '0';
  }
  if (Number.isFinite(span) && span > 0 && span < 1) {
    var decimals = Math.ceil(-Math.log10(span)) + 2;
    if (decimals < 4) {
      decimals = 4;
    }
    if (decimals > 10) {
      decimals = 10;
    }
    return value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }
  if (Math.abs(value) >= 1000) {
    return Math.round(value).toLocaleString('en-US');
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  return String(value);
}

export {
  TIME_ORIGIN,
  LABEL_GUTTER,
  AXIS_HEIGHT,
  MIN_SCALE,
  DAY_IN_YEARS,
  timestampValue,
  maxTimestamp,
  fullViewport,
  spanOf,
  clampViewport,
  plotMetrics,
  timeAtX,
  xAtTime,
  scaleViewport,
  panViewport,
  wheelFactor,
  axisTicks,
  formatTick
};
