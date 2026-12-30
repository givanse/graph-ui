import { axisTicks, formatTick, plotMetrics, spanOf, xAtTime } from './time-viewport.js';

export default function TimeAxis(props) {
  var viewport = props.viewport;
  var size = props.size;
  var metrics = plotMetrics(size);
  var tickCount = size.width < 720 ? 4 : 8;
  var ticks = axisTicks(viewport, tickCount);

  return (
    <div className="time-axis" data-time-axis="true">
      <div
        className="time-axis-line"
        style={{
          left: metrics.left,
          width: metrics.width
        }}
      />
      {ticks.map(function(tick) {
        var x = xAtTime(viewport, metrics, tick);
        return (
          <div
            key={String(tick)}
            className="time-axis-tick"
            data-time-tick={String(tick)}
            style={{
              left: x
            }}
          >
            <div className="time-axis-tick-mark" />
            <div className="time-axis-tick-label">{formatTick(tick, spanOf(viewport))}</div>
          </div>
        );
      })}
    </div>
  );
}
