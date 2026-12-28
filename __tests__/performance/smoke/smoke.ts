import http from "k6/http";
import { BASE_URL, catalogIteration } from "../helpers.ts";

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    http_req_failed: ["rate<0.01"],
    // Setup requests warm the database but are excluded from the smoke SLO.
    "http_req_duration{scenario:default}": ["p(95)<1000"],
  },
};

export function setup(): void {
  const books = http.get(`${BASE_URL}/books?limit=20`, {
    headers: { Accept: "application/json" },
    tags: { endpoint: "books_list", phase: "warmup" },
  });
  const genres = http.get(`${BASE_URL}/genres`, {
    headers: { Accept: "application/json" },
    tags: { endpoint: "genres_list", phase: "warmup" },
  });

  if (books.status !== 200 || genres.status !== 200) {
    throw new Error(
      `Smoke warm-up failed (books=${books.status}, genres=${genres.status})`,
    );
  }
}

export default function smoke(): void {
  catalogIteration();
}
