import { createContext, useContext, useState } from 'react';
import { Handle, Position, NodeToolbar } from '@xyflow/react';

var SpawnContext = createContext(null);

function TimelineNode(props) {
  var data = props.data;
  var onSpawnPointerDown = useContext(SpawnContext);
  var hoverState = useState(false);
  var hovered = hoverState[0];
  var setHovered = hoverState[1];

  function onMouseEnter() {
    setHovered(true);
  }

  function onMouseLeave() {
    setHovered(false);
  }

  function onSpawnPointerDownEvent(event) {
    event.preventDefault();
    event.stopPropagation();
    if (onSpawnPointerDown) {
      onSpawnPointerDown(props.id, event);
    }
  }

  return (
    <div
      className="timeline-node"
      data-event-node-id={props.id}
      style={{ borderColor: data.color }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <NodeToolbar isVisible={hovered} position={Position.Bottom}>
        <div className="timeline-node-tooltip">{data.content}</div>
      </NodeToolbar>
      <Handle type="target" position={Position.Left} />
      <button
        type="button"
        className="timeline-node-spawn nodrag nopan"
        aria-label={'Spawn vertex from ' + data.label}
        onPointerDown={onSpawnPointerDownEvent}
      />
      <div className="timeline-node-label">{data.label}</div>
      <div className="timeline-node-content">{data.content}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export { SpawnContext };
export default TimelineNode;
