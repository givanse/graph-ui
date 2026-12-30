import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  timestampFromCreatedAt,
  nodeFromPost,
  withTwitterPosts,
  withSavedTwitterPosts
} from './index.js';

var TIMESTAMP_PATTERN = /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/;

function sampleDataset() {
  return {
    timelines: [
      {
        id: '1',
        label: 'timeline 1',
        style: { color: '#4C6FFF' },
        nodes: [
          {
            id: '1',
            timestamp: '0',
            label: 'the big bang',
            content: 'origin',
            thumbnail: 'https://placehold.co/50x50'
          }
        ]
      },
      {
        id: 'twitter',
        label: 'twitter',
        style: { color: '#1DA1F2' },
        nodes: []
      }
    ],
    vertices: []
  };
}

function sampleDump() {
  return {
    user: 'gaston_this_is',
    posts: [
      {
        id: 'later',
        text: 'later post that is definitely longer than fifty characters for the label',
        url: 'https://x.com/gaston_this_is/status/later',
        createdAt: '2026-12-25T07:08:37.000Z'
      },
      {
        id: 'early',
        text: 'early',
        url: 'https://x.com/gaston_this_is/status/early',
        createdAt: '2016-07-31T01:52:36.000Z'
      },
      {
        id: 'tie-a',
        text: 'tie a',
        url: 'https://x.com/gaston_this_is/status/tie-a',
        createdAt: '2020-01-01T00:00:00.000Z'
      },
      {
        id: 'tie-b',
        text: 'tie b',
        url: 'https://x.com/gaston_this_is/status/tie-b',
        createdAt: '2020-01-01T00:00:00.000Z'
      },
      {
        id: 'early',
        text: 'duplicate early should be skipped',
        url: 'https://x.com/gaston_this_is/status/early-dup',
        createdAt: '2016-07-31T01:52:36.000Z'
      }
    ]
  };
}

describe('timestampFromCreatedAt', function() {
  it('converts an ISO instant to a Big Bang year decimal string', function() {
    var createdAt = '1970-01-01T00:00:00.000Z';
    var timestamp = timestampFromCreatedAt(createdAt);
    assert.equal(timestamp, '13786999943.005173');
    assert.equal(TIMESTAMP_PATTERN.test(timestamp), true);
    assert.equal(/e/i.test(timestamp), false);
  });

  it('maps a later instant to a larger year string', function() {
    var earlier = timestampFromCreatedAt('2016-07-31T01:52:36.000Z');
    var later = timestampFromCreatedAt('2026-12-25T07:08:37.000Z');
    assert.equal(earlier, '13786999989.5854');
    assert.equal(later, '13786999999.987309');
    assert.ok(Number(later) > Number(earlier));
    assert.equal(TIMESTAMP_PATTERN.test(earlier), true);
    assert.equal(TIMESTAMP_PATTERN.test(later), true);
  });
});

describe('nodeFromPost', function() {
  it('maps post fields onto a timeline node and keeps a 50-character label', function() {
    var post = {
      id: 'later',
      text: 'later post that is definitely longer than fifty characters for the label',
      url: 'https://x.com/gaston_this_is/status/later',
      createdAt: '2026-12-25T07:08:37.000Z'
    };
    var node = nodeFromPost(post);
    assert.deepEqual(node, {
      id: 'later',
      timestamp: '13786999999.987309',
      label: post.text.slice(0, 50),
      content: post.text,
      thumbnail: 'https://placehold.co/50x50',
      url: post.url
    });
    assert.equal(node.label.length, 50);
    assert.equal(node.content.length > 50, true);
  });

  it('uses the full text as the label when it is 50 characters or shorter', function() {
    var post = {
      id: 'early',
      text: 'early',
      url: 'https://x.com/gaston_this_is/status/early',
      createdAt: '2016-07-31T01:52:36.000Z'
    };
    var node = nodeFromPost(post);
    assert.equal(node.label, 'early');
    assert.equal(node.url, post.url);
  });
});

describe('withTwitterPosts', function() {
  it('returns unique twitter nodes sorted by timestamp and leaves the input unchanged', function() {
    var dataset = sampleDataset();
    var postsDump = sampleDump();
    var datasetBefore = JSON.stringify(dataset);
    var dumpBefore = JSON.stringify(postsDump);

    var hydrated = withTwitterPosts(dataset, postsDump);
    var twitter = hydrated.timelines.find(function(timeline) {
      return timeline.id === 'twitter';
    });

    assert.equal(JSON.stringify(dataset), datasetBefore);
    assert.equal(JSON.stringify(postsDump), dumpBefore);
    assert.notEqual(hydrated, dataset);
    assert.equal(hydrated.timelines[0], dataset.timelines[0]);
    assert.deepEqual(twitter.nodes.map(function(node) {
      return node.id;
    }), ['early', 'tie-a', 'tie-b', 'later']);
    assert.equal(twitter.nodes[0].content, 'early');
    assert.equal(twitter.nodes[0].url, 'https://x.com/gaston_this_is/status/early');
    twitter.nodes.forEach(function(node, index) {
      assert.equal(node.thumbnail, 'https://placehold.co/50x50');
      assert.equal(typeof node.url, 'string');
      assert.ok(node.url.length > 0);
      if (index > 0) {
        assert.ok(Number(node.timestamp) >= Number(twitter.nodes[index - 1].timestamp));
      }
    });
    assert.equal(hydrated.timelines[0].nodes[0].id, '1');
  });
});

describe('withSavedTwitterPosts', function() {
  it('fills the twitter timeline from the saved posts dump', function() {
    var hydrated = withSavedTwitterPosts(sampleDataset());
    var twitter = hydrated.timelines.find(function(timeline) {
      return timeline.id === 'twitter';
    });
    var ids = new Set();
    assert.equal(twitter.nodes.length, 774);
    twitter.nodes.forEach(function(node, index) {
      assert.equal(ids.has(node.id), false);
      ids.add(node.id);
      assert.equal(typeof node.url, 'string');
      if (index > 0) {
        assert.ok(Number(node.timestamp) >= Number(twitter.nodes[index - 1].timestamp));
      }
    });
    assert.equal(ids.has('1390917348329017348'), true);
  });
});
