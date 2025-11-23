// Hourly System Metrics Aggregation Task
// Cosmic Explorer Platform - InfluxDB Flux Script

option task = {
  name: "hourly-metrics-aggregation",
  every: 1h,
  offset: 2m
}

timeRange = duration(v: "2h")

// Aggregate system performance metrics
from(bucket: "system-metrics")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "system_performance")
  |> group(columns: ["service_name", "instance"])
  |> aggregateWindow(
      every: 1h,
      fn: mean
    )
  |> set(key: "_measurement", value: "system_performance_hourly")
  |> to(bucket: "system-metrics", org: "cosmic-explorer")

// Aggregate API response times
from(bucket: "api-requests")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "api_response_time")
  |> group(columns: ["endpoint", "method"])
  |> aggregateWindow(
      every: 1h,
      fn: (tables=<-, column) => tables
        |> mean(column: column)
    )
  |> set(key: "_measurement", value: "api_response_time_hourly")
  |> to(bucket: "api-requests", org: "cosmic-explorer")