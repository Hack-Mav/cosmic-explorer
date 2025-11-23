// Daily Position Aggregation Task
// Cosmic Explorer Platform - InfluxDB Flux Script
// Aggregates hourly celestial object positions into daily summaries

option task = {
  name: "daily-position-aggregation",
  every: 1h,
  offset: 5m
}

// Define time range for aggregation (last 25 hours to handle timezone overlaps)
timeRange = duration(v: "25h")

// Aggregate position data by object and day
from(bucket: "object-positions")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "celestial_position")
  |> group(columns: ["object_id", "object_name", "object_type"])
  |> aggregateWindow(
      every: 1d,
      fn: (tables=<-, column) => tables
        |> mean(column: column)
        |> set(key: "_field", value: column + "_daily_avg")
    )
  |> set(key: "_measurement", value: "celestial_position_daily")
  |> to(bucket: "object-positions", org: "cosmic-explorer")

// Calculate daily position variance for trajectory analysis
from(bucket: "object-positions")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "celestial_position")
  |> filter(fn: (r) => r._field == "right_ascension" or r._field == "declination" or r._field == "distance")
  |> group(columns: ["object_id", "object_name", "_field"])
  |> aggregateWindow(
      every: 1d,
      fn: (tables=<-, column) => tables
        |> stddev(column: column)
        |> set(key: "_field", value: r._field + "_daily_variance")
    )
  |> set(key: "_measurement", value: "celestial_position_variance")
  |> to(bucket: "object-positions", org: "cosmic-explorer")

// Calculate daily movement vectors
from(bucket: "object-positions")
  |> range(start: -timeRange)
  |> filter(fn: (r) => r._measurement == "celestial_position")
  |> filter(fn: (r) => r._field == "velocity_x" or r._field == "velocity_y" or r._field == "velocity_z")
  |> group(columns: ["object_id", "object_name"])
  |> aggregateWindow(
      every: 1d,
      fn: (tables=<-, column) => tables
        |> mean(column: column)
        |> set(key: "_field", value: "avg_" + column)
    )
  |> set(key: "_measurement", value: "celestial_velocity_daily")
  |> to(bucket: "object-positions", org: "cosmic-explorer")