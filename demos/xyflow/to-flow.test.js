import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { toFlow } from './to-flow.js';
import {
  fullViewport,
  plotMetrics,
  scaleViewport,
  timestampValue,
  xAtTime
} from './time-viewport.js';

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

  it('emits one label node per timeline and event nodes drawn from the dataset', function() {
    var labels = flow.nodes.filter(isLabelNode);
    var events = flow.nodes.filter(isEventNode);
    assert.equal(labels.length, 8);
    assert.ok(events.length > 0);
    assert.ok(events.length < 795);

    timelines.timelines.forEach(function(timeline) {
      var label = nodeById(flow.nodes, 'timeline-label-' + timeline.id);
      assert.ok(label);
      assert.equal(label.data.label, timeline.label);
      assert.equal(label.data.color, timeline.style.color);
      assert.equal(label.draggable, false);

      timeline.nodes.forEach(function(node) {
        var eventNode = nodeById(flow.nodes, node.id);
        if (!eventNode) {
          return;
        }
        assert.equal(eventNode.data.label, node.label);
        assert.equal(eventNode.data.content, node.content);
        assert.equal(eventNode.data.color, timeline.style.color);
        assert.equal(eventNode.data.timestamp, node.timestamp);
        assert.equal(eventNode.data.timelineId, timeline.id);
      });
    });
  });

  it('adds one sequence edge between consecutive visible nodes on each timeline', function() {
    var sequenceEdges = flow.edges.filter(isSequenceEdge);
    var expectedCount = 0;

    timelines.timelines.forEach(function(timeline) {
      var visible = timeline.nodes.filter(function(node) {
        return nodeById(flow.nodes, node.id);
      });
      expectedCount += Math.max(0, visible.length - 1);
      for (var i = 1; i < visible.length; i++) {
        var source = visible[i - 1].id;
        var target = visible[i].id;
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

  it('does not mount a pile of overlapping twitter cards in the default viewport', function() {
    var size = {
      width: 1280,
      height: 800
    };
    var laidOut = toFlow(timelines, {
      viewport: fullViewport(timelines),
      size: size
    });
    var twitter = laidOut.nodes.filter(function(node) {
      return node.type === 'timelineNode' && node.data.timelineId === 'twitter';
    });
    var onScreen = twitter.filter(function(node) {
      return node.position.x + 120 > 0 && node.position.x < size.width;
    });
    assert.ok(onScreen.length < 20);
  });

  it('places nodes 20 and 21 on their shared timestamp x and stacks them apart', function() {
    var size = {
      width: 1280,
      height: 800
    };
    var viewport = fullViewport(timelines);
    var metrics = plotMetrics(size);
    var laidOut = toFlow(timelines, {
      viewport: viewport,
      size: size
    });
    var node20 = nodeById(laidOut.nodes, '20');
    var node21 = nodeById(laidOut.nodes, '21');
    assert.ok(node20);
    assert.ok(node21);
    assert.equal(node20.position.x, xAtTime(viewport, metrics, timestampValue(node20.data.timestamp)) - 60);
    assert.equal(node21.position.x, xAtTime(viewport, metrics, timestampValue(node21.data.timestamp)) - 60);
    assert.equal(node20.position.x, node21.position.x);
    assert.notEqual(node20.position.y, node21.position.y);
  });

  it('keeps a node at the same x when the viewport scales around that node timestamp', function() {
    var size = {
      width: 1280,
      height: 800
    };
    var full = fullViewport(timelines);
    var metrics = plotMetrics(size);
    var beforeFlow = toFlow(timelines, {
      viewport: full,
      size: size
    });
    var node21 = nodeById(beforeFlow.nodes, '21');
    var anchor = timestampValue(node21.data.timestamp);
    var beforeCenter = node21.position.x + 60;
    var zoomed = scaleViewport(full, full, anchor, 2);
    var afterFlow = toFlow(timelines, {
      viewport: zoomed,
      size: size
    });
    var afterNode = nodeById(afterFlow.nodes, '21');
    assert.equal(beforeCenter, xAtTime(full, metrics, anchor));
    assert.equal(afterNode.position.x + 60, beforeCenter);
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
    var zoomed = scaleViewport(full, full, 1000000000, 4);
    var wide = toFlow(timelines, {
      viewport: full,
      size: size
    });
    var narrow = toFlow(timelines, {
      viewport: zoomed,
      size: size
    });
    var wide2 = nodeById(wide.nodes, '2');
    var wide4 = nodeById(wide.nodes, '4');
    var narrow2 = nodeById(narrow.nodes, '2');
    var narrow4 = nodeById(narrow.nodes, '4');
    assert.ok(wide2);
    assert.ok(wide4);
    assert.ok(narrow2);
    assert.ok(narrow4);
    assert.ok(wide4.position.x - wide2.position.x < narrow4.position.x - narrow2.position.x);
    assert.equal(wide2.position.y, narrow2.position.y);
  });
});
