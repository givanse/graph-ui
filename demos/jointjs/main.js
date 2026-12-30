import { dia, shapes } from '@joint/core';
import { timelines } from '@graph-ui/data';
import { addVertex } from './add-vertex.js';
import { layoutTimelines } from './layout.js';
import { toJointCells } from './to-cells.js';
import {
  axisTicks,
  fitViewport,
  formatTick,
  panViewport,
  timeAtX,
  viewportSpan,
  wheelScaleFactor,
  xAtTime,
  zoomViewport
} from './time-viewport.js';
import './style.css';

var VERTEX_COLOR = '#6b7280';
var AXIS_HEIGHT = 44;

var app = document.getElementById('app');
var paperHost = document.getElementById('paper');
var axisHost = document.getElementById('time-axis');
var graph = new dia.Graph({}, {
  cellNamespace: shapes
});
var paper = new dia.Paper({
  el: paperHost,
  model: graph,
  width: document.documentElement.clientWidth,
  height: Math.max(1, document.documentElement.clientHeight - AXIS_HEIGHT),
  cellViewNamespace: shapes,
  async: true,
  background: {
    color: '#f4f5f7'
  },
  linkPinning: false,
  interactive: {
    labelMove: false,
    linkMove: false,
    arrowheadMove: false,
    vertexMove: false
  },
  defaultLink: function() {
    return new shapes.standard.Link({
      attrs: {
        line: {
          stroke: VERTEX_COLOR,
          strokeDasharray: '6 4',
          targetMarker: {
            fill: VERTEX_COLOR,
            stroke: VERTEX_COLOR
          }
        }
      }
    });
  },
  validateConnection: function(cellViewS, magnetS, cellViewT, magnetT, end) {
    var sourceView = cellViewS;
    var targetView = cellViewT;
    if (end === 'source') {
      sourceView = cellViewT;
      targetView = cellViewS;
    }
    if (!sourceView || !targetView) {
      return false;
    }
    var sourceId = sourceView.model.get('nodeId');
    var targetId = targetView.model.get('nodeId');
    return typeof sourceId === 'string' && typeof targetId === 'string' && sourceId !== targetId;
  }
});

var fitted = fitViewport(timelines);
var viewport = {
  t0: fitted.t0,
  t1: fitted.t1
};
var currentLayout = null;
var panSession = null;

function paperSize() {
  return {
    width: paperHost.clientWidth,
    height: paperHost.clientHeight
  };
}

function applyLayout(layout) {
  layout.labels.forEach(function(label) {
    var cell = graph.getCell('label:' + label.id);
    if (!cell) {
      return;
    }
    cell.position(label.x, label.y);
  });
  layout.nodes.forEach(function(node) {
    var cell = graph.getCell('node:' + node.id);
    if (!cell) {
      return;
    }
    cell.position(node.x, node.y);
  });
}

function drawAxis(layout) {
  var width = layout.width;
  var svg = axisHost.querySelector('svg');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    axisHost.appendChild(svg);
  }
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(AXIS_HEIGHT));
  svg.setAttribute('viewBox', '0 0 ' + width + ' ' + AXIS_HEIGHT);
  while (svg.firstChild) {
    svg.removeChild(svg.firstChild);
  }

  var axis = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  axis.setAttribute('class', 'time-axis');

  var baseline = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  baseline.setAttribute('class', 'time-axis-line');
  baseline.setAttribute('x1', String(layout.plotLeft));
  baseline.setAttribute('x2', String(layout.plotRight));
  baseline.setAttribute('y1', '8');
  baseline.setAttribute('y2', '8');
  axis.appendChild(baseline);

  var tickCount = width < 900 ? 4 : 8;
  axisTicks(viewport, tickCount).forEach(function(tick) {
    if (tick < 0) {
      return;
    }
    var x = xAtTime(viewport, tick, layout.plotLeft, layout.plotWidth);
    if (x < layout.plotLeft - 0.5 || x > layout.plotRight + 0.5) {
      return;
    }
    var group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('class', 'time-axis-tick');
    group.setAttribute('transform', 'translate(' + x + ',8)');
    var mark = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    mark.setAttribute('y2', '6');
    var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('y', '20');
    text.setAttribute('text-anchor', 'middle');
    text.textContent = formatTick(tick, viewportSpan(viewport));
    group.appendChild(mark);
    group.appendChild(text);
    axis.appendChild(group);
  });

  svg.appendChild(axis);
}

function render() {
  var size = paperSize();
  paper.setDimensions(size.width, size.height);
  paper.scale(1, 1);
  paper.translate(0, 0);
  currentLayout = layoutTimelines(timelines, size, viewport);
  applyLayout(currentLayout);
  currentLayout.labels.forEach(function(label) {
    var cell = graph.getCell('label:' + label.id);
    if (cell) {
      cell.toFront();
    }
  });
  drawAxis(currentLayout);
}

graph.fromJSON(toJointCells(timelines, layoutTimelines(timelines, paperSize(), viewport)));

var tooltip = document.createElement('div');
tooltip.className = 'tooltip';
tooltip.style.display = 'none';
document.body.appendChild(tooltip);

var hoveredContent = null;

function nodeContent(elementView) {
  var content = elementView.model.get('content');
  if (typeof content !== 'string') {
    return null;
  }
  return content;
}

function placeTooltip(evt) {
  tooltip.style.left = (evt.clientX + 12) + 'px';
  tooltip.style.top = (evt.clientY + 12) + 'px';
}

function showTooltip(evt, content) {
  hoveredContent = content;
  tooltip.textContent = content;
  tooltip.style.display = 'block';
  placeTooltip(evt);
}

function hideTooltip() {
  hoveredContent = null;
  tooltip.style.display = 'none';
}

paper.on('element:mouseenter', function(elementView, evt) {
  var content = nodeContent(elementView);
  if (content === null) {
    return;
  }
  showTooltip(evt, content);
});

paper.on('element:mouseleave', function(elementView) {
  if (nodeContent(elementView) === null) {
    return;
  }
  hideTooltip();
});

paper.el.addEventListener('mousemove', function(evt) {
  if (hoveredContent === null) {
    return;
  }
  placeTooltip(evt);
});

paper.on('element:magnet:pointerdown', function() {
  hideTooltip();
});

paper.on('link:connect', function(linkView) {
  var link = linkView.model;
  if (typeof link.get('vertexId') === 'string') {
    return;
  }
  var sourceCell = graph.getCell(link.source().id);
  var targetCell = graph.getCell(link.target().id);
  if (!sourceCell || !targetCell) {
    link.remove();
    return;
  }
  var vertex = addVertex(timelines, sourceCell.get('nodeId'), targetCell.get('nodeId'));
  if (vertex === null) {
    link.remove();
    return;
  }
  link.set('vertexId', vertex.id);
});

function pointerPlotX(event) {
  var rect = paperHost.getBoundingClientRect();
  return event.clientX - rect.left;
}

app.addEventListener('wheel', function(event) {
  event.preventDefault();
  if (!currentLayout) {
    return;
  }
  var factor = wheelScaleFactor(event);
  var anchorTime = timeAtX(viewport, pointerPlotX(event), currentLayout.plotLeft, currentLayout.plotWidth);
  if (anchorTime < 0) {
    anchorTime = 0;
  }
  viewport = zoomViewport(viewport, fitted, factor, anchorTime);
  render();
}, {
  passive: false
});

function isPanTarget(target) {
  if (!target || !target.closest) {
    return true;
  }
  if (target.closest('[model-id^="node:"]')) {
    return false;
  }
  if (target.closest('.spawn-handle')) {
    return false;
  }
  return true;
}

paperHost.addEventListener('pointerdown', function(event) {
  if (event.button !== 0 || !isPanTarget(event.target)) {
    return;
  }
  hideTooltip();
  panSession = {
    lastX: event.clientX
  };
  paperHost.classList.add('is-panning');
});

window.addEventListener('pointermove', function(event) {
  if (!panSession || !currentLayout) {
    return;
  }
  var dx = event.clientX - panSession.lastX;
  panSession.lastX = event.clientX;
  var deltaTime = -(dx / currentLayout.plotWidth) * viewportSpan(viewport);
  viewport = panViewport(viewport, fitted, deltaTime);
  render();
});

window.addEventListener('pointerup', function() {
  panSession = null;
  paperHost.classList.remove('is-panning');
});

render();

window.addEventListener('resize', function() {
  render();
});
