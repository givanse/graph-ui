import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addVertex } from './add-vertex.js';

describe('addVertex', function() {
  it('appends a vertex that links the two node ids', function() {
    var dataset = {
      vertices: [
        {
          id: '1',
          source: '2',
          target: '13'
        }
      ]
    };
    var vertex = addVertex(dataset, '4', '17');
    assert.deepEqual(vertex, {
      id: '2',
      source: '4',
      target: '17'
    });
    assert.equal(dataset.vertices.length, 2);
    assert.deepEqual(dataset.vertices[1], vertex);
  });

  it('creates the vertices list when the dataset has none', function() {
    var dataset = {};
    var vertex = addVertex(dataset, '1', '2');
    assert.deepEqual(dataset.vertices, [vertex]);
    assert.equal(vertex.id, '1');
  });

  it('rejects a missing endpoint or a link from a node to itself', function() {
    var dataset = {
      vertices: []
    };
    assert.equal(addVertex(dataset, '1', '1'), null);
    assert.equal(addVertex(dataset, '', '2'), null);
    assert.equal(addVertex(dataset, '1', ''), null);
    assert.equal(addVertex(dataset, null, '2'), null);
    assert.equal(dataset.vertices.length, 0);
  });
});
