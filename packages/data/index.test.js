import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines, nodeById, verticesForNode } from './index.js';

function allNodes() {
  return timelines.timelines.flatMap(function(timeline) {
    return timeline.nodes;
  });
}

describe('shared timelines data', function() {
  it('loads timelines and vertices from the canonical dataset', function() {
    assert.equal(timelines.timescale, undefined);
    assert.ok(timelines.timelines.length > 0);
    assert.ok(timelines.vertices.length > 0);
  });

  it('gives every node a unique id, timestamp, label, content, and thumbnail', function() {
    var ids = new Set();
    allNodes().forEach(function(node) {
      assert.equal(typeof node.id, 'string');
      assert.equal(typeof node.timestamp, 'string');
      assert.equal(typeof node.label, 'string');
      assert.equal(typeof node.content, 'string');
      assert.equal(node.thumbnail, 'https://placehold.co/50x50');
      assert.equal(node.type, undefined);
      assert.equal(ids.has(node.id), false);
      ids.add(node.id);
    });
  });

  it('keeps every timeline sequential and styled', function() {
    timelines.timelines.forEach(function(timeline) {
      assert.equal(typeof timeline.id, 'string');
      assert.equal(typeof timeline.label, 'string');
      assert.equal(typeof timeline.style.color, 'string');
      assert.ok(timeline.nodes.length > 0);
      var previous = null;
      timeline.nodes.forEach(function(node) {
        var timestamp = Number(node.timestamp);
        if (previous !== null) {
          assert.ok(timestamp >= previous);
        }
        previous = timestamp;
      });
    });
  });

  it('points every vertex at existing nodes', function() {
    var ids = new Set(allNodes().map(function(node) {
      return node.id;
    }));
    timelines.vertices.forEach(function(vertex) {
      assert.equal(typeof vertex.id, 'string');
      assert.equal(ids.has(vertex.source), true);
      assert.equal(ids.has(vertex.target), true);
    });
  });

  it('looks up a node and the vertices that touch it', function() {
    var node = nodeById('1');
    assert.equal(node.label, 'node 1');
    assert.equal(node.content, 'content 1');
    assert.equal(node.timestamp, '0');
    assert.ok(verticesForNode('2').length > 0);
  });

  it('includes a timeline with nodes 1 to 10', function() {
    var timeline = timelines.timelines.find(function(item) {
      return item.nodes.length === 10 && item.nodes[0].id === '1' && item.nodes[9].id === '10';
    });
    assert.ok(timeline);
    assert.deepEqual(timeline.nodes.map(function(node) {
      return node.id;
    }), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
  });
});
