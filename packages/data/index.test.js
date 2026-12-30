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
    assert.equal(node.label, 'the big bang');
    assert.equal(node.content, 'The universe begins in a hot, dense state. Space, time, and energy expand from this origin, which is timestamp 0 on the Big Bang scale.');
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

  it('hydrates the twitter timeline with one node per saved post', function() {
    assert.equal(timelines.timelines.length, 8);
    assert.equal(allNodes().length, 795);
    var twitter = timelines.timelines.find(function(timeline) {
      return timeline.id === 'twitter';
    });
    assert.ok(twitter);
    assert.equal(twitter.label, 'twitter');
    assert.equal(twitter.style.color, '#1DA1F2');
    assert.equal(twitter.nodes.length, 774);
    twitter.nodes.forEach(function(node) {
      assert.equal(typeof node.url, 'string');
      assert.ok(node.url.length > 0);
      assert.equal(node.label, node.content.slice(0, 50));
    });
    var first = twitter.nodes[0];
    var last = twitter.nodes[twitter.nodes.length - 1];
    assert.ok(Number(first.timestamp) <= Number(last.timestamp));
    var lookedUp = nodeById(first.id);
    assert.equal(lookedUp, first);
    assert.equal(lookedUp.url, first.url);
    var pinned = nodeById('1972630532518481929');
    assert.ok(pinned);
    assert.equal(pinned.url, 'https://x.com/gaston_this_is/status/1972630532518481929');
    assert.equal(nodeById('1390917348329017348').id, '1390917348329017348');
  });

  it('leaves url optional on the original timeline nodes', function() {
    var origin = nodeById('1');
    assert.equal(origin.url, undefined);
  });
});
