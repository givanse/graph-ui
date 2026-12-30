import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { toCytoscapeElements } from './to-elements.js';

function isParent(element) {
  return Boolean(element.data.id && element.data.id.indexOf('timeline:') === 0);
}

function isChildNode(element) {
  return Boolean(element.data.id && element.data.id.indexOf('node:') === 0);
}

function isSequenceEdge(element) {
  return Boolean(element.data.id && element.data.id.indexOf('seq:') === 0);
}

function isVertexEdge(element) {
  return Boolean(element.data.id && element.data.id.indexOf('vertex:') === 0);
}

describe('toCytoscapeElements', function() {
  var elements = toCytoscapeElements(timelines);

  it('emits one compound parent per timeline and one child per node', function() {
    var parents = elements.filter(isParent);
    var children = elements.filter(isChildNode);
    assert.equal(parents.length, 8);
    assert.equal(children.length, 795);
    parents.forEach(function(parent) {
      assert.equal(typeof parent.data.label, 'string');
      assert.equal(typeof parent.data.color, 'string');
    });
  });

  it('links every child node to its timeline parent', function() {
    timelines.timelines.forEach(function(timeline) {
      timeline.nodes.forEach(function(node) {
        var child = elements.find(function(element) {
          return element.data.id === 'node:' + node.id;
        });
        assert.ok(child);
        assert.equal(child.data.parent, 'timeline:' + timeline.id);
        assert.equal(child.data.label, node.label);
        assert.equal(child.data.timestamp, node.timestamp);
        assert.equal(child.data.content, node.content);
        assert.equal(child.data.nodeId, node.id);
      });
    });
  });

  it('adds sequence edges between consecutive nodes and none for a one-node timeline', function() {
    var sequenceEdges = elements.filter(isSequenceEdge);
    var expectedCount = 0;
    timelines.timelines.forEach(function(timeline) {
      if (timeline.nodes.length > 1) {
        expectedCount += timeline.nodes.length - 1;
      }
      for (var i = 1; i < timeline.nodes.length; i++) {
        var fromId = timeline.nodes[i - 1].id;
        var toId = timeline.nodes[i].id;
        var edge = elements.find(function(element) {
          return element.data.id === 'seq:' + timeline.id + ':' + fromId + ':' + toId;
        });
        assert.ok(edge);
        assert.equal(edge.data.source, 'node:' + fromId);
        assert.equal(edge.data.target, 'node:' + toId);
      }
    });
    assert.equal(sequenceEdges.length, expectedCount);
    var oneNodeTimeline = timelines.timelines.find(function(timeline) {
      return timeline.nodes.length === 1;
    });
    assert.ok(oneNodeTimeline);
    var loneSequence = sequenceEdges.filter(function(edge) {
      return edge.data.id.indexOf('seq:' + oneNodeTimeline.id + ':') === 0;
    });
    assert.equal(loneSequence.length, 0);
  });

  it('adds one vertex edge per dataset vertex with prefixed endpoints', function() {
    var vertexEdges = elements.filter(isVertexEdge);
    assert.equal(vertexEdges.length, 5);
    timelines.vertices.forEach(function(vertex) {
      var edge = elements.find(function(element) {
        return element.data.id === 'vertex:' + vertex.id;
      });
      assert.ok(edge);
      assert.equal(edge.data.source, 'node:' + vertex.source);
      assert.equal(edge.data.target, 'node:' + vertex.target);
    });
  });

  it('gives every element a unique id', function() {
    var ids = elements.map(function(element) {
      return element.data.id;
    });
    assert.equal(new Set(ids).size, ids.length);
  });

  it('stacks nodes 20 and 21 on the same timeline when their times land on one x', function() {
    var node20 = elements.find(function(element) {
      return element.data.id === 'node:20';
    });
    var node21 = elements.find(function(element) {
      return element.data.id === 'node:21';
    });
    assert.ok(node20);
    assert.ok(node21);
    assert.equal(typeof node20.position.x, 'number');
    assert.equal(typeof node21.position.x, 'number');
    assert.equal(node20.position.x, node21.position.x);
    assert.notEqual(node20.position.y, node21.position.y);
  });
});
