export var MIN_TIME = 0;
export var DAY_IN_YEARS = 1 / 365.2425;
var YEAR = 1;

function timelineBounds(timeline) {
  var min = Infinity;
  var max = -Infinity;
  timeline.nodes.forEach(function(node) {
    var value = Number(node.timestamp);
    if (value < min) {
      min = value;
    }
    if (value > max) {
      max = value;
    }
  });
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return null;
  }
  return {
    min: min,
    max: max,
    span: max - min
  };
}

function longestTimelineLastTime(dataset) {
  var longestSpan = -Infinity;
  var lastTime = null;
  dataset.timelines.forEach(function(timeline) {
    var bounds = timelineBounds(timeline);
    if (!bounds) {
      return;
    }
    if (bounds.span > longestSpan) {
      longestSpan = bounds.span;
      lastTime = bounds.max;
    }
  });
  return lastTime;
}

export function timestampExtent(dataset) {
  var min = Infinity;
  var max = -Infinity;
  dataset.timelines.forEach(function(timeline) {
    var bounds = timelineBounds(timeline);
    if (!bounds) {
      return;
    }
    if (bounds.min < min) {
      min = bounds.min;
    }
    if (bounds.max > max) {
      max = bounds.max;
    }
  });
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return {
      min: MIN_TIME,
      max: MIN_TIME + 1
    };
  }
  if (min === max) {
    max = min + 1;
  }
  return {
    min: min,
    max: max
  };
}

export function fitViewport(dataset) {
  var lastTime = longestTimelineLastTime(dataset);
  var t1 = MIN_TIME + 1;
  if (lastTime !== null) {
    t1 = lastTime + YEAR;
  }
  if (t1 <= MIN_TIME) {
    t1 = MIN_TIME + 1;
  }
  return {
    t0: MIN_TIME,
    t1: t1
  };
}

export function viewportSpan(viewport) {
  return viewport.t1 - viewport.t0;
}

export function clampViewport(viewport, fitted) {
  var fittedSpan = viewportSpan(fitted);
  var minSpan = DAY_IN_YEARS;
  if (fittedSpan < minSpan) {
    minSpan = fittedSpan;
  }
  var maxSpan = fittedSpan;
  var span = viewportSpan(viewport);
  if (!(span > 0)) {
    span = maxSpan;
  }
  if (span < minSpan) {
    span = minSpan;
  }
  if (span > maxSpan) {
    span = maxSpan;
  }
  var t0 = viewport.t0;
  if (t0 < MIN_TIME) {
    t0 = MIN_TIME;
  }
  if (t0 + span > fitted.t1) {
    t0 = fitted.t1 - span;
  }
  if (t0 < MIN_TIME) {
    t0 = MIN_TIME;
  }
  return {
    t0: t0,
    t1: t0 + span
  };
}

export function zoomViewport(viewport, fitted, factor, anchorTime) {
  var span = viewportSpan(viewport);
  var nextSpan = span / factor;
  var ratio = 0.5;
  if (span > 0) {
    ratio = (anchorTime - viewport.t0) / span;
  }
  if (ratio < 0) {
    ratio = 0;
  }
  if (ratio > 1) {
    ratio = 1;
  }
  var t0 = anchorTime - ratio * nextSpan;
  return clampViewport({
    t0: t0,
    t1: t0 + nextSpan
  }, fitted);
}

export function panViewport(viewport, fitted, deltaTime) {
  return clampViewport({
    t0: viewport.t0 + deltaTime,
    t1: viewport.t1 + deltaTime
  }, fitted);
}

export function timeAtX(viewport, x, plotLeft, plotWidth) {
  var width = plotWidth;
  if (!(width > 0)) {
    width = 1;
  }
  return viewport.t0 + ((x - plotLeft) / width) * viewportSpan(viewport);
}

export function xAtTime(viewport, time, plotLeft, plotWidth) {
  var span = viewportSpan(viewport);
  if (!(span > 0)) {
    return plotLeft;
  }
  return plotLeft + ((time - viewport.t0) / span) * plotWidth;
}

export function wheelScaleFactor(event) {
  var deltaMode = event.deltaMode;
  var unit = 0.002;
  if (deltaMode === 1) {
    unit = 0.05;
  } else if (deltaMode) {
    unit = 1;
  }
  return Math.pow(2, -event.deltaY * unit);
}

function niceStep(span, targetCount) {
  var raw = span / Math.max(targetCount, 1);
  if (!(raw > 0)) {
    return 1;
  }
  var magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  var residual = raw / magnitude;
  var nice = 10;
  if (residual <= 1) {
    nice = 1;
  } else if (residual <= 2) {
    nice = 2;
  } else if (residual <= 5) {
    nice = 5;
  }
  return nice * magnitude;
}

export function axisTicks(viewport, targetCount) {
  var t0 = Math.max(MIN_TIME, viewport.t0);
  var t1 = viewport.t1;
  var span = t1 - t0;
  var step = niceStep(span, targetCount);
  var start = Math.ceil(t0 / step) * step;
  if (start < MIN_TIME) {
    start = MIN_TIME;
  }
  var ticks = [];
  var value = start;
  var guard = 0;
  while (value <= t1 + step * 1e-9 && guard < 64) {
    if (value >= MIN_TIME && value >= t0 - step * 1e-9) {
      ticks.push(value);
    }
    value += step;
    guard += 1;
  }
  if (ticks.length === 0) {
    ticks.push(t0);
  }
  return ticks;
}

function tickDecimals(span) {
  if (!(span > 0)) {
    return 0;
  }
  var decimals = Math.ceil(-Math.log10(span / 10));
  if (decimals < 0) {
    return 0;
  }
  if (decimals > 12) {
    return 12;
  }
  return decimals;
}

function formatFixedTick(value, decimals) {
  var abs = Math.abs(value);
  var formatted = value.toFixed(decimals);
  if (abs >= 1000) {
    var parts = formatted.split('.');
    parts[0] = Number(parts[0]).toLocaleString('en-US');
    return parts.join('.');
  }
  return String(Number(formatted));
}

export function formatTick(value, span) {
  if (value === 0) {
    return '0';
  }
  var abs = Math.abs(value);
  var decimals = tickDecimals(span);
  if (decimals > 0) {
    return formatFixedTick(value, decimals);
  }
  if (abs >= 1000) {
    return Math.round(value).toLocaleString('en-US');
  }
  if (abs >= 1) {
    return String(Number(value.toFixed(2)));
  }
  return String(Number(value.toPrecision(3)));
}
