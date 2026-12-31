export var TIME_ORIGIN = 0;
export var DAY_SPAN = 1 / 365.25;
export var YEAR_SPAN = 1;

function minTimeSpan(fullSpan) {
  if (fullSpan < DAY_SPAN) {
    return fullSpan;
  }
  return DAY_SPAN;
}

function lastNodeTimeOfLongestTimeline(dataset) {
  var max = TIME_ORIGIN;

  dataset.timelines.forEach(function(timeline) {
    var timelineMax = TIME_ORIGIN;
    timeline.nodes.forEach(function(node) {
      var value = Number(node.timestamp);
      if (value > timelineMax) {
        timelineMax = value;
      }
    });
    if (timelineMax > max) {
      max = timelineMax;
    }
  });

  return max;
}

export function dataTimeEnd(dataset) {
  var max = lastNodeTimeOfLongestTimeline(dataset);

  if (max <= TIME_ORIGIN) {
    return TIME_ORIGIN + 1;
  }
  return max;
}

export function fullTimeWindow(dataset) {
  var lastNode = lastNodeTimeOfLongestTimeline(dataset);
  return {
    start: TIME_ORIGIN,
    end: Math.min(dataTimeEnd(dataset), lastNode + YEAR_SPAN)
  };
}

export function clampTimeWindow(window, full) {
  var fullSpan = full.end - full.start;
  var minSpan = minTimeSpan(fullSpan);
  var span = window.end - window.start;

  if (!(span > 0)) {
    span = fullSpan;
  }
  if (span > fullSpan) {
    span = fullSpan;
  }
  if (span < minSpan) {
    span = minSpan;
  }

  var start = window.start;
  if (start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
  }

  var end = start + span;
  if (end > full.end) {
    end = full.end;
    start = end - span;
  }
  if (start < TIME_ORIGIN) {
    start = TIME_ORIGIN;
    end = start + span;
  }

  return {
    start: start,
    end: end
  };
}

export function zoomTimeWindow(window, full, anchorTime, nextSpan) {
  var span = window.end - window.start;
  var ratio = 0.5;
  if (span > 0) {
    ratio = (anchorTime - window.start) / span;
  }
  if (ratio < 0) {
    ratio = 0;
  }
  if (ratio > 1) {
    ratio = 1;
  }

  var start = anchorTime - ratio * nextSpan;
  return clampTimeWindow({
    start: start,
    end: start + nextSpan
  }, full);
}

export function panTimeWindow(window, full, deltaTime) {
  return clampTimeWindow({
    start: window.start + deltaTime,
    end: window.end + deltaTime
  }, full);
}

export function timeFromUnit(window, unit) {
  return window.start + unit * (window.end - window.start);
}

export function unitFromTime(window, time) {
  var span = window.end - window.start;
  if (span === 0) {
    return 0;
  }
  return (time - window.start) / span;
}

export function timeTicks(window, count) {
  var span = window.end - window.start;
  var tickCount = Math.max(2, count);
  var rawStep = span / (tickCount - 1);
  var magnitude = Math.pow(10, Math.floor(Math.log(rawStep) / Math.LN10));
  var residual = rawStep / magnitude;
  var step = magnitude;
  if (residual >= 7.5) {
    step = 10 * magnitude;
  } else if (residual >= 3.5) {
    step = 5 * magnitude;
  } else if (residual >= 1.5) {
    step = 2 * magnitude;
  }

  function ticksForStep(stepSize) {
    var first = Math.ceil(window.start / stepSize) * stepSize;
    if (first < TIME_ORIGIN) {
      first = TIME_ORIGIN;
    }
    var values = [];
    var value = first;
    while (value <= window.end + stepSize * 1e-9) {
      if (value >= window.start - stepSize * 1e-9 && value >= TIME_ORIGIN) {
        values.push(value);
      }
      value += stepSize;
    }
    return values;
  }

  var ticks = ticksForStep(step);
  while (ticks.length > tickCount && step < span) {
    step *= 2;
    ticks = ticksForStep(step);
  }

  if (ticks.length === 0) {
    ticks.push(Math.max(TIME_ORIGIN, window.start));
  }
  return ticks;
}

export function formatTimeTick(value, span) {
  if (value === 0) {
    return '0';
  }
  var digits = 0;
  if (typeof span === 'number' && span > 0) {
    digits = Math.max(0, Math.ceil(-Math.log(span) / Math.LN10) + 2);
    if (digits > 12) {
      digits = 12;
    }
  }
  return Number(value).toLocaleString('en-US', {
    maximumFractionDigits: digits
  });
}
