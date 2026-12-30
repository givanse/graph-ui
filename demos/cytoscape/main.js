import cytoscape from 'cytoscape';
import { timelines } from '@graph-ui/data';
import { toCytoscapeElements, toVertexElement } from './to-elements.js';
import { addVertex, cloneGraphData } from './vertices.js';
import { layoutTimelines } from './layout.js';
import {
  dataMaxTime,
  fullViewport,
  zoomViewport,
  panViewport,
  axisTicks,
  formatTick,
  timeAtX,
  xAtTime
} from './time-viewport.js';
import './style.css';

var graphData = cloneGraphData(timelines);
var spawnSession = null;
var panSession = null;
var maxTime = dataMaxTime(graphData);
var viewport = fullViewport(maxTime);
var app = document.getElementById('app');

function size() {
  return {
    width: app.clientWidth,
    height: app.clientHeight
  };
}

function currentLayout() {
  return layoutTimelines(graphData, size(), viewport);
}

var cy = cytoscape({
  container: app,
  elements: toCytoscapeElements(graphData, currentLayout()),
  layout: {
    name: 'preset'
  },
  userZoomingEnabled: false,
  userPanningEnabled: false,
  boxSelectionEnabled: false,
  autoungrabify: true,
  style: [
    {
      selector: 'node',
      style: {
        'background-color': 'data(color)',
        'label': 'data(label)',
        'color': '#1f2933',
        'font-size': 10,
        'text-valign': 'center',
        'text-halign': 'center',
        'width': 28,
        'height': 28
      }
    },
    {
      selector: ':parent',
      style: {
        'background-color': 'data(color)',
        'background-opacity': 0.18,
        'label': 'data(label)',
        'color': '#1f2933',
        'font-size': 12,
        'text-valign': 'top',
        'text-halign': 'center',
        'padding': 16,
        'border-width': 1,
        'border-color': 'data(color)',
        'border-opacity': 0.45
      }
    },
    {
      selector: 'node.ghost',
      style: {
        'width': 1,
        'height': 1,
        'opacity': 0,
        'events': 'no'
      }
    },
    {
      selector: 'edge.sequence',
      style: {
        'width': 2,
        'line-color': 'data(color)',
        'target-arrow-color': 'data(color)',
        'target-arrow-shape': 'triangle',
        'curve-style': 'straight'
      }
    },
    {
      selector: 'edge.vertex',
      style: {
        'width': 2,
        'line-color': '#6b7280',
        'target-arrow-color': '#6b7280',
        'target-arrow-shape': 'triangle',
        'curve-style': 'bezier',
        'line-style': 'dashed'
      }
    }
  ]
});

cy.zoom(1);
cy.pan({
  x: 0,
  y: 0
});

var overlay = document.createElement('div');
overlay.className = 'spawn-overlay';
app.appendChild(overlay);

var axis = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
axis.setAttribute('class', 'time-axis');
app.appendChild(axis);

var tooltip = document.createElement('div');
tooltip.className = 'tooltip';
document.body.appendChild(tooltip);

function hideTooltip() {
  tooltip.style.display = 'none';
}

function showTooltip(event) {
  if (spawnSession) {
    hideTooltip();
    return;
  }
  var node = event.target;
  var content = node.data('content');
  if (!content) {
    hideTooltip();
    return;
  }
  tooltip.replaceChildren();
  var label = document.createElement('div');
  label.className = 'tooltip-label';
  label.textContent = node.data('label');
  tooltip.appendChild(label);
  var timestamp = document.createElement('div');
  timestamp.textContent = node.data('timestamp');
  tooltip.appendChild(timestamp);
  var body = document.createElement('div');
  body.textContent = content;
  tooltip.appendChild(body);
  tooltip.style.display = 'block';
  var pointer = event.originalEvent;
  tooltip.style.left = (pointer.clientX + 12) + 'px';
  tooltip.style.top = (pointer.clientY + 12) + 'px';
}

function childNodes() {
  return cy.nodes().filter(function(node) {
    return Boolean(node.data('nodeId')) && !node.hasClass('ghost');
  });
}

function placeHandles() {
  childNodes().forEach(function(node) {
    var handle = overlay.querySelector('[data-node-id="' + node.data('nodeId') + '"]');
    if (!handle) {
      return;
    }
    var position = node.renderedPosition();
    handle.style.left = (position.x + node.renderedWidth() / 2) + 'px';
    handle.style.top = position.y + 'px';
  });
}

function createHandles() {
  overlay.replaceChildren();
  childNodes().forEach(function(node) {
    var handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'spawn-handle';
    handle.setAttribute('data-node-id', node.data('nodeId'));
    handle.setAttribute('aria-label', 'Spawn vertex from ' + node.data('label'));
    handle.textContent = '+';
    handle.addEventListener('mousedown', function(event) {
      onHandleMouseDown(event, node.data('nodeId'));
    });
    overlay.appendChild(handle);
  });
  placeHandles();
}

function clientToModel(clientX, clientY) {
  var rect = cy.container().getBoundingClientRect();
  var pan = cy.pan();
  var zoom = cy.zoom();
  return {
    x: (clientX - rect.left - pan.x) / zoom,
    y: (clientY - rect.top - pan.y) / zoom
  };
}

function childNodeIdAtClient(clientX, clientY) {
  var pointed = document.elementFromPoint(clientX, clientY);
  if (pointed && pointed.closest) {
    var handle = pointed.closest('.spawn-handle');
    if (handle) {
      return handle.getAttribute('data-node-id');
    }
  }
  var rect = cy.container().getBoundingClientRect();
  var x = clientX - rect.left;
  var y = clientY - rect.top;
  var found = null;
  childNodes().forEach(function(node) {
    var box = node.renderedBoundingBox({
      includeLabels: false
    });
    if (x >= box.x1 && x <= box.x2 && y >= box.y1 && y <= box.y2) {
      found = node.data('nodeId');
    }
  });
  return found;
}

function moveGhost(clientX, clientY) {
  if (!spawnSession) {
    return;
  }
  var ghost = cy.getElementById(spawnSession.ghostNodeId);
  if (ghost.nonempty()) {
    ghost.position(clientToModel(clientX, clientY));
  }
}

function clearSpawnSession() {
  if (!spawnSession) {
    return;
  }
  cy.getElementById(spawnSession.ghostEdgeId).remove();
  cy.getElementById(spawnSession.ghostNodeId).remove();
  spawnSession = null;
  cy.userPanningEnabled(false);
  cy.autoungrabify(true);
}

function onHandleMouseDown(event, sourceId) {
  if (event.button !== 0 || spawnSession) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  hideTooltip();
  var ghostNodeId = 'ghost:vertex';
  var ghostEdgeId = 'ghost:edge';
  var position = clientToModel(event.clientX, event.clientY);
  cy.add({
    group: 'nodes',
    data: {
      id: ghostNodeId
    },
    position: position,
    classes: 'ghost',
    selectable: false
  });
  cy.add({
    group: 'edges',
    data: {
      id: ghostEdgeId,
      source: 'node:' + sourceId,
      target: ghostNodeId
    },
    classes: 'vertex'
  });
  spawnSession = {
    sourceId: sourceId,
    ghostNodeId: ghostNodeId,
    ghostEdgeId: ghostEdgeId
  };
  cy.userPanningEnabled(false);
  cy.autoungrabify(true);
}

function drawAxis(layout) {
  var viewportSize = size();
  axis.setAttribute('width', String(viewportSize.width));
  axis.setAttribute('height', String(viewportSize.height));
  while (axis.firstChild) {
    axis.removeChild(axis.firstChild);
  }
  var group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.setAttribute('class', 'axis');
  group.setAttribute('transform', 'translate(0,' + layout.axisY + ')');
  var domain = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  domain.setAttribute('x1', String(layout.xRange[0]));
  domain.setAttribute('x2', String(layout.xRange[1]));
  domain.setAttribute('y1', '0');
  domain.setAttribute('y2', '0');
  group.appendChild(domain);
  var tickCount = viewportSize.width < 720 ? 4 : 8;
  axisTicks(viewport, tickCount).forEach(function(tick) {
    var x = xAtTime(viewport, tick, layout.xRange);
    if (x < layout.xRange[0] - 0.5 || x > layout.xRange[1] + 0.5) {
      return;
    }
    var tickGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    tickGroup.setAttribute('class', 'tick');
    tickGroup.setAttribute('transform', 'translate(' + x + ',0)');
    var mark = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    mark.setAttribute('y2', '6');
    var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('y', '20');
    label.setAttribute('text-anchor', 'middle');
    label.textContent = formatTick(tick, viewport.end - viewport.start);
    tickGroup.appendChild(mark);
    tickGroup.appendChild(label);
    group.appendChild(tickGroup);
  });
  axis.appendChild(group);
}

function applyLayout() {
  var layout = currentLayout();
  childNodes().forEach(function(node) {
    var point = layout.points[node.data('nodeId')];
    if (!point) {
      return;
    }
    node.position({
      x: point.x,
      y: point.y
    });
  });
  cy.zoom(1);
  cy.pan({
    x: 0,
    y: 0
  });
  drawAxis(layout);
  placeHandles();
}

function onWindowMouseMove(event) {
  moveGhost(event.clientX, event.clientY);
  if (!panSession || spawnSession) {
    return;
  }
  var layout = currentLayout();
  var plotWidth = layout.xRange[1] - layout.xRange[0];
  var span = viewport.end - viewport.start;
  var dx = event.clientX - panSession.clientX;
  var deltaTime = 0;
  if (plotWidth > 0) {
    deltaTime = -(dx / plotWidth) * span;
  }
  viewport = panViewport(viewport, deltaTime, maxTime);
  panSession.clientX = event.clientX;
  applyLayout();
}

function onWindowMouseUp(event) {
  panSession = null;
  app.classList.remove('is-panning');
  if (!spawnSession) {
    return;
  }
  var sourceId = spawnSession.sourceId;
  var targetId = childNodeIdAtClient(event.clientX, event.clientY);
  clearSpawnSession();
  var vertex = addVertex(graphData, sourceId, targetId);
  if (vertex) {
    cy.add(toVertexElement(vertex));
  }
}

function onAppMouseDown(event) {
  if (event.button !== 0 || spawnSession) {
    return;
  }
  if (event.target && event.target.closest && event.target.closest('.spawn-handle')) {
    return;
  }
  panSession = {
    clientX: event.clientX
  };
  app.classList.add('is-panning');
}

function onAppWheel(event) {
  event.preventDefault();
  var layout = currentLayout();
  var rect = app.getBoundingClientRect();
  var x = event.clientX - rect.left;
  var pointerTime = timeAtX(viewport, x, layout.xRange);
  var factor = Math.pow(2, -event.deltaY / 400);
  viewport = zoomViewport(viewport, pointerTime, factor, maxTime);
  applyLayout();
}

createHandles();
applyLayout();

cy.on('mouseover', 'node', showTooltip);
cy.on('mousemove', 'node', showTooltip);
cy.on('mouseout', 'node', hideTooltip);
cy.on('position', 'node', placeHandles);

app.addEventListener('mousedown', onAppMouseDown);
app.addEventListener('wheel', onAppWheel, {
  passive: false
});
window.addEventListener('mousemove', onWindowMouseMove);
window.addEventListener('mouseup', onWindowMouseUp);

window.addEventListener('resize', function() {
  cy.resize();
  applyLayout();
});

window.graphData = graphData;
