import { WEB_MAX_TIMER_CONTAINER_PX } from './timer-constants';

export interface TimerMetrics {
  containerSize: number;
  ringSize: number;
  ringPadding: number;
  ringStrokeWidth: number;
  startIndicatorOffsetY: number;
  radialOuterRadius: number;
  radialInnerRadius: number;
  radialDeadzoneRadius: number;
  radialDividerWidth: number;
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

export function calculateTimerMetrics(
  maxWidth: number,
  maxHeight: number,
  radialScaleFactor = 1.06,
): TimerMetrics {
  const availableSize = Math.min(maxWidth, maxHeight);

  const factor = maxHeight < 400 ? 0.95 : maxHeight < 600 ? 0.9 : 0.85;
  // Web addition: don't let the dial grow without bound on desktop monitors.
  const containerSize = Math.min(availableSize * factor, WEB_MAX_TIMER_CONTAINER_PX);

  const ringSize = containerSize * 0.88;
  const ringPadding = clamp(ringSize * 0.045, 8, 20);
  const ringStrokeWidth = clamp(containerSize * 0.022, 4, 12);
  const startIndicatorOffsetY = -(containerSize * 0.22);

  const visualRingOuterRadius = Math.max((ringSize - ringPadding * 2) / 2, 48);
  const radialOuterRadius = visualRingOuterRadius * radialScaleFactor;
  const radialInnerRadius = Math.max(radialOuterRadius * 0.36, 36);
  const radialDeadzoneRadius = radialInnerRadius * 0.85;
  const radialDividerWidth = clamp(radialOuterRadius * 0.015, 2, 6);

  return {
    containerSize,
    ringSize,
    ringPadding,
    ringStrokeWidth,
    startIndicatorOffsetY,
    radialOuterRadius,
    radialInnerRadius,
    radialDeadzoneRadius,
    radialDividerWidth,
  };
}
