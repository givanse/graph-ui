import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addVertex } from './connect.js';
import { layoutTimelines } from './layout.js';

function fixture() {
  return {
    timelines: [
      {
        id: 't1',
        label: 'timeline 1',
        style: { color: '#4C6FFF' },
        nodes: [
          {
            id: 'a',
            timestamp: '0',
            label: 'node a',
            content: 'content a',
            thumbnail: 'https://placehold.co/50x50'
          },
          {
            id: 'b',
            timestamp: '10',
            label: 'node b',
            content: 'content b',
            thumbnail: 'https://placehold.co/50x50'
          }
        ]
      }
    ],
    vertices: [
      {
        id: '1',
        source: 'a',
        target: 'b'
      }
    ]
  };
}

describe('addVertex', function() {
  it('saves a vertex that links the two nodes', function() {
    var dataset = fixture();
    var vertex = addVertex(dataset, 'b', 'a');
    assert.equal(vertex.id, '2');
    assert.equal(vertex.source, 'b');
    assert.equal(vertex.target, 'a');
    assert.equal(dataset.vertices.length, 2);
    assert.deepEqual(dataset.vertices[1], vertex);
  });

  it('does not save a vertex from a node to itself', function() {
    var dataset = fixture();
    var vertex = addVertex(dataset, 'a', 'a');
    assert.equal(vertex, null);
    assert.equal(dataset.vertices.length, 1);
  });

  it('does not save a vertex when either node is missing', function() {
    var dataset = fixture();
    assert.equal(addVertex(dataset, 'a', 'missing'), null);
    assert.equal(addVertex(dataset, 'missing', 'b'), null);
    assert.equal(dataset.vertices.length, 1);
  });

  it('makes the new vertex visible to layout as a link', function() {
    var dataset = fixture();
    addVertex(dataset, 'b', 'a');
    var layout = layoutTimelines(dataset, { width: 800, height: 400 });
    var added = layout.links.find(function(link) {
      return link.id === '2';
    });
    assert.ok(added);
    assert.equal(added.source, 'b');
    assert.equal(added.target, 'a');
  });
});
