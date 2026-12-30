import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { layoutTimelines } from './layout.js';
import { fitViewport, zoomViewport } from './time-viewport.js';

describe('layoutTimelines', function() {
  var size = {
    width: 1280,
    height: 756
  };
  var fitted = fitViewport(timelines);
  var layout = layoutTimelines(timelines, size, fitted);

  it('places later timestamps to the right of earlier ones', function() {
    var node1 = layout.nodes.find(function(node) {
      return node.id === '1';
    });
    var node2 = layout.nodes.find(function(node) {
      return node.id === '2';
    });
    var node5 = layout.nodes.find(function(node) {
      return node.id === '5';
    });
    assert.ok(node1.centerX < node2.centerX);
    assert.ok(node2.centerX < node5.centerX);
    assert.equal(node1.centerX, layout.plotLeft);
  });

  it('lengthens the gap between the same two nodes when the time window shrinks', function() {
    var zoomed = zoomViewport(fitted, fitted, 4, 0);
    var zoomedLayout = layoutTimelines(timelines, size, zoomed);
    var fittedGap = layout.nodes.find(function(node) {
      return node.id === '2';
    }).centerX - layout.nodes.find(function(node) {
      return node.id === '1';
    }).centerX;
    var zoomedGap = zoomedLayout.nodes.find(function(node) {
      return node.id === '2';
    }).centerX - zoomedLayout.nodes.find(function(node) {
      return node.id === '1';
    }).centerX;
    assert.ok(zoomedGap > fittedGap);
    assert.equal(zoomedLayout.nodes[0].y, layout.nodes[0].y);
    assert.equal(zoomedLayout.nodes[0].height, layout.nodes[0].height);
  });

  it('keeps timeline labels in the left gutter', function() {
    layout.labels.forEach(function(label) {
      layout.nodes.forEach(function(node) {
        if (node.timelineId === label.id) {
          assert.ok(label.x < node.x);
        }
      });
    });
  });
});
