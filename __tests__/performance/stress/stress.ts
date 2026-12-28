import { catalogIteration } from "../helpers.ts";

declare const __ENV: Record<string, string | undefined>;

const targetVus: number = Number(__ENV.TARGET_VUS || 100);

export const options = {
  stages: [
    { duration: __ENV.RAMP_UP || "2m", target: Math.ceil(targetVus * 0.25) },
    { duration: __ENV.STEP_HOLD || "1m", target: Math.ceil(targetVus * 0.25) },
    { duration: "2m", target: Math.ceil(targetVus * 0.5) },
    { duration: "1m", target: Math.ceil(targetVus * 0.5) },
    { duration: "2m", target: targetVus },
    { duration: __ENV.HOLD || "1m", target: targetVus },
    { duration: __ENV.RAMP_DOWN || "2m", target: 0 },
  ],
  // Stress tests intentionally omit pass/fail latency thresholds so results
  // show the saturation point. Request success and latency metrics still print.
};

export default function stress(): void {
  catalogIteration();
}
