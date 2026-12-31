export var TIME_ORIGIN = 0;
export var DAYS_PER_YEAR = 365.2425;
export var MIN_SPAN = 1 / DAYS_PER_YEAR;
export var MAX_YEARS_AFTER_LAST_NODE = 1;

export function dataMaxTime(dataset) {
  var maxTime = TIME_ORIGIN;
  dataset.timelines.forEach(function(timeline) {
    timeline.nodes.forEach(function(node) {
      var value = Number(node.timestamp);
      if (value > maxTime) {
        maxTime = value;
      }
    });
  });
  if (maxTime === TIME_ORIGIN) {
    return 1;
  }
  return maxTime;
}

export function viewportMaxTime(dataset) {
  return dataMaxTime(dataset) + MAX_YEARS_AFTER_LAST_NODE;
}

export function fullViewport(maxTime) {
  return {
    start: TIME_ORIGIN,
    end: maxTime
  };
}

function spanOf(viewport) {
  return viewport.end - viewport.start;
}

export function clampViewport(viewport, maxTime) {
  var minSpan = MIN_SPAN;
  if (minSpan > maxTime) {
    minSpan = maxTime;
  }
  var maxSpan = maxTime;
  var span = spanOf(viewport);
  if (!(span > 0)) {
    span = maxSpan;
  }
  if (span > maxSpan) {
    span = maxSpan;
  }
  if (span < minSpan) {
    span = minSpan;
  }
  var start = viewport.start;
  if (start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
  }
  if (start + span > maxTime) {
    start = maxTime - span;
  }
  if (start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
  }
  return {
    start: start,
    end: start + span
  };
}

export function zoomViewport(viewport, pointerTime, factor, maxTime) {
  var current = clampViewport(viewport, maxTime);
  var span = spanOf(current);
  var nextSpan = span / factor;
  var ratio = 0;
  if (span > 0) {
    ratio = (pointerTime - current.start) / span;
  }
  if (ratio < 0) {
    ratio = 0;
  }
  if (ratio > 1) {
    ratio = 1;
  }
  var start = pointerTime - ratio * nextSpan;
  return clampViewport({
    start: start,
    end: start + nextSpan
  }, maxTime);
}

export function panViewport(viewport, deltaTime, maxTime) {
  var current = clampViewport(viewport, maxTime);
  return clampViewport({
    start: current.start + deltaTime,
    end: current.end + deltaTime
  }, maxTime);
}

function niceStep(span, count) {
  var raw = span / Math.max(count, 1);
  if (!(raw > 0)) {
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

export function axisTicks(viewport, count) {
  var start = viewport.start;
  var end = viewport.end;
  if (start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
  }
  var span = end - start;
  var step = niceStep(span, count);
  var first = Math.ceil((start - step * 1e-9) / step) * step;
  if (first <= TIME_ORIGIN) {
    first = TIME_ORIGIN;
  }
  var ticks = [];
  var tick = first;
  while (tick <= end + step * 1e-9) {
    if (tick >= TIME_ORIGIN) {
      ticks.push(tick === 0 ? 0 : tick);
    }
    tick += step;
  }
  return ticks;
}

export function formatTick(value, span) {
  if (value === 0) {
    return '0';
  }
  var visible = span;
  if (!(visible > 0)) {
    visible = 1;
  }
  if (visible >= 1 && Math.abs(value) >= 1) {
    return Math.round(value).toLocaleString('en-US');
  }
  if (visible >= 1) {
    return String(value);
  }
  var digits = Math.ceil(-Math.log10(visible)) + 1;
  if (digits < 1) {
    digits = 1;
  }
  if (digits > 8) {
    digits = 8;
  }
  return value.toLocaleString('en-US', {
    maximumFractionDigits: digits
  });
}

export function timeAtX(viewport, x, xRange) {
  var width = xRange[1] - xRange[0];
  if (!(width > 0)) {
    return viewport.start;
  }
  var ratio = (x - xRange[0]) / width;
  return viewport.start + ratio * spanOf(viewport);
}

export function xAtTime(viewport, timestamp, xRange) {
  var span = spanOf(viewport);
  if (!(span > 0)) {
    return xRange[0];
  }
  return xRange[0] + ((timestamp - viewport.start) / span) * (xRange[1] - xRange[0]);
}
