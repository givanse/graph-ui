import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadUserPosts, searchPosts } from './index.js';

var SAMPLE_POST = {
  id: '2114801524358406570',
  text: 'hello',
  url: 'https://x.com/NASA/status/2114801524358406570',
  author: { id: '11348282', username: 'NASA', name: 'NASA', verified: true },
  likeCount: 6156,
  retweetCount: 810,
  replyCount: 234,
  viewCount: 1312829,
  createdAt: '2026-10-26T19:29:09.000Z'
};

var savedApiKey = process.env.WEIR_API_KEY;
var savedFetch = globalThis.fetch;

afterEach(function() {
  if (savedApiKey === undefined) {
    delete process.env.WEIR_API_KEY;
  } else {
    process.env.WEIR_API_KEY = savedApiKey;
  }
  globalThis.fetch = savedFetch;
});

function jsonResponse(status, body, headers) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {})
  });
}

function mockFetch(handler) {
  var calls = [];
  var fetch = async function(url, init) {
    calls.push({ url: url, init: init });
    return handler(url, init);
  };
  fetch.calls = calls;
  return fetch;
}

function postsPage(posts, meta) {
  return {
    data: posts,
    meta: meta
  };
}

describe('loadUserPosts', function() {
  it('GETs user posts with auth, limit, and cursor', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([SAMPLE_POST], {
        requestId: 'req_user',
        nextCursor: 'cursor_2'
      }));
    });

    var result = await loadUserPosts('NASA', {
      apiKey: 'test-key',
      fetch: fetch,
      limit: 10,
      cursor: 'cursor_1'
    });

    assert.equal(fetch.calls.length, 1);
    assert.equal(fetch.calls[0].init.method, 'GET');
    assert.equal(
      fetch.calls[0].url,
      'https://api.weirapp.io/v1/x/users/NASA/posts?limit=10&cursor=cursor_1'
    );
    assert.equal(fetch.calls[0].init.headers.Authorization, 'Bearer test-key');
    assert.deepEqual(result.posts, [SAMPLE_POST]);
    assert.equal(result.nextCursor, 'cursor_2');
    assert.equal(result.requestId, 'req_user');
  });

  it('returns an empty page that still has a next cursor', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([], {
        requestId: 'req_empty',
        nextCursor: 'cursor_more'
      }));
    });

    var result = await loadUserPosts('@NASA', {
      apiKey: 'test-key',
      fetch: fetch
    });

    assert.equal(
      fetch.calls[0].url,
      'https://api.weirapp.io/v1/x/users/%40NASA/posts'
    );
    assert.deepEqual(result.posts, []);
    assert.equal(result.nextCursor, 'cursor_more');
    assert.equal(result.requestId, 'req_empty');
  });

  it('reads WEIR_API_KEY when apiKey is omitted', async function() {
    process.env.WEIR_API_KEY = 'env-key';
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([SAMPLE_POST], {
        requestId: 'req_env',
        nextCursor: null
      }));
    });

    var result = await loadUserPosts('NASA', { fetch: fetch });

    assert.equal(fetch.calls[0].init.headers.Authorization, 'Bearer env-key');
    assert.equal(result.nextCursor, null);
  });

  it('uses global fetch when fetch is omitted', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([SAMPLE_POST], {
        requestId: 'req_global',
        nextCursor: null
      }));
    });
    globalThis.fetch = fetch;

    var result = await loadUserPosts('NASA', { apiKey: 'test-key' });

    assert.equal(fetch.calls.length, 1);
    assert.deepEqual(result.posts, [SAMPLE_POST]);
  });
});

describe('searchPosts', function() {
  it('POSTs a search with auth, query, limit, and cursor', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([SAMPLE_POST], {
        requestId: 'req_search',
        nextCursor: 'cursor_s2'
      }));
    });

    var result = await searchPosts('from:NASA', {
      apiKey: 'test-key',
      fetch: fetch,
      limit: 25,
      cursor: 'cursor_s1'
    });

    assert.equal(fetch.calls.length, 1);
    assert.equal(fetch.calls[0].init.method, 'POST');
    assert.equal(fetch.calls[0].url, 'https://api.weirapp.io/v1/x/search');
    assert.equal(fetch.calls[0].init.headers.Authorization, 'Bearer test-key');
    assert.equal(fetch.calls[0].init.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(fetch.calls[0].init.body), {
      query: 'from:NASA',
      limit: 25,
      cursor: 'cursor_s1'
    });
    assert.deepEqual(result.posts, [SAMPLE_POST]);
    assert.equal(result.nextCursor, 'cursor_s2');
    assert.equal(result.requestId, 'req_search');
  });

  it('keeps Weir posts unchanged, including null counts', async function() {
    var post = {
      id: '1',
      text: 'no counts',
      url: 'https://x.com/NASA/status/1',
      author: { id: '11348282', username: 'NASA', name: 'NASA', verified: true },
      likeCount: null,
      retweetCount: null,
      replyCount: null,
      viewCount: null,
      createdAt: '2026-10-26T19:29:09.000Z',
      extraField: 'keep-me'
    };
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([post], {
        requestId: 'req_nulls',
        nextCursor: null
      }));
    });

    var result = await searchPosts('NASA', {
      apiKey: 'test-key',
      fetch: fetch
    });

    assert.deepEqual(result.posts[0], post);
    assert.equal(result.posts[0].likeCount, null);
    assert.equal(result.posts[0].extraField, 'keep-me');
    assert.equal(result.nextCursor, null);
    assert.equal(result.requestId, 'req_nulls');
  });
});

describe('errors', function() {
  it('throws when the API key is missing and does not call fetch', async function() {
    delete process.env.WEIR_API_KEY;
    var fetch = mockFetch(function() {
      return jsonResponse(200, postsPage([], { requestId: 'req', nextCursor: null }));
    });

    await assert.rejects(function() {
      return loadUserPosts('NASA', { fetch: fetch });
    }, function(error) {
      assert.equal(error.code, 'missing_api_key');
      return true;
    });
    await assert.rejects(function() {
      return searchPosts('NASA', { fetch: fetch });
    }, function(error) {
      assert.equal(error.code, 'missing_api_key');
      return true;
    });
    assert.equal(fetch.calls.length, 0);
  });

  it('throws a Weir error with status, code, retryable, and requestId', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(401, {
        error: {
          code: 'unauthorized',
          message: 'No Authorization header was sent.',
          retryable: false
        },
        meta: { requestId: '01a2c6f0-c52e-7852-804e-2df5b56a80d2' }
      });
    });

    await assert.rejects(function() {
      return searchPosts('NASA', { apiKey: 'bad-key', fetch: fetch });
    }, function(error) {
      assert.equal(error.status, 401);
      assert.equal(error.code, 'unauthorized');
      assert.equal(error.retryable, false);
      assert.equal(error.requestId, '01a2c6f0-c52e-7852-804e-2df5b56a80d2');
      return true;
    });
    assert.equal(fetch.calls.length, 1);
  });

  it('reads requestId from x-request-id when the body omits it', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(401, {
        error: {
          code: 'unauthorized',
          message: 'No Authorization header was sent.',
          retryable: false
        }
      }, { 'x-request-id': 'header-req' });
    });

    await assert.rejects(function() {
      return searchPosts('NASA', { apiKey: 'bad-key', fetch: fetch });
    }, function(error) {
      assert.equal(error.requestId, 'header-req');
      return true;
    });
  });

  it('does not retry a 402 response', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(402, {
        error: {
          code: 'quota_exceeded',
          message: 'Out of credits.',
          retryable: false
        },
        meta: { requestId: 'req_402' }
      });
    });

    await assert.rejects(function() {
      return loadUserPosts('NASA', { apiKey: 'test-key', fetch: fetch });
    }, function(error) {
      assert.equal(error.status, 402);
      assert.equal(error.code, 'quota_exceeded');
      assert.equal(error.retryable, false);
      assert.equal(error.requestId, 'req_402');
      return true;
    });
    assert.equal(fetch.calls.length, 1);
  });

  it('throws when the success body is not a posts page', async function() {
    var fetch = mockFetch(function() {
      return jsonResponse(200, {
        meta: { requestId: 'req_bad', nextCursor: null }
      });
    });

    await assert.rejects(function() {
      return searchPosts('NASA', { apiKey: 'test-key', fetch: fetch });
    }, function(error) {
      assert.equal(error.status, 200);
      assert.equal(error.requestId, 'req_bad');
      return true;
    });
  });
});
