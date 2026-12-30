import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import {
  cloneDataset,
  nextVertexId,
  addVertex,
  vertexEdge,
  eventNodeIdFromElement
} from './link-vertex.js';

describe('cloneDataset', function() {
  it('copies the vertices array so later saves leave the source dataset unchanged', function() {
    var clone = cloneDataset(timelines);
    clone.vertices.push({
      id: '99',
      source: '1',
      target: '2'
    });
    assert.equal(timelines.vertices.length, 5);
    assert.equal(clone.vertices.length, 6);
    assert.equal(clone.timelines, timelines.timelines);
  });
});

describe('nextVertexId', function() {
  it('returns one past the highest numeric vertex id', function() {
    assert.equal(nextVertexId(timelines.vertices), '6');
  });
});

describe('addVertex', function() {
  it('appends a vertex that links the two nodes and leaves the previous dataset unchanged', function() {
    var dataset = cloneDataset(timelines);
    var result = addVertex(dataset, '1', '11');

    assert.equal(result.vertex.id, '6');
    assert.equal(result.vertex.source, '1');
    assert.equal(result.vertex.target, '11');
    assert.equal(result.dataset.vertices.length, 6);
    assert.equal(result.dataset.vertices[5], result.vertex);
    assert.equal(dataset.vertices.length, 5);
  });

  it('rejects a link from a node to itself', function() {
    var dataset = cloneDataset(timelines);
    var result = addVertex(dataset, '1', '1');

    assert.equal(result.vertex, null);
    assert.equal(result.dataset, dataset);
    assert.equal(dataset.vertices.length, 5);
  });
});

describe('vertexEdge', function() {
  it('maps a saved vertex to a dashed edge between the same two nodes', function() {
    var edge = vertexEdge({
      id: '6',
      source: '1',
      target: '11'
    });

    assert.equal(edge.id, 'vertex-6');
    assert.equal(edge.source, '1');
    assert.equal(edge.target, '11');
    assert.equal(edge.data.kind, 'vertex');
    assert.equal(edge.style.strokeDasharray, '6 4');
  });
});

describe('eventNodeIdFromElement', function() {
  it('reads the event node id from the node or a child of the node', function() {
    var node = {
      getAttribute: function(name) {
        if (name === 'data-event-node-id') {
          return '7';
        }
        return null;
      },
      parentElement: null
    };
    var child = {
      getAttribute: function() {
        return null;
      },
      parentElement: node
    };

    assert.equal(eventNodeIdFromElement(child), '7');
    assert.equal(eventNodeIdFromElement(node), '7');
  });

  it('returns null when the element is not inside an event node', function() {
    var pane = {
      getAttribute: function() {
        return null;
      },
      parentElement: null
    };

    assert.equal(eventNodeIdFromElement(pane), null);
  });
});
