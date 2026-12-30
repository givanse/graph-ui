import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIME_ORIGIN,
  clampTimeWindow,
  formatTimeTick,
  fullTimeWindow,
  panTimeWindow,
  timeTicks,
  zoomTimeWindow
} from './time.js';
import { layoutTimelines } from './layout.js';

function fixture(timestamps) {
  return {
    timelines: [
      {
        id: 't1',
        label: 'timeline 1',
        style: { color: '#4C6FFF' },
        nodes: timestamps.map(function(timestamp, index) {
          return {
            id: String(index + 1),
            timestamp: String(timestamp),
            label: 'node ' + (index + 1),
            content: 'content',
            thumbnail: 'https://placehold.co/50x50'
          };
        })
      }
    ],
    vertices: []
  };
}

describe('threejs time window', function() {
  it('starts the full window at 0 even when every event is later', function() {
    var full = fullTimeWindow(fixture([10, 20]));
    assert.equal(full.start, TIME_ORIGIN);
    assert.equal(full.end, 20);
  });

  it('never lets pan, zoom, or clamp move the window into negative time', function() {
    var full = fullTimeWindow(fixture([0, 100]));
    var zoomed = zoomTimeWindow({ start: 0, end: 100 }, full, 10, 20);
    var panned = panTimeWindow(zoomed, full, -1000);
    var clamped = clampTimeWindow({ start: -40, end: 10 }, full);

    assert.equal(panned.start, TIME_ORIGIN);
    assert.ok(panned.end > panned.start);
    assert.equal(clamped.start, TIME_ORIGIN);
    assert.ok(clamped.end > TIME_ORIGIN);
  });

  it('shortens the window when zooming in and lengthens it when zooming out', function() {
    var full = fullTimeWindow(fixture([0, 100]));
    var zoomedIn = zoomTimeWindow(full, full, 50, 25);
    var zoomedOut = zoomTimeWindow(zoomedIn, full, 50, 80);

    assert.equal(zoomedIn.end - zoomedIn.start, 25);
    assert.ok(zoomedOut.end - zoomedOut.start > zoomedIn.end - zoomedIn.start);
    assert.ok(zoomedOut.start >= TIME_ORIGIN);
  });

  it('keeps axis ticks at or after 0', function() {
    var ticks = timeTicks({ start: 0, end: 100 }, 6);
    ticks.forEach(function(tick) {
      assert.ok(tick >= TIME_ORIGIN);
    });
    assert.equal(formatTimeTick(0), '0');
  });

  it('keeps the tick count near the requested axis density', function() {
    var ticks = timeTicks({ start: 915704651, end: 3194680423 }, 8);
    assert.ok(ticks.length <= 8);
    ticks.forEach(function(tick) {
      assert.ok(tick >= TIME_ORIGIN);
    });
  });

  it('places timestamp 0 at the start of the layout', function() {
    var dataset = fixture([0, 50, 100]);
    var layout = layoutTimelines(dataset, fullTimeWindow(dataset));
    assert.equal(layout.nodes[0].x, 0);
    assert.ok(layout.nodes[2].x > layout.nodes[0].x);
  });

  it('keeps later events off the origin when the first timestamp is after 0', function() {
    var dataset = fixture([10, 20]);
    var layout = layoutTimelines(dataset, fullTimeWindow(dataset));
    assert.ok(layout.nodes[0].x > 0);
    assert.equal(layout.timeWindow.start, TIME_ORIGIN);
  });

  it('can stretch the visible window down to a days scale', function() {
    var day = 1 / 365.25;
    var full = fullTimeWindow(fixture([0, 13787000000]));
    var zoomed = full;
    var i;
    for (i = 0; i < 80; i++) {
      var span = zoomed.end - zoomed.start;
      zoomed = zoomTimeWindow(zoomed, full, zoomed.end, span / 2);
    }

    assert.ok(zoomed.end - zoomed.start <= day);
    assert.ok(zoomed.start >= TIME_ORIGIN);
  });

  it('keeps days-scale axis labels distinct', function() {
    var span = 1 / 365.25;
    var left = formatTimeTick(13786999999.449, span);
    var right = formatTimeTick(13786999999.451, span);
    assert.notEqual(left, right);
  });
});
