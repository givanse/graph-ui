var WEIR_BASE = 'https://api.weirapp.io';

function weirError(message, fields) {
  var error = new Error(message);
  if (fields.status !== undefined) {
    error.status = fields.status;
  }
  if (fields.code !== undefined) {
    error.code = fields.code;
  }
  if (fields.retryable !== undefined) {
    error.retryable = fields.retryable;
  }
  if (fields.requestId !== undefined) {
    error.requestId = fields.requestId;
  }
  return error;
}

function resolveApiKey(options) {
  if (options.apiKey) {
    return options.apiKey;
  }
  return process.env.WEIR_API_KEY;
}

function resolveFetch(options) {
  if (options.fetch) {
    return options.fetch;
  }
  return globalThis.fetch;
}

function requestIdFrom(body, response) {
  if (body && body.meta && body.meta.requestId != null) {
    return body.meta.requestId;
  }
  if (response && response.headers && typeof response.headers.get === 'function') {
    var headerId = response.headers.get('x-request-id');
    if (headerId) {
      return headerId;
    }
  }
  return null;
}

function nextCursorFrom(body) {
  if (body && body.meta && body.meta.nextCursor != null) {
    return body.meta.nextCursor;
  }
  return null;
}

function isPostsPage(body) {
  return Boolean(body) && Array.isArray(body.data);
}

async function readBody(response) {
  var text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}

async function requestPosts(url, init, options) {
  var apiKey = resolveApiKey(options);
  if (!apiKey) {
    throw weirError('Missing WEIR_API_KEY', {
      code: 'missing_api_key'
    });
  }

  var fetchFn = resolveFetch(options);
  var headers = {
    Authorization: 'Bearer ' + apiKey
  };
  if (init.body) {
    headers['Content-Type'] = 'application/json';
  }

  var response = await fetchFn(url, {
    method: init.method,
    headers: headers,
    body: init.body
  });
  var body = await readBody(response);
  var requestId = requestIdFrom(body, response);

  if (!response.ok) {
    var payload = body && body.error ? body.error : {};
    var retryable = payload.retryable;
    if (retryable === undefined && response.status === 402) {
      retryable = false;
    }
    throw weirError(payload.message || 'Weir request failed', {
      status: response.status,
      code: payload.code,
      retryable: retryable,
      requestId: requestId === null ? undefined : requestId
    });
  }

  if (!isPostsPage(body)) {
    throw weirError('Weir response is not a posts page', {
      status: response.status,
      requestId: requestId === null ? undefined : requestId
    });
  }

  return {
    posts: body.data,
    nextCursor: nextCursorFrom(body),
    requestId: requestId
  };
}

export async function loadUserPosts(user, options) {
  options = options || {};
  var params = new URLSearchParams();
  if (options.limit !== undefined) {
    params.set('limit', String(options.limit));
  }
  if (options.cursor !== undefined) {
    params.set('cursor', options.cursor);
  }
  var url = WEIR_BASE + '/v1/x/users/' + encodeURIComponent(user) + '/posts';
  var query = params.toString();
  if (query) {
    url += '?' + query;
  }
  return requestPosts(url, { method: 'GET' }, options);
}

export async function searchPosts(query, options) {
  options = options || {};
  var payload = { query: query };
  if (options.limit !== undefined) {
    payload.limit = options.limit;
  }
  if (options.cursor !== undefined) {
    payload.cursor = options.cursor;
  }
  return requestPosts(WEIR_BASE + '/v1/x/search', {
    method: 'POST',
    body: JSON.stringify(payload)
  }, options);
}
