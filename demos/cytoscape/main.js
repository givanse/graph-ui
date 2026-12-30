import cytoscape from 'cytoscape';
import { timelines } from '@graph-ui/data';
import { toCytoscapeElements } from './to-elements.js';
import './style.css';

var cy = cytoscape({
  container: document.getElementById('app'),
  elements: toCytoscapeElements(timelines),
  layout: {
    name: 'preset'
  },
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

cy.fit();

var tooltip = document.createElement('div');
tooltip.className = 'tooltip';
document.body.appendChild(tooltip);

function hideTooltip() {
  tooltip.style.display = 'none';
}

function showTooltip(event) {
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

cy.on('mouseover', 'node', showTooltip);
cy.on('mousemove', 'node', showTooltip);
cy.on('mouseout', 'node', hideTooltip);

window.addEventListener('resize', function() {
  cy.resize();
  cy.fit();
});
