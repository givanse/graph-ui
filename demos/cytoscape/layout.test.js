import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { layoutTimelines } from './layout.js';
import { dataMaxTime, viewportMaxTime, fullViewport, zoomViewport } from './time-viewport.js';

describe('layoutTimelines', function() {
  var size = {
    width: 1280,
    height: 800
  };
  var maxTime = viewportMaxTime(timelines);
  var layout = layoutTimelines(timelines, size, fullViewport(maxTime));

  it('places timestamp 0 at the left of the plot and later times to the right', function() {
    var origin = layout.points['1'];
    var later = layout.points['2'];
    assert.equal(origin.timestamp, '0');
    assert.ok(later.x > origin.x);
    assert.equal(origin.x, layout.xRange[0]);
  });

  it('starts the time domain at 0 even when the first event is later', function() {
    var laterOnly = {
      timelines: [
        {
          id: 't1',
          label: 'timeline 1',
          style: {
            color: '#4C6FFF'
          },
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
    var laterMax = viewportMaxTime(laterOnly);
    var laterLayout = layoutTimelines(laterOnly, size, fullViewport(laterMax));
    assert.equal(dataMaxTime(laterOnly), 10);
    assert.equal(laterMax, 11);
    assert.ok(laterLayout.points.a.x > laterLayout.xRange[0]);
    assert.ok(laterLayout.points.b.x < laterLayout.xRange[1]);
    assert.ok(laterLayout.points.b.x > laterLayout.points.a.x);
  });

  it('keeps timeline rows at a fixed y when the time window changes', function() {
    var zoomed = layoutTimelines(
      timelines,
      size,
      zoomViewport(fullViewport(maxTime), maxTime / 2, 2, maxTime)
    );
    assert.equal(zoomed.points['1'].y, layout.points['1'].y);
    assert.equal(zoomed.points['12'].y, layout.points['12'].y);
  });

  it('lengthens x spacing when the visible time span shrinks', function() {
    var zoomed = layoutTimelines(
      timelines,
      size,
      zoomViewport(fullViewport(maxTime), maxTime / 2, 2, maxTime)
    );
    var fullGap = layout.points['2'].x - layout.points['1'].x;
    var zoomedGap = zoomed.points['2'].x - zoomed.points['1'].x;
    assert.ok(zoomedGap > fullGap);
  });

  it('reserves the bottom of the page for the time axis', function() {
    assert.ok(layout.axisY < size.height);
    assert.ok(layout.axisY > size.height / 2);
    layout.tracks.forEach(function(track) {
      assert.ok(track.y < layout.axisY);
    });
  });
});
