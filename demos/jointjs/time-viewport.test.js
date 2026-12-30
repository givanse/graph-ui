import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import {
  DAY_IN_YEARS,
  MIN_TIME,
  axisTicks,
  clampViewport,
  fitViewport,
  formatTick,
  panViewport,
  timeAtX,
  viewportSpan,
  wheelScaleFactor,
  xAtTime,
  zoomViewport
} from './time-viewport.js';

describe('time viewport', function() {
  var fitted = fitViewport(timelines);

  it('fits from time 0 to the latest timestamp', function() {
    assert.equal(fitted.t0, MIN_TIME);
    assert.ok(fitted.t1 > fitted.t0);
    assert.equal(fitted.t0, 0);
  });

  it('never lets pan, zoom, or clamp move the window into negative time', function() {
    var panned = panViewport(fitted, fitted, -1e12);
    assert.equal(panned.t0, 0);
    var zoomed = zoomViewport(fitted, fitted, 0.25, 0);
    assert.ok(zoomed.t0 >= 0);
    var clamped = clampViewport({
      t0: -50,
      t1: 10
    }, fitted);
    assert.equal(clamped.t0, 0);
    axisTicks(clamped, 8).forEach(function(tick) {
      assert.ok(tick >= 0);
    });
  });

  it('shortens the visible window when zooming in and lengthens it when zooming out', function() {
    var zoomedIn = zoomViewport(fitted, fitted, 2, fitted.t1 / 2);
    assert.ok(viewportSpan(zoomedIn) < viewportSpan(fitted));
    var zoomedOut = zoomViewport(zoomedIn, fitted, 0.5, fitted.t1 / 2);
    assert.ok(viewportSpan(zoomedOut) > viewportSpan(zoomedIn));
  });

  it('does not zoom out past the fitted window', function() {
    var zoomedOut = zoomViewport(fitted, fitted, 0.1, 0);
    assert.equal(zoomedOut.t0, fitted.t0);
    assert.equal(zoomedOut.t1, fitted.t1);
  });

  it('can stretch the visible window down to a days scale', function() {
    var view = fitted;
    var guard = 0;
    while (viewportSpan(view) > DAY_IN_YEARS && guard < 80) {
      view = zoomViewport(view, fitted, 2, fitted.t1);
      guard += 1;
    }
    assert.ok(viewportSpan(view) <= DAY_IN_YEARS);
    assert.ok(viewportSpan(view) > DAY_IN_YEARS * 0.99);
    assert.ok(view.t0 >= MIN_TIME);
    var tighter = zoomViewport(view, fitted, 2, view.t1);
    assert.ok(Math.abs(viewportSpan(tighter) - viewportSpan(view)) < 1e-9);
    assert.ok(viewportSpan(tighter) > DAY_IN_YEARS * 0.99);
  });

  it('labels days-scale axis ticks with distinct values', function() {
    var view = {
      t0: fitted.t1 - DAY_IN_YEARS,
      t1: fitted.t1
    };
    var ticks = axisTicks(view, 8);
    assert.ok(ticks.length >= 2);
    var labels = ticks.map(function(tick) {
      return formatTick(tick, viewportSpan(view));
    });
    assert.equal(new Set(labels).size, labels.length);
    labels.forEach(function(label) {
      assert.notEqual(label, '');
    });
  });

  it('maps time 0 to the left of the plot and later times to the right', function() {
    var left = xAtTime(fitted, 0, 100, 400);
    var right = xAtTime(fitted, fitted.t1, 100, 400);
    assert.equal(left, 100);
    assert.equal(right, 500);
    assert.equal(timeAtX(fitted, 100, 100, 400), 0);
  });

  it('treats negative wheel delta as expand and positive as shrink', function() {
    assert.ok(wheelScaleFactor({
      deltaY: -100,
      deltaMode: 0
    }) > 1);
    assert.ok(wheelScaleFactor({
      deltaY: 100,
      deltaMode: 0
    }) < 1);
  });
});
