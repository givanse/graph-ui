import { useState } from 'react';
import { Handle, Position, NodeToolbar } from '@xyflow/react';

export default function TimelineNode(props) {
  var data = props.data;
  var hoverState = useState(false);
  var hovered = hoverState[0];
  var setHovered = hoverState[1];

  function onMouseEnter() {
    setHovered(true);
  }

  function onMouseLeave() {
    setHovered(false);
  }

  return (
    <div
      className="timeline-node"
      style={{ borderColor: data.color }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <NodeToolbar isVisible={hovered} position={Position.Bottom}>
        <div className="timeline-node-tooltip">{data.content}</div>
      </NodeToolbar>
      <Handle type="target" position={Position.Left} />
      <div className="timeline-node-label">{data.label}</div>
      <div className="timeline-node-content">{data.content}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
