import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { timelines } from '@graph-ui/data';
import { addVertex, cloneGraphData, nextVertexId } from './vertices.js';

describe('cloneGraphData', function() {
  it('copies vertices so later saves do not mutate the shared dataset', function() {
    var graphData = cloneGraphData(timelines);
    var originalCount = timelines.vertices.length;
    graphData.vertices.push({
      id: 'temp',
      source: '1',
      target: '2'
    });
    assert.equal(timelines.vertices.length, originalCount);
    assert.equal(graphData.vertices.length, originalCount + 1);
    assert.notEqual(graphData.vertices[0], timelines.vertices[0]);
  });
});

describe('nextVertexId', function() {
  it('returns the next numeric id after the current maximum', function() {
    assert.equal(nextVertexId(timelines.vertices), '6');
    assert.equal(nextVertexId([]), '1');
  });
});

describe('addVertex', function() {
  it('saves a vertex that links two different nodes', function() {
    var graphData = cloneGraphData(timelines);
    var vertex = addVertex(graphData, '1', '3');
    assert.ok(vertex);
    assert.equal(vertex.id, '6');
    assert.equal(vertex.source, '1');
    assert.equal(vertex.target, '3');
    assert.equal(graphData.vertices.length, timelines.vertices.length + 1);
    assert.equal(graphData.vertices[graphData.vertices.length - 1], vertex);
  });

  it('does not save a vertex when the drop is missing or on the same node', function() {
    var graphData = cloneGraphData(timelines);
    assert.equal(addVertex(graphData, '1', '1'), null);
    assert.equal(addVertex(graphData, '1', ''), null);
    assert.equal(addVertex(graphData, '', '2'), null);
    assert.equal(graphData.vertices.length, timelines.vertices.length);
  });
});
