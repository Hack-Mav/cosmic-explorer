# InfluxDB Measurements Schema
## Cosmic Explorer Platform

### Bucket: object-positions
**Retention: 8760h (1 year)**

#### Measurement: celestial_position
Real-time positions of celestial objects
- **Tags:**
  - object_id: string (celestial object identifier)
  - object_name: string (object name)
  - object_type: string (planet, star, galaxy, etc.)
  - data_source: string (nasa, esa, calculated)
- **Fields:**
  - right_ascension: float (RA in degrees)
  - declination: float (Dec in degrees)  
  - distance: float (distance in light years)
  - velocity_x: float (velocity component in km/s)
  - velocity_y: float (velocity component in km/s)
  - velocity_z: float (velocity component in km/s)
  - magnitude: float (apparent magnitude)
  - confidence: float (data confidence 0-1)

#### Measurement: orbital_elements
Keplerian orbital elements for objects
- **Tags:**
  - object_id: string
  - parent_object_id: string (what it orbits)
- **Fields:**
  - semi_major_axis: float (AU)
  - eccentricity: float
  - inclination: float (degrees)
  - longitude_ascending_node: float (degrees)
  - argument_periapsis: float (degrees)
  - mean_anomaly: float (degrees)
  - epoch: float (Julian date)

### Bucket: system-metrics
**Retention: 2160h (90 days)**

#### Measurement: system_performance
System resource usage and performance
- **Tags:**
  - service_name: string (auth, catalog, realtime, etc.)
  - instance: string (container/server identifier)
  - environment: string (dev, staging, prod)
- **Fields:**
  - cpu_usage: float (percentage)
  - memory_usage: float (bytes)
  - disk_usage: float (bytes)
  - network_in: float (bytes/sec)
  - network_out: float (bytes/sec)
  - active_connections: int
  - response_time: float (milliseconds)

### Bucket: api-requests
**Retention: 720h (30 days)**

#### Measurement: api_request
Individual API request logging
- **Tags:**
  - endpoint: string (API endpoint path)
  - method: string (GET, POST, etc.)
  - status_code: string (HTTP status)
  - user_role: string (guest, registered, etc.)
  - client_ip: string (hashed for privacy)
- **Fields:**
  - response_time: float (milliseconds)
  - request_size: int (bytes)
  - response_size: int (bytes)
  - rate_limit_remaining: int

### Bucket: user-activity
**Retention: 4320h (180 days)**

#### Measurement: user_interaction
User engagement and interaction tracking
- **Tags:**
  - user_id: string (hashed user identifier)
  - action_type: string (view, search, save, etc.)
  - object_type: string (celestial_object, tour, etc.)
  - session_id: string (session identifier)
- **Fields:**
  - duration: float (seconds)
  - zoom_level: float
  - coordinates_ra: float
  - coordinates_dec: float
  - success: boolean

### Bucket: external-data
**Retention: 17520h (2 years)**

#### Measurement: data_sync
External API synchronization status
- **Tags:**
  - source: string (nasa, esa, mpc, gaia)
  - endpoint: string (specific API endpoint)
  - sync_type: string (full, incremental, real-time)
- **Fields:**
  - records_processed: int
  - records_updated: int
  - records_failed: int
  - sync_duration: float (seconds)
  - success: boolean
  - error_message: string