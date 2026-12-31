import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { clampTimeTransform, layoutTimelines, maxTimeScale } from './layout.js';

function visibleEnd(transform, layout) {
  var layoutX = (layout.xRange[1] - transform.x) / transform.k;
  var ratio = (layoutX - layout.xRange[0]) / (layout.xRange[1] - layout.xRange[0]);
  return layout.xDomain[0] + ratio * (layout.xDomain[1] - layout.xDomain[0]);
}

function longestTimelineEnd(dataset) {
  var end = 0;
  dataset.timelines.forEach(function(timeline) {
    if (timeline.nodes.length === 0) {
      return;
    }
    var last = Number(timeline.nodes[timeline.nodes.length - 1].timestamp);
    if (last > end) {
      end = last;
    }
  });
  return end;
}

function fixture() {
  return {
    timelines: [
      {
        id: 't1',
        label: 'timeline 1',
        style: { color: '#4C6FFF' },
        nodes: [
          {
            id: 'a',
            timestamp: '4',
            label: 'node a',
            content: 'content a',
            thumbnail: 'https://placehold.co/50x50'
          },
          {
            id: 'b',
            timestamp: '10',
            label: 'node b',
            content: 'content b',
            thumbnail: 'https://placehold.co/50x50'
          }
        ]
      }
    ],
    vertices: []
  };
}

describe('layoutTimelines', function() {
  it('starts the time domain at 0 even when the first event is later', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    assert.equal(layout.xDomain[0], 0);
    assert.equal(layout.xDomain[1], 10);
  });

  it('places the time axis at the bottom of the viewport', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    assert.equal(layout.axisY, 400 - layout.margin.bottom);
    assert.ok(layout.axisY > 300);
  });
});

describe('maxTimeScale', function() {
  it('lets the visible window shrink to one day on the Big Bang span', function() {
    var dataset = fixture();
    dataset.timelines[0].nodes[1].timestamp = '13787000000';
    var layout = layoutTimelines(dataset, { width: 800, height: 400 });
    var span = layout.xDomain[1] - layout.xDomain[0];
    var windowYears = span / maxTimeScale(layout);
    assert.ok(windowYears <= 1 / 365.25);
  });
});

describe('clampTimeTransform', function() {
  it('blocks a pan that would move the axis range before time 0', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    var clamped = clampTimeTransform({ k: 1, x: 180, y: 0 }, layout);
    assert.equal(clamped.x, 0);
    assert.equal(clamped.k, 1);
  });

  it('lets a zoomed view pan until time 0 sits on the left of the axis', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    var originX = layout.xRange[0];
    var maxX = originX * (1 - 2);
    var clamped = clampTimeTransform({ k: 2, x: maxX + 40, y: 12 }, layout);
    assert.equal(clamped.x, maxX);
    assert.equal(clamped.k, 2);
    assert.equal(clamped.y, 12);
  });

  it('leaves a pan that stays at or after time 0 unchanged', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    var originX = layout.xRange[0];
    var transform = { k: 2, x: originX * (1 - 2) - 40, y: 0 };
    var clamped = clampTimeTransform(transform, layout);
    assert.equal(clamped.x, transform.x);
    assert.equal(clamped.k, 2);
  });

  it('blocks a pan that would expand more than one year after the last node', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    var last = 10;
    var clamped = clampTimeTransform({ k: 1, x: -400, y: 0 }, layout);
    assert.ok(visibleEnd(clamped, layout) <= last + 1);
    assert.ok(visibleEnd({ k: 1, x: -400, y: 0 }, layout) > last + 1);
  });

  it('lets a zoomed view pan until one year after the last node sits on the right of the axis', function() {
    var layout = layoutTimelines(fixture(), { width: 800, height: 400 });
    var last = 10;
    var maxTime = last + 1;
    var layoutX = layout.xRange[0] + ((maxTime - layout.xDomain[0]) / (layout.xDomain[1] - layout.xDomain[0])) * (layout.xRange[1] - layout.xRange[0]);
    var minX = layout.xRange[1] - 2 * layoutX;
    var clamped = clampTimeTransform({ k: 2, x: minX - 40, y: 8 }, layout);
    assert.equal(clamped.x, minX);
    assert.equal(clamped.k, 2);
    assert.equal(clamped.y, 8);
    assert.ok(Math.abs(visibleEnd(clamped, layout) - maxTime) < 1e-9);
  });

  it('caps the shared dataset so the axis cannot pass one year after the longest timeline', function() {
    var layout = layoutTimelines(timelines, { width: 1280, height: 800 });
    var last = longestTimelineEnd(timelines);
    assert.equal(last, 13787000000);
    assert.equal(layout.xDomain[1], last);
    var clamped = clampTimeTransform({ k: 1, x: -800, y: 0 }, layout);
    assert.ok(visibleEnd(clamped, layout) <= last + 1 + 1e-6);
    assert.ok(visibleEnd({ k: 1, x: -800, y: 0 }, layout) > last + 1);
  });
});
