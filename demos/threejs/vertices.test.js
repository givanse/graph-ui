import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addVertex, nextVertexId } from './vertices.js';

function sampleDataset() {
  return {
    timelines: [
      {
        id: '1',
        nodes: [
          { id: '1' },
          { id: '2' }
        ]
      },
      {
        id: '2',
        nodes: [
          { id: '3' }
        ]
      }
    ],
    vertices: [
      { id: '1', source: '1', target: '3' }
    ]
  };
}

describe('threejs vertices', function() {
  it('picks the next numeric vertex id', function() {
    assert.equal(nextVertexId([]), '1');
    assert.equal(nextVertexId([{ id: '1' }, { id: '5' }, { id: '2' }]), '6');
  });

  it('saves a vertex that links two existing nodes', function() {
    var dataset = sampleDataset();
    var vertex = addVertex(dataset, '2', '3');
    assert.deepEqual(vertex, { id: '2', source: '2', target: '3' });
    assert.equal(dataset.vertices.length, 2);
    assert.deepEqual(dataset.vertices[1], vertex);
  });

  it('does not save a vertex from a node to itself', function() {
    var dataset = sampleDataset();
    assert.equal(addVertex(dataset, '2', '2'), null);
    assert.equal(dataset.vertices.length, 1);
  });

  it('does not save a vertex that names a missing node', function() {
    var dataset = sampleDataset();
    assert.equal(addVertex(dataset, '2', 'missing'), null);
    assert.equal(addVertex(dataset, 'missing', '2'), null);
    assert.equal(dataset.vertices.length, 1);
  });
});
