import { ReactFlow, Background, Controls, useNodesState, useEdgesState } from '@xyflow/react';
import { timelines } from '@graph-ui/data';
import { toFlow } from './to-flow.js';
import TimelineNode from './TimelineNode.jsx';
import TimelineLabel from './TimelineLabel.jsx';
import '@xyflow/react/style.css';

var nodeTypes = {
  timelineLabel: TimelineLabel,
  timelineNode: TimelineNode
};

var flow = toFlow(timelines);

export default function App() {
  var nodesState = useNodesState(flow.nodes);
  var edgesState = useEdgesState(flow.edges);
  var nodes = nodesState[0];
  var edges = edgesState[0];
  var onNodesChange = nodesState[2];
  var onEdgesChange = edgesState[2];

  return (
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
    </div>
  );
}
