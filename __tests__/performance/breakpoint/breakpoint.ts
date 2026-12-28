import { catalogIteration } from "../helpers.ts";

declare const __ENV: Record<string, string | undefined>;

const startVus: number = Number(__ENV.START_VUS || 5);
const stepVus: number = Number(__ENV.STEP_VUS || 5);
const maxVus: number = Number(__ENV.MAX_VUS || 100);
const stepDuration: string = __ENV.STEP_DURATION || "1m";

const stages: Array<{ duration: string; target: number }> = [];
for (let target = startVus; target <= maxVus; target += stepVus) {
  stages.push({ duration: stepDuration, target });
  stages.push({ duration: stepDuration, target });
}
stages.push({ duration: __ENV.RAMP_DOWN || "1m", target: 0 });

export const options = { stages };

export default function breakpoint(): void {
  catalogIteration();
}
