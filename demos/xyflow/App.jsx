import { useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  useNodesState,
  useEdgesState
} from '@xyflow/react';
import { timelines } from '@graph-ui/data';
import { toFlow } from './to-flow.js';
import {
  cloneDataset,
  addVertex,
  eventNodeIdFromPoint
} from './link-vertex.js';
import {
  clampViewport,
  fullViewport,
  panViewport,
  plotMetrics,
  scaleViewport,
  spanOf,
  timeAtX,
  wheelFactor
} from './time-viewport.js';
import TimelineNode, { SpawnContext } from './TimelineNode.jsx';
import TimelineLabel from './TimelineLabel.jsx';
import TimeAxis from './TimeAxis.jsx';
import '@xyflow/react/style.css';

var nodeTypes = {
  timelineLabel: TimelineLabel,
  timelineNode: TimelineNode
};

var initialDataset = cloneDataset(timelines);
var initialSize = {
  width: 1280,
  height: 800
};
var initialViewport = fullViewport(initialDataset);
var initialFlow = toFlow(initialDataset, {
  viewport: initialViewport,
  size: initialSize
});

function sourceCenter(sourceId) {
  var node = document.querySelector('[data-event-node-id="' + sourceId + '"]');
  if (!node) {
    return null;
  }
  var rect = node.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
}

function DraftVertex(props) {
  var start = sourceCenter(props.sourceId);
  if (!start) {
    return null;
  }
  return (
    <svg className="draft-vertex-overlay">
      <line
        x1={start.x}
        y1={start.y}
        x2={props.pointer.x}
        y2={props.pointer.y}
      />
    </svg>
  );
}

function readSize(element) {
  if (!element) {
    return initialSize;
  }
  return {
    width: Math.max(1, element.clientWidth),
    height: Math.max(1, element.clientHeight)
  };
}

export default function App() {
  var datasetState = useState(initialDataset);
  var dataset = datasetState[0];
  var setDataset = datasetState[1];
  var viewportState = useState(initialViewport);
  var viewport = viewportState[0];
  var setViewport = viewportState[1];
  var sizeState = useState(initialSize);
  var size = sizeState[0];
  var setSize = sizeState[1];
  var nodesState = useNodesState(initialFlow.nodes);
  var edgesState = useEdgesState(initialFlow.edges);
  var nodes = nodesState[0];
  var edges = edgesState[0];
  var setNodes = nodesState[1];
  var setEdges = edgesState[1];
  var onNodesChange = nodesState[2];
  var onEdgesChange = edgesState[2];
  var sessionState = useState({
    phase: 'idle'
  });
  var session = sessionState[0];
  var setSession = sessionState[1];
  var sessionRef = useRef(session);
  var datasetRef = useRef(dataset);
  var viewportRef = useRef(viewport);
  var sizeRef = useRef(size);
  var fullRef = useRef(fullViewport(dataset));
  var panRef = useRef(null);
  var appRef = useRef(null);
  sessionRef.current = session;
  datasetRef.current = dataset;
  viewportRef.current = viewport;
  sizeRef.current = size;
  fullRef.current = fullViewport(dataset);

  function onSpawnPointerDown(sourceId, event) {
    setSession({
      phase: 'dragging',
      sourceId: sourceId,
      pointer: {
        x: event.clientX,
        y: event.clientY
      }
    });
  }

  useEffect(function() {
    var flow = toFlow(dataset, {
      viewport: viewport,
      size: size
    });
    setNodes(function(currentNodes) {
      var previousById = {};
      currentNodes.forEach(function(node) {
        previousById[node.id] = node;
      });
      return flow.nodes.map(function(node) {
        var previous = previousById[node.id];
        if (!previous || !previous.measured) {
          return node;
        }
        return Object.assign({}, node, {
          measured: previous.measured
        });
      });
    });
    setEdges(flow.edges);
  }, [dataset, viewport, size, setNodes, setEdges]);

  useEffect(function() {
    var element = appRef.current;
    if (!element) {
      return;
    }

    function syncSize() {
      setSize(readSize(element));
    }

    syncSize();
    window.addEventListener('resize', syncSize);
    return function() {
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  useEffect(function() {
    var element = appRef.current;
    if (!element) {
      return;
    }

    function onWheel(event) {
      event.preventDefault();
      var currentSize = sizeRef.current;
      var metrics = plotMetrics(currentSize);
      var rect = element.getBoundingClientRect();
      var x = event.clientX - rect.left;
      var current = viewportRef.current;
      var anchor = timeAtX(current, metrics, x);
      if (anchor < 0) {
        anchor = 0;
      }
      var next = scaleViewport(current, fullRef.current, anchor, wheelFactor(event));
      setViewport(next);
    }

    function onPointerDown(event) {
      if (event.button !== 0) {
        return;
      }
      if (sessionRef.current.phase === 'dragging') {
        return;
      }
      if (event.target.closest && (
        event.target.closest('.timeline-node') ||
        event.target.closest('.timeline-node-spawn') ||
        event.target.closest('.react-flow__node')
      )) {
        return;
      }
      panRef.current = {
        pointerId: event.pointerId,
        lastX: event.clientX
      };
    }

    function onPointerMove(event) {
      var pan = panRef.current;
      if (!pan || pan.pointerId !== event.pointerId) {
        return;
      }
      var dx = event.clientX - pan.lastX;
      pan.lastX = event.clientX;
      var metrics = plotMetrics(sizeRef.current);
      var current = viewportRef.current;
      var deltaTime = (dx / metrics.width) * spanOf(current);
      setViewport(panViewport(current, fullRef.current, deltaTime));
    }

    function onPointerUp(event) {
      var pan = panRef.current;
      if (!pan || pan.pointerId !== event.pointerId) {
        return;
      }
      panRef.current = null;
    }

    element.addEventListener('wheel', onWheel, {
      passive: false
    });
    element.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return function() {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  useEffect(function() {
    if (session.phase !== 'dragging') {
      return;
    }

    function onPointerMove(event) {
      var current = sessionRef.current;
      if (current.phase !== 'dragging') {
        return;
      }
      setSession({
        phase: 'dragging',
        sourceId: current.sourceId,
        pointer: {
          x: event.clientX,
          y: event.clientY
        }
      });
    }

    function onPointerUp(event) {
      var current = sessionRef.current;
      if (current.phase !== 'dragging') {
        return;
      }
      var targetId = eventNodeIdFromPoint(event.clientX, event.clientY);
      var result = addVertex(datasetRef.current, current.sourceId, targetId);
      if (result.vertex) {
        setDataset(result.dataset);
      }
      setSession({
        phase: 'idle'
      });
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return function() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [session.phase]);

  var clampedViewport = clampViewport(viewport, fullViewport(dataset));

  return (
    <SpawnContext.Provider value={onSpawnPointerDown}>
      <div className="xyflow-app" ref={appRef}>
        <div className="xyflow-graph">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            nodesConnectable={false}
            nodesDraggable={false}
            deleteKeyCode={null}
            panOnDrag={false}
            panOnScroll={false}
            zoomOnScroll={false}
            zoomOnPinch={false}
            zoomOnDoubleClick={false}
            preventScrolling={true}
            minZoom={1}
            maxZoom={1}
            defaultViewport={{
              x: 0,
              y: 0,
              zoom: 1
            }}
          >
            <Background />
          </ReactFlow>
        </div>
        <TimeAxis viewport={clampedViewport} size={size} />
        {session.phase === 'dragging' ? (
          <DraftVertex sourceId={session.sourceId} pointer={session.pointer} />
        ) : null}
      </div>
    </SpawnContext.Provider>
  );
}
