import rawTimelines from '../../data/timelines.json' with { type: 'json' };
import { withSavedTwitterPosts } from '@graph-ui/dev-cheats';

var timelines = withSavedTwitterPosts(rawTimelines);

export { timelines };
export default timelines;

export function nodeById(id) {
  for (var i = 0; i < timelines.timelines.length; i++) {
    var node = timelines.timelines[i].nodes.find(function(item) {
      return item.id === id;
    });
    if (node) {
      return node;
    }
  }
}

export function verticesForNode(id) {
  return timelines.vertices.filter(function(vertex) {
    return vertex.source === id || vertex.target === id;
  });
}
