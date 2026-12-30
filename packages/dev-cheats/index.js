import savedPostsDump from '../../data/gaston_this_is.posts.json' with { type: 'json' };

var BIG_BANG_UNIX_EPOCH_YEARS = 13786999943.005173;
var SECONDS_PER_YEAR = 365.2425 * 24 * 3600;
var THUMBNAIL = 'https://placehold.co/50x50';
var LABEL_MAX = 50;

export function timestampFromCreatedAt(createdAt) {
  var years = BIG_BANG_UNIX_EPOCH_YEARS + (Date.parse(createdAt) / 1000) / SECONDS_PER_YEAR;
  return String(years);
}

export function nodeFromPost(post) {
  return {
    id: post.id,
    timestamp: timestampFromCreatedAt(post.createdAt),
    label: post.text.slice(0, LABEL_MAX),
    content: post.text,
    thumbnail: THUMBNAIL,
    url: post.url
  };
}

function uniquePosts(posts) {
  var seen = new Set();
  var unique = [];
  posts.forEach(function(post) {
    if (seen.has(post.id)) {
      return;
    }
    seen.add(post.id);
    unique.push(post);
  });
  return unique;
}

function nodesFromPosts(posts) {
  var indexed = uniquePosts(posts).map(function(post, index) {
    return {
      node: nodeFromPost(post),
      index: index
    };
  });
  indexed.sort(function(left, right) {
    var delta = Number(left.node.timestamp) - Number(right.node.timestamp);
    if (delta !== 0) {
      return delta;
    }
    return left.index - right.index;
  });
  return indexed.map(function(entry) {
    return entry.node;
  });
}

export function withTwitterPosts(dataset, postsDump) {
  var nodes = nodesFromPosts(postsDump.posts);
  return Object.assign({}, dataset, {
    timelines: dataset.timelines.map(function(timeline) {
      if (timeline.id !== 'twitter') {
        return timeline;
      }
      return Object.assign({}, timeline, {
        nodes: nodes
      });
    })
  });
}

export function withSavedTwitterPosts(dataset) {
  return withTwitterPosts(dataset, savedPostsDump);
}
