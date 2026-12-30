export default function TimelineLabel(props) {
  var data = props.data;
  return (
    <div className="timeline-label" style={{ color: data.color }}>
      {data.label}
    </div>
  );
}
