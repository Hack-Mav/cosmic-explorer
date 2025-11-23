// API Usage Analytics Task
// Cosmic Explorer Platform - InfluxDB Flux Script

option task = {
  name: "api-usage-analytics",
  every: 15m,
  offset: 1m
}

timeRange = duration(v: "30m")

// Count API requests by endpoint
from(bucket: "api-requests")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "api_request")
  |> group(columns: ["endpoint", "method", "status_code"])
  |> count()
  |> set(key: "_measurement", value: "api_request_count")
  |> to(bucket: "api-requests", org: "cosmic-explorer")

// Calculate error rates
from(bucket: "api-requests")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "api_request")
  |> filter(fn: (r) => r.status_code >= "400")
  |> group(columns: ["endpoint"])
  |> count()
  |> set(key: "_measurement", value: "api_error_count")
  |> to(bucket: "api-requests", org: "cosmic-explorer")