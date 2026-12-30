import { useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState
} from '@xyflow/react';
import { timelines } from '@graph-ui/data';
import { toFlow } from './to-flow.js';
import {
  cloneDataset,
  addVertex,
  vertexEdge,
  eventNodeIdFromPoint
} from './link-vertex.js';
import TimelineNode, { SpawnContext } from './TimelineNode.jsx';
import TimelineLabel from './TimelineLabel.jsx';
import '@xyflow/react/style.css';

var nodeTypes = {
  timelineLabel: TimelineLabel,
  timelineNode: TimelineNode
};

var initialDataset = cloneDataset(timelines);
var initialFlow = toFlow(initialDataset);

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

export default function App() {
  var datasetState = useState(initialDataset);
  var dataset = datasetState[0];
  var setDataset = datasetState[1];
  var nodesState = useNodesState(initialFlow.nodes);
  var edgesState = useEdgesState(initialFlow.edges);
  var nodes = nodesState[0];
  var edges = edgesState[0];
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
  sessionRef.current = session;
  datasetRef.current = dataset;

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
        setEdges(function(currentEdges) {
          return currentEdges.concat([vertexEdge(result.vertex)]);
        });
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
  }, [session.phase, setEdges]);

  return (
    <SpawnContext.Provider value={onSpawnPointerDown}>
      <div style={{ width: '100%', height: '100%' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          nodesConnectable={false}
          deleteKeyCode={null}
          fitView
          minZoom={0.1}
        >
          <Background />
          <Controls />
        </ReactFlow>
        {session.phase === 'dragging' ? (
          <DraftVertex sourceId={session.sourceId} pointer={session.pointer} />
        ) : null}
      </div>
    </SpawnContext.Provider>
  );
}
