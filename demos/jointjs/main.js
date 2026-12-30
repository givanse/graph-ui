import { dia, shapes } from '@joint/core';
import { timelines } from '@graph-ui/data';
import { toJointCells } from './to-cells.js';
import './style.css';

var app = document.getElementById('app');
var graph = new dia.Graph({}, {
  cellNamespace: shapes
});
var paper = new dia.Paper({
  el: app,
  model: graph,
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
  cellViewNamespace: shapes,
  async: true,
  background: {
    color: '#f4f5f7'
  }
});

graph.fromJSON(toJointCells(timelines));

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

function fitPaper() {
  paper.setDimensions(document.documentElement.clientWidth, document.documentElement.clientHeight);
  paper.transformToFitContent({
    padding: 20,
    useModelGeometry: true
  });
}

fitPaper();

window.addEventListener('resize', function() {
  fitPaper();
});
