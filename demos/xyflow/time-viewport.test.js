import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import {
  TIME_ORIGIN,
  DAY_IN_YEARS,
  fullViewport,
  clampViewport,
  plotMetrics,
  timeAtX,
  xAtTime,
  scaleViewport,
  panViewport,
  wheelFactor,
  axisTicks,
  formatTick,
  spanOf
} from './time-viewport.js';

describe('fullViewport', function() {
  it('starts at 0 and ends at the latest dataset timestamp', function() {
    var viewport = fullViewport(timelines);
    assert.equal(viewport.start, TIME_ORIGIN);
    assert.equal(viewport.end, 13787000000);
  });
});

describe('clampViewport', function() {
  var full = fullViewport(timelines);

  it('raises a negative start to 0', function() {
    var clamped = clampViewport({
      start: -500,
      end: 1000
    }, full);
    assert.equal(clamped.start, 0);
    assert.ok(clamped.end > clamped.start);
  });

  it('keeps the window inside the full non-negative range', function() {
    var clamped = clampViewport({
      start: full.end - 10,
      end: full.end + 1000
    }, full);
    assert.ok(clamped.start >= 0);
    assert.ok(clamped.end <= full.end);
  });
});

describe('scaleViewport', function() {
  var full = fullViewport(timelines);
  var metrics = plotMetrics({
    width: 1280,
    height: 800
  });

  it('lengthens time by shrinking the visible window around the pointer', function() {
    var before = fullViewport(timelines);
    var anchor = timeAtX(before, metrics, metrics.left + metrics.width * 0.5);
    var after = scaleViewport(before, full, anchor, 2);
    assert.ok(after.end - after.start < before.end - before.start);
    assert.ok(after.start >= 0);
  });

  it('does not zoom out past the full range or into negative time', function() {
    var zoomed = scaleViewport(full, full, full.end / 2, 4);
    var shortened = scaleViewport(zoomed, full, 0, 0.01);
    assert.equal(shortened.start, 0);
    assert.equal(shortened.end, full.end);
  });

  it('cannot produce a window that starts before 0 when scaling at the origin', function() {
    var after = scaleViewport(full, full, 0, 8);
    assert.equal(after.start, 0);
    var ticks = axisTicks(after, 8);
    ticks.forEach(function(tick) {
      assert.ok(tick >= 0);
    });
  });

  it('can stretch the visible window down to a days-scale span', function() {
    var viewport = fullViewport(timelines);
    var guard = 0;
    while (spanOf(viewport) > DAY_IN_YEARS && guard < 200) {
      viewport = scaleViewport(viewport, full, full.end, 2);
      guard = guard + 1;
    }
    assert.ok(spanOf(viewport) <= DAY_IN_YEARS * 2);
    assert.ok(spanOf(viewport) > 0);
    assert.ok(viewport.start >= 0);
    assert.ok(viewport.end <= full.end);
  });

  it('does not stretch the visible window far below one day', function() {
    var viewport = fullViewport(timelines);
    var guard = 0;
    while (spanOf(viewport) > DAY_IN_YEARS && guard < 200) {
      viewport = scaleViewport(viewport, full, full.end, 2);
      guard = guard + 1;
    }
    var tighter = scaleViewport(viewport, full, full.end, 8);
    assert.ok(spanOf(tighter) >= DAY_IN_YEARS * 0.99);
    assert.ok(tighter.start >= 0);
  });
});

describe('panViewport', function() {
  var full = fullViewport(timelines);

  it('refuses to pan the start before 0', function() {
    var zoomed = scaleViewport(full, full, full.end / 2, 4);
    var panned = panViewport(zoomed, full, zoomed.start + 1000);
    assert.equal(panned.start, 0);
    assert.ok(panned.end > 0);
  });
});

describe('xAtTime', function() {
  it('maps time 0 to the plot left on the full viewport', function() {
    var viewport = fullViewport(timelines);
    var metrics = plotMetrics({
      width: 1280,
      height: 800
    });
    assert.equal(xAtTime(viewport, metrics, 0), metrics.left);
    assert.ok(xAtTime(viewport, metrics, viewport.end) > metrics.left);
  });
});

describe('wheelFactor', function() {
  it('lengthens on negative deltaY and shortens on positive deltaY', function() {
    assert.ok(wheelFactor({
      deltaY: -120,
      deltaMode: 0
    }) > 1);
    assert.ok(wheelFactor({
      deltaY: 120,
      deltaMode: 0
    }) < 1);
  });
});

describe('axisTicks', function() {
  it('never emits a negative tick', function() {
    var ticks = axisTicks({
      start: 0,
      end: 13787000000
    }, 8);
    assert.ok(ticks.length > 0);
    ticks.forEach(function(tick) {
      assert.ok(tick >= 0);
    });
    assert.equal(formatTick(ticks[0]), '0');
  });

  it('labels the origin as 0 on a days-scale window', function() {
    var viewport = {
      start: 0,
      end: DAY_IN_YEARS
    };
    var ticks = axisTicks(viewport, 8);
    assert.ok(ticks.length > 0);
    assert.equal(ticks[0], 0);
    assert.equal(formatTick(ticks[0], spanOf(viewport)), '0');
    ticks.forEach(function(tick) {
      assert.ok(tick >= 0);
      assert.equal(formatTick(tick, spanOf(viewport)).indexOf('-'), -1);
    });
  });

  it('labels days-scale ticks as distinct times', function() {
    var viewport = {
      start: 13786999999.4,
      end: 13786999999.4 + DAY_IN_YEARS
    };
    var ticks = axisTicks(viewport, 8);
    assert.ok(ticks.length >= 2);
    var labels = ticks.map(function(tick) {
      return formatTick(tick, spanOf(viewport));
    });
    var unique = {};
    labels.forEach(function(label) {
      unique[label] = true;
    });
    assert.ok(Object.keys(unique).length >= 2);
    ticks.forEach(function(tick) {
      assert.ok(tick >= 0);
    });
  });
});

describe('DAY_IN_YEARS', function() {
  it('is one day expressed in years', function() {
    assert.equal(DAY_IN_YEARS, 1 / 365.25);
  });
});
