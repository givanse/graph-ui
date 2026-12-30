import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { toJointCells } from './to-cells.js';

function isLabel(cell) {
  return Boolean(cell.id && cell.id.indexOf('label:') === 0);
}

function isNode(cell) {
  return Boolean(cell.id && cell.id.indexOf('node:') === 0);
}

function isSequenceLink(cell) {
  return Boolean(cell.id && cell.id.indexOf('seq:') === 0);
}

function isVertexLink(cell) {
  return Boolean(cell.id && cell.id.indexOf('vertex:') === 0);
}

function endpointId(end) {
  if (typeof end === 'string') {
    return end;
  }
  return end.id;
}

describe('toJointCells', function() {
  var mapped = toJointCells(timelines);
  var cells = mapped.cells;

  it('returns JointJS graph JSON with one label per timeline and one element per node', function() {
    assert.ok(Array.isArray(cells));
    var labels = cells.filter(isLabel);
    var nodes = cells.filter(isNode);
    assert.equal(labels.length, 8);
    assert.equal(nodes.length, 795);
    labels.forEach(function(label) {
      assert.equal(label.type, 'standard.Rectangle');
      assert.equal(typeof label.attrs.label.text, 'string');
    });
    nodes.forEach(function(node) {
      assert.equal(node.type, 'standard.Rectangle');
      assert.equal(typeof node.attrs.label.text, 'string');
      assert.ok(node.attrs.label.text.length > 0);
    });
  });

  it('keeps node metadata and timeline colors on the mapped cells', function() {
    timelines.timelines.forEach(function(timeline) {
      var label = cells.find(function(cell) {
        return cell.id === 'label:' + timeline.id;
      });
      assert.ok(label);
      assert.equal(label.attrs.label.text, timeline.label);
      assert.equal(label.attrs.spawn, undefined);
      assert.equal(label.attrs.root.magnet, false);
      timeline.nodes.forEach(function(node) {
        var cell = cells.find(function(item) {
          return item.id === 'node:' + node.id;
        });
        assert.ok(cell);
        assert.equal(cell.attrs.label.text, node.label);
        assert.equal(cell.timestamp, node.timestamp);
        assert.equal(cell.content, node.content);
        assert.equal(cell.timelineId, timeline.id);
        assert.equal(cell.nodeId, node.id);
        var usesColor = cell.attrs.body.fill === timeline.style.color || cell.attrs.body.stroke === timeline.style.color;
        assert.equal(usesColor, true);
        assert.equal(cell.attrs.body.magnet, 'passive');
        assert.equal(cell.attrs.spawn.magnet, true);
        assert.equal(cell.attrs.spawn.ariaLabel, 'Spawn vertex from ' + node.label);
        assert.equal(cell.markup.some(function(item) {
          return item.selector === 'spawn';
        }), true);
      });
    });
  });

  it('adds sequence links between consecutive nodes and none for a one-node timeline', function() {
    var sequenceLinks = cells.filter(isSequenceLink);
    var expectedCount = 0;
    timelines.timelines.forEach(function(timeline) {
      if (timeline.nodes.length > 1) {
        expectedCount += timeline.nodes.length - 1;
      }
      for (var i = 1; i < timeline.nodes.length; i++) {
        var fromId = timeline.nodes[i - 1].id;
        var toId = timeline.nodes[i].id;
        var link = cells.find(function(cell) {
          return cell.id === 'seq:' + timeline.id + ':' + fromId + ':' + toId;
        });
        assert.ok(link);
        assert.equal(link.type, 'standard.Link');
        assert.equal(endpointId(link.source), 'node:' + fromId);
        assert.equal(endpointId(link.target), 'node:' + toId);
      }
    });
    assert.equal(sequenceLinks.length, expectedCount);
    var oneNodeTimeline = timelines.timelines.find(function(timeline) {
      return timeline.nodes.length === 1;
    });
    assert.ok(oneNodeTimeline);
    var loneSequence = sequenceLinks.filter(function(link) {
      return link.id.indexOf('seq:' + oneNodeTimeline.id + ':') === 0;
    });
    assert.equal(loneSequence.length, 0);
  });

  it('adds one vertex link per dataset vertex with prefixed endpoints', function() {
    var vertexLinks = cells.filter(isVertexLink);
    assert.equal(vertexLinks.length, 5);
    timelines.vertices.forEach(function(vertex) {
      var link = cells.find(function(cell) {
        return cell.id === 'vertex:' + vertex.id;
      });
      assert.ok(link);
      assert.equal(link.type, 'standard.Link');
      assert.equal(endpointId(link.source), 'node:' + vertex.source);
      assert.equal(endpointId(link.target), 'node:' + vertex.target);
    });
  });

  it('gives every cell a unique id', function() {
    var ids = cells.map(function(cell) {
      return cell.id;
    });
    assert.equal(new Set(ids).size, ids.length);
  });

  it('stacks nodes 20 and 21 on the same timeline when their timestamps collapse to one x', function() {
    var node20 = cells.find(function(cell) {
      return cell.id === 'node:20';
    });
    var node21 = cells.find(function(cell) {
      return cell.id === 'node:21';
    });
    assert.ok(node20);
    assert.ok(node21);
    assert.equal(typeof node20.position.x, 'number');
    assert.equal(typeof node21.position.x, 'number');
    assert.equal(node20.position.x, node21.position.x);
    assert.notEqual(node20.position.y, node21.position.y);
    assert.equal(node20.timelineId, node21.timelineId);
  });

  it('places each timeline label to the left of that row of nodes', function() {
    timelines.timelines.forEach(function(timeline) {
      var label = cells.find(function(cell) {
        return cell.id === 'label:' + timeline.id;
      });
      timeline.nodes.forEach(function(node) {
        var cell = cells.find(function(item) {
          return item.id === 'node:' + node.id;
        });
        assert.ok(label.position.x < cell.position.x);
        assert.ok(Math.abs(label.position.y - cell.position.y) <= 16);
      });
    });
  });

  it('places later timestamps to the right of earlier timestamps', function() {
    var node1 = cells.find(function(cell) {
      return cell.id === 'node:1';
    });
    var node2 = cells.find(function(cell) {
      return cell.id === 'node:2';
    });
    var node5 = cells.find(function(cell) {
      return cell.id === 'node:5';
    });
    assert.ok(node1.position.x < node2.position.x);
    assert.ok(node2.position.x < node5.position.x);
  });
});
