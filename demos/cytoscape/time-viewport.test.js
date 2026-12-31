import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIME_ORIGIN,
  dataMaxTime,
  viewportMaxTime,
  fullViewport,
  clampViewport,
  zoomViewport,
  panViewport,
  axisTicks,
  formatTick
} from './time-viewport.js';
import { timelines } from '@graph-ui/data';

var ONE_DAY_YEARS = 1 / 365.2425;

function lastNodeOfLongestTimeline(dataset) {
  var longestEnd = TIME_ORIGIN;
  dataset.timelines.forEach(function(timeline) {
    var timelineEnd = TIME_ORIGIN;
    timeline.nodes.forEach(function(node) {
      var value = Number(node.timestamp);
      if (value > timelineEnd) {
        timelineEnd = value;
      }
    });
    if (timelineEnd > longestEnd) {
      longestEnd = timelineEnd;
    }
  });
  return longestEnd;
}

describe('viewportMaxTime', function() {
  it('is one year after the last node of the longest timeline', function() {
    var lastNode = lastNodeOfLongestTimeline(timelines);
    assert.equal(dataMaxTime(timelines), lastNode);
    assert.equal(viewportMaxTime(timelines), lastNode + 1);
  });
});

describe('fullViewport', function() {
  it('starts at 0 and ends one year after the last node of the longest timeline', function() {
    var lastNode = lastNodeOfLongestTimeline(timelines);
    var maxTime = viewportMaxTime(timelines);
    var viewport = fullViewport(maxTime);
    assert.equal(viewport.start, TIME_ORIGIN);
    assert.equal(viewport.end, lastNode + 1);
    assert.ok(viewport.end - lastNode <= 1);
    assert.ok(maxTime > lastNode);
  });
});

describe('clampViewport', function() {
  it('never lets the visible range start before 0', function() {
    var maxTime = 100;
    var clamped = clampViewport({
      start: -40,
      end: 20
    }, maxTime);
    assert.equal(clamped.start, 0);
    assert.ok(clamped.end > clamped.start);
    assert.ok(clamped.start >= TIME_ORIGIN);
  });

  it('does not shrink the span past the full 0 to max range', function() {
    var maxTime = 100;
    var clamped = clampViewport({
      start: -10,
      end: 200
    }, maxTime);
    assert.equal(clamped.start, 0);
    assert.equal(clamped.end, maxTime);
  });
});

describe('zoomViewport', function() {
  it('lengthens the timeline by shrinking the visible time span', function() {
    var maxTime = 100;
    var viewport = fullViewport(maxTime);
    var zoomed = zoomViewport(viewport, 50, 2, maxTime);
    assert.ok(zoomed.end - zoomed.start < viewport.end - viewport.start);
    assert.ok(zoomed.start >= TIME_ORIGIN);
  });

  it('shortens the timeline by expanding the visible time span', function() {
    var maxTime = 100;
    var zoomedIn = zoomViewport(fullViewport(maxTime), 50, 4, maxTime);
    var zoomedOut = zoomViewport(zoomedIn, 50, 0.5, maxTime);
    assert.ok(zoomedOut.end - zoomedOut.start > zoomedIn.end - zoomedIn.start);
    assert.ok(zoomedOut.start >= TIME_ORIGIN);
  });

  it('does not zoom out past the full range or into negative time', function() {
    var maxTime = 100;
    var viewport = fullViewport(maxTime);
    var zoomed = zoomViewport(viewport, 0, 0.25, maxTime);
    assert.equal(zoomed.start, 0);
    assert.equal(zoomed.end, maxTime);
  });

  it('does not expand more than one year after the last node of the longest timeline', function() {
    var lastNode = lastNodeOfLongestTimeline(timelines);
    var maxTime = viewportMaxTime(timelines);
    var zoomedIn = zoomViewport(fullViewport(maxTime), lastNode, 8, maxTime);
    var panned = panViewport(zoomedIn, 50, maxTime);
    var expanded = zoomViewport(panned, lastNode, 0.01, maxTime);
    assert.ok(expanded.end <= lastNode + 1);
    assert.equal(expanded.end, maxTime);
    assert.equal(expanded.start, TIME_ORIGIN);
  });

  it('keeps the pointer time stable while zooming in from the origin', function() {
    var maxTime = 100;
    var zoomed = zoomViewport(fullViewport(maxTime), 0, 2, maxTime);
    assert.equal(zoomed.start, 0);
    assert.ok(zoomed.end < maxTime);
  });

  it('can stretch until the visible window is one day', function() {
    var maxTime = dataMaxTime(timelines);
    var zoomed = zoomViewport(fullViewport(maxTime), maxTime, 1e15, maxTime);
    var span = zoomed.end - zoomed.start;
    assert.ok(span <= ONE_DAY_YEARS * 1.001);
    assert.ok(span >= ONE_DAY_YEARS * 0.999);
    assert.ok(zoomed.start >= TIME_ORIGIN);
  });

  it('does not stretch the visible window shorter than one day', function() {
    var maxTime = dataMaxTime(timelines);
    var dayViewport = zoomViewport(fullViewport(maxTime), maxTime, 1e15, maxTime);
    var tighter = zoomViewport(dayViewport, maxTime, 8, maxTime);
    assert.equal(tighter.end - tighter.start, dayViewport.end - dayViewport.start);
    assert.ok(tighter.start >= TIME_ORIGIN);
  });
});

describe('panViewport', function() {
  it('moves the visible window later in time', function() {
    var maxTime = 100;
    var zoomed = zoomViewport(fullViewport(maxTime), 50, 2, maxTime);
    var panned = panViewport(zoomed, 10, maxTime);
    assert.equal(panned.start, zoomed.start + 10);
    assert.equal(panned.end, zoomed.end + 10);
  });

  it('does not pan into negative time', function() {
    var maxTime = 100;
    var zoomed = zoomViewport(fullViewport(maxTime), 50, 2, maxTime);
    var panned = panViewport(zoomed, -1000, maxTime);
    assert.equal(panned.start, 0);
    assert.ok(panned.end > 0);
  });

  it('does not pan the full span past the domain end', function() {
    var maxTime = 100;
    var panned = panViewport(fullViewport(maxTime), 25, maxTime);
    assert.equal(panned.start, 0);
    assert.equal(panned.end, maxTime);
  });

  it('does not pan more than one year after the last node of the longest timeline', function() {
    var lastNode = lastNodeOfLongestTimeline(timelines);
    var maxTime = viewportMaxTime(timelines);
    var zoomed = zoomViewport(fullViewport(maxTime), lastNode, 16, maxTime);
    var panned = panViewport(zoomed, 1000, maxTime);
    assert.equal(panned.end, lastNode + 1);
    assert.ok(panned.end - lastNode <= 1);
    assert.ok(panned.start >= TIME_ORIGIN);
  });
});

describe('axisTicks', function() {
  it('never emits a negative tick and includes 0 on the full range', function() {
    var ticks = axisTicks({
      start: 0,
      end: 100
    }, 8);
    assert.ok(ticks.length > 0);
    assert.equal(ticks[0], 0);
    ticks.forEach(function(tick) {
      assert.ok(tick >= TIME_ORIGIN);
    });
  });

  it('drops ticks that would fall before 0', function() {
    var ticks = axisTicks({
      start: 0,
      end: 10
    }, 5);
    ticks.forEach(function(tick) {
      assert.ok(tick >= TIME_ORIGIN);
    });
  });

  it('keeps day-scale ticks non-negative and labels them as distinct times', function() {
    var maxTime = dataMaxTime(timelines);
    var viewport = {
      start: maxTime - ONE_DAY_YEARS,
      end: maxTime
    };
    var ticks = axisTicks(viewport, 8);
    var span = viewport.end - viewport.start;
    assert.ok(ticks.length > 1);
    ticks.forEach(function(tick) {
      assert.ok(tick >= TIME_ORIGIN);
    });
    assert.notEqual(formatTick(ticks[0], span), formatTick(ticks[1], span));
  });
});

describe('formatTick', function() {
  it('keeps whole-year labels on a multi-year window', function() {
    assert.equal(formatTick(13787000000, 13787000000), '13,787,000,000');
  });
});
