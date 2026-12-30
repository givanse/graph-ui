import * as d3 from 'd3';
import { timelines } from '@graph-ui/data';
import { layoutTimelines } from './layout.js';
import './style.css';

var app = document.getElementById('app');
var svg = d3.select(app)
  .append('svg');
var graph = svg.append('g').attr('class', 'graph');
var tooltip = d3.select(document.body)
  .append('div')
  .attr('class', 'tooltip')
  .style('display', 'none');
var currentTransform = d3.zoomIdentity;
var zoom = d3.zoom()
  .scaleExtent([1, 80])
  .on('zoom', function(event) {
    currentTransform = event.transform;
    draw(currentTransform);
  });

svg.call(zoom);

function size() {
  return {
    width: app.clientWidth,
    height: app.clientHeight
  };
}

function curvePath(link) {
  var midX = (link.x1 + link.x2) / 2;
  var midY = (link.y1 + link.y2) / 2;
  var lift = Math.max(24, Math.abs(link.x2 - link.x1) * 0.12);
  if (link.y1 === link.y2) {
    midY = midY - lift;
  } else if (link.y2 > link.y1) {
    midY = midY + lift * 0.35;
  } else {
    midY = midY - lift * 0.35;
  }
  return 'M' + link.x1 + ',' + link.y1 + ' Q' + midX + ',' + midY + ' ' + link.x2 + ',' + link.y2;
}

function showTooltip(event, point) {
  tooltip
    .style('display', 'block')
    .style('left', (event.clientX + 12) + 'px')
    .style('top', (event.clientY + 12) + 'px')
    .html('');
  tooltip.append('div').attr('class', 'tooltip-label').text(point.label);
  tooltip.append('div').text(point.timestamp);
  tooltip.append('div').text(point.content);
}

function hideTooltip() {
  tooltip.style('display', 'none');
}

function timeTransform(transform) {
  return d3.zoomIdentity.translate(transform.x, 0).scale(transform.k);
}

function projectX(transform, x) {
  return timeTransform(transform).applyX(x);
}

function projectY(transform, y) {
  return y;
}

function draw(transform) {
  var viewport = size();
  var layout = layoutTimelines(timelines, viewport);
  var points = Object.keys(layout.points).map(function(id) {
    var point = layout.points[id];
    return {
      id: point.id,
      x: projectX(transform, point.x),
      y: projectY(transform, point.y),
      label: point.label,
      content: point.content,
      timestamp: point.timestamp,
      color: point.color,
      timelineId: point.timelineId,
      stackOffset: point.stackOffset
    };
  });
  var links = layout.links.map(function(link) {
    return {
      id: link.id,
      source: link.source,
      target: link.target,
      x1: projectX(transform, link.x1),
      y1: projectY(transform, link.y1),
      x2: projectX(transform, link.x2),
      y2: projectY(transform, link.y2)
    };
  });
  var x = d3.scaleLinear()
    .domain(layout.xDomain)
    .range(layout.xRange);
  var plotTop = 0;
  var plotHeight = layout.axisY;
  var plotLeft = layout.margin.left;
  var plotWidth = Math.max(1, viewport.width - layout.margin.left - layout.margin.right);

  svg
    .attr('width', viewport.width)
    .attr('height', viewport.height);

  graph.selectAll('*').remove();

  graph.append('defs')
    .append('clipPath')
    .attr('id', 'plot-clip')
    .append('rect')
    .attr('x', plotLeft)
    .attr('y', plotTop)
    .attr('width', plotWidth)
    .attr('height', plotHeight);

  graph.append('g')
    .attr('class', 'axis')
    .attr('transform', 'translate(0,' + layout.axisY + ')')
    .call(d3.axisBottom(timeTransform(transform).rescaleX(x)).ticks(viewport.width < 720 ? 4 : 8));

  var track = graph.selectAll('.track')
    .data(layout.tracks)
    .enter()
    .append('g')
    .attr('class', 'track')
    .attr('data-timeline-id', function(item) {
      return item.timelineId;
    });

  var plot = graph.append('g')
    .attr('class', 'plot')
    .attr('clip-path', 'url(#plot-clip)');

  var trackLine = plot.selectAll('.track-line')
    .data(layout.tracks)
    .enter()
    .append('line')
    .attr('class', 'track-line')
    .attr('x1', function(item) {
      var x0 = item.x0;
      if (item.x0 === item.x1) {
        x0 = item.x0 - 10;
      }
      return projectX(transform, x0);
    })
    .attr('x2', function(item) {
      var x1 = item.x1;
      if (item.x0 === item.x1) {
        x1 = item.x1 + 10;
      }
      return projectX(transform, x1);
    })
    .attr('y1', function(item) {
      return projectY(transform, item.y);
    })
    .attr('y2', function(item) {
      return projectY(transform, item.y);
    })
    .attr('stroke', function(item) {
      return item.color;
    })
    .attr('stroke-width', function(item) {
      if (item.strokeWidth) {
        return item.strokeWidth;
      }
      return 2;
    })
    .attr('stroke-dasharray', function(item) {
      if (item.dash) {
        return item.dash;
      }
      return null;
    });

  track.append('text')
    .attr('class', 'timeline-label')
    .attr('x', layout.margin.left - 10)
    .attr('y', function(item) {
      return projectY(transform, item.y);
    })
    .attr('text-anchor', 'end')
    .attr('dominant-baseline', 'middle')
    .text(function(item) {
      return item.label;
    });

  plot.selectAll('.link')
    .data(links)
    .enter()
    .append('path')
    .attr('class', 'link')
    .attr('data-vertex-id', function(item) {
      return item.id;
    })
    .attr('d', curvePath)
    .attr('fill', 'none')
    .attr('stroke', '#888')
    .attr('stroke-width', 1.5);

  var node = plot.selectAll('.node')
    .data(points)
    .enter()
    .append('g')
    .attr('class', 'node')
    .attr('data-node-id', function(item) {
      return item.id;
    })
    .attr('transform', function(item) {
      return 'translate(' + item.x + ',' + item.y + ')';
    });

  node.append('circle')
    .attr('r', 5)
    .attr('fill', function(item) {
      return item.color;
    })
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5);

  if (viewport.width >= 720) {
    node.append('text')
      .attr('class', 'node-label')
      .attr('y', function(item) {
        if (item.stackOffset > 0) {
          return 16;
        }
        return -10;
      })
      .attr('text-anchor', 'middle')
      .text(function(item) {
        return item.label;
      });
  }

  node
    .on('mouseenter', function(event, item) {
      showTooltip(event, item);
    })
    .on('mousemove', function(event, item) {
      showTooltip(event, item);
    })
    .on('mouseleave', hideTooltip)
    .on('click', function(event, item) {
      event.stopPropagation();
      showTooltip(event, item);
    });
}

function render() {
  currentTransform = d3.zoomIdentity;
  svg.call(zoom.transform, d3.zoomIdentity);
}

svg.on('click', hideTooltip);
window.addEventListener('resize', render);
render();
