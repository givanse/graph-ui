# @graph-ui/twitter

Read-only Twitter posts from Weir.

Set `WEIR_API_KEY`, or pass `apiKey` in options.

```js
import { loadUserPosts, searchPosts } from '@graph-ui/twitter';

var userPage = await loadUserPosts('NASA', { limit: 5 });
var searchPage = await searchPosts('from:NASA', { limit: 10 });
```

Each call returns `{ posts, nextCursor, requestId }`. Pass `nextCursor` back as `cursor` to load the next page.
