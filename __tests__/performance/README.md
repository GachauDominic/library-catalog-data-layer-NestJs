# k6 performance tests

These tests exercise the API's public catalog reads: `GET /books?limit=20` and
`GET /genres`. Each iteration requests both endpoints. They expect an available
API with a reachable database and seeded or otherwise valid catalog data (an
empty list is valid).

## Prerequisites

- Install [Grafana k6](https://grafana.com/docs/k6/latest/set-up/install-k6/).
- Use k6 v0.52 or later for its built-in TypeScript transpilation.
- Start the API and make sure its database connection is healthy.
- Run commands from the `api` directory. The default base URL is
  `http://localhost:3000`; override it with `BASE_URL` when needed.

## Run

```powershell
pnpm test:smoke
pnpm test:load
pnpm test:stress
pnpm test:breakpoint
pnpm test:soak
pnpm test:spike
```

The load profile ramps to 20 virtual users, holds for three minutes, and ramps
down. The stress profile steps up to 100 virtual users to help reveal where
latency and errors degrade. The breakpoint profile increases users in repeated
steps to find where performance starts degrading. The soak profile holds 10
users for 30 minutes to reveal issues that appear over time. The spike profile
jumps from 5 to 100 users, then returns to baseline. Adjust profile values with
environment variables:

```powershell
$env:BASE_URL = "http://localhost:3000"
$env:TARGET_VUS = "40"
$env:RAMP_UP = "30s"
$env:HOLD = "2m"
pnpm test:load
```

For load and soak, `TARGET_VUS`, `RAMP_UP`, `HOLD`, and `RAMP_DOWN` are
configurable. For stress, those variables configure the ramp and peak hold; each
intermediate step uses half or one quarter of the target. Breakpoint accepts
`START_VUS`, `STEP_VUS`, `MAX_VUS`, and `STEP_DURATION`. Spike accepts
`BASELINE_VUS`, `PEAK_VUS`, `WARM_UP`, `SPIKE_UP`, `SPIKE_HOLD`, `SPIKE_DOWN`,
and `COOLDOWN`.
Stress, breakpoint, and spike report metrics without enforcing latency
thresholds so degradation and recovery remain visible. Smoke, load, and soak
fail when more than 1% of requests fail or p95 response time reaches one
second. Treat these defaults as starting points and tune them to the machine
and service-level objectives.

The smoke test makes one setup request to each catalog endpoint before its
measured iteration. Those requests warm the API and database; the smoke p95
threshold applies to requests from the measured iteration. Setup request
failures still count toward the request-failure threshold.

Stress tests can create substantial database and server load. Run them against
a local or dedicated test deployment, not a shared production environment.
