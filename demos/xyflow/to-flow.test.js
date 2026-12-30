import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { toFlow } from './to-flow.js';
import { fullViewport, scaleViewport } from './time-viewport.js';

function isLabelNode(node) {
  return node.type === 'timelineLabel';
}

function isEventNode(node) {
  return node.type === 'timelineNode';
}

function isSequenceEdge(edge) {
  return edge.data && edge.data.kind === 'sequence';
}

function isVertexEdge(edge) {
  return edge.data && edge.data.kind === 'vertex';
}

function nodeById(nodes, id) {
  return nodes.find(function(node) {
    return node.id === id;
  });
}

describe('toFlow', function() {
  var flow = toFlow(timelines);

  it('emits one label node per timeline and one event node per dataset node', function() {
    var labels = flow.nodes.filter(isLabelNode);
    var events = flow.nodes.filter(isEventNode);
    assert.equal(labels.length, 8);
    assert.equal(events.length, 795);

    timelines.timelines.forEach(function(timeline) {
      var label = nodeById(flow.nodes, 'timeline-label-' + timeline.id);
      assert.ok(label);
      assert.equal(label.data.label, timeline.label);
      assert.equal(label.data.color, timeline.style.color);
      assert.equal(label.draggable, false);

      timeline.nodes.forEach(function(node) {
        var eventNode = nodeById(flow.nodes, node.id);
        assert.ok(eventNode);
        assert.equal(eventNode.data.label, node.label);
        assert.equal(eventNode.data.content, node.content);
        assert.equal(eventNode.data.color, timeline.style.color);
        assert.equal(eventNode.data.timestamp, node.timestamp);
        assert.equal(eventNode.data.timelineId, timeline.id);
      });
    });
  });

  it('adds one sequence edge between consecutive nodes on each timeline', function() {
    var sequenceEdges = flow.edges.filter(isSequenceEdge);
    var expectedCount = 0;

    timelines.timelines.forEach(function(timeline) {
      expectedCount += timeline.nodes.length - 1;
      for (var i = 1; i < timeline.nodes.length; i++) {
        var source = timeline.nodes[i - 1].id;
        var target = timeline.nodes[i].id;
        var edge = flow.edges.find(function(item) {
          return item.id === 'seq-' + timeline.id + '-' + source + '-' + target;
        });
        assert.ok(edge);
        assert.equal(edge.source, source);
        assert.equal(edge.target, target);
        assert.equal(edge.data.kind, 'sequence');
        assert.equal(edge.style.stroke, timeline.style.color);
      }
    });

    assert.equal(sequenceEdges.length, expectedCount);
  });

  it('adds one vertex edge per dataset vertex whose endpoints exist', function() {
    var vertexEdges = flow.edges.filter(isVertexEdge);
    var eventIds = {};
    flow.nodes.filter(isEventNode).forEach(function(node) {
      eventIds[node.id] = true;
    });

    assert.equal(vertexEdges.length, 5);
    timelines.vertices.forEach(function(vertex) {
      var edge = flow.edges.find(function(item) {
        return item.id === 'vertex-' + vertex.id;
      });
      assert.ok(edge);
      assert.equal(edge.source, vertex.source);
      assert.equal(edge.target, vertex.target);
      assert.equal(edge.data.kind, 'vertex');
      assert.equal(eventIds[edge.source], true);
      assert.equal(eventIds[edge.target], true);
    });
  });

  it('places node 1 to the left of node 10', function() {
    var node1 = nodeById(flow.nodes, '1');
    var node10 = nodeById(flow.nodes, '10');
    assert.ok(node1);
    assert.ok(node10);
    assert.ok(node1.position.x < node10.position.x);
  });

  it('keeps nodes 20 and 21 on distinct positions', function() {
    var node20 = nodeById(flow.nodes, '20');
    var node21 = nodeById(flow.nodes, '21');
    assert.ok(node20);
    assert.ok(node21);
    assert.notEqual(node20.position.x, node21.position.x);
    assert.equal(node20.position.y, node21.position.y);
    assert.ok(node20.position.x < node21.position.x);
  });

  it('places timestamp 0 at the start of the time axis mapping', function() {
    var node1 = nodeById(flow.nodes, '1');
    var node11 = nodeById(flow.nodes, '11');
    assert.equal(node1.data.timestamp, '0');
    assert.equal(node11.data.timestamp, '0');
    assert.equal(node1.position.x, node11.position.x);
  });

  it('keeps the first and last timeline-1 nodes inside the default viewport', function() {
    var size = {
      width: 1280,
      height: 800
    };
    var laidOut = toFlow(timelines, {
      viewport: fullViewport(timelines),
      size: size
    });
    var node1 = nodeById(laidOut.nodes, '1');
    var node10 = nodeById(laidOut.nodes, '10');
    assert.ok(node1.position.x >= 0);
    assert.ok(node10.position.x + 120 <= size.width);
  });

  it('lengthens spacing between timed nodes when the viewport zooms in', function() {
    var size = {
      width: 1280,
      height: 800
    };
    var full = fullViewport(timelines);
    var zoomed = scaleViewport(full, full, full.end / 4, 4);
    var wide = toFlow(timelines, {
      viewport: full,
      size: size
    });
    var narrow = toFlow(timelines, {
      viewport: zoomed,
      size: size
    });
    var wide1 = nodeById(wide.nodes, '1');
    var wide2 = nodeById(wide.nodes, '2');
    var narrow1 = nodeById(narrow.nodes, '1');
    var narrow2 = nodeById(narrow.nodes, '2');
    assert.ok(wide2.position.x - wide1.position.x < narrow2.position.x - narrow1.position.x);
    assert.equal(wide1.position.y, narrow1.position.y);
  });
});
