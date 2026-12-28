import http, { type RefinedResponse } from "k6/http";
import { check } from "k6";

type Thresholds = Record<string, string[]>;
declare const __ENV: Record<string, string | undefined>;

export const BASE_URL: string = (
  __ENV.BASE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export const THRESHOLDS: Thresholds = {
  http_req_failed: ["rate<0.01"],
  http_req_duration: ["p(95)<1000"],
};

export function getJson(path: string, label: string): RefinedResponse<"text"> {
  const response = http.get(`${BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    tags: { endpoint: label },
    timeout: __ENV.REQUEST_TIMEOUT || "10s",
  });

  let body: unknown;
  try {
    body = response.json();
  } catch {
    body = null;
  }

  check(response, {
    [`${label}: returns 200`]: (res: any) => res.status === 200,
    [`${label}: returns JSON`]: () => body !== null,
    [`${label}: returns a list`]: () => Array.isArray(body),
  });

  return response;
}

export function catalogIteration(): void {
  getJson("/books?limit=20", "books_list");
  getJson("/genres", "genres_list");
}
