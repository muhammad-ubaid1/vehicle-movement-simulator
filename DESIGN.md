# Software Design Document
## Vehicle Movement Simulator

### 1. Architecture

The application uses a layered PERN architecture:

```text
+-----------------------------+
|          React UI           |
| Map + Controls + Saved List |
+--------------+--------------+
               |
               | HTTP/JSON
               v
+-----------------------------+
|      Express REST API       |
| Route / Validation / CRUD   |
+--------------+--------------+
               |
               | SQL
               v
+-----------------------------+
|        PostgreSQL           |
|        simulations          |
+-----------------------------+

Google Maps JavaScript API
        ^
        |
     React map
```

### 2. Component Design

#### Frontend
- `App.jsx` — application shell and state management.
- `MapCanvas.jsx` — Google Map, waypoints, route polyline, vehicle marker.
- `ControlPanel.jsx` — route creation and simulation controls.
- `SavedSimulations.jsx` — persistence UI.
- `api.js` — REST client.
- `simulation.js` — route interpolation and geometry utilities.

#### Backend
- `server.js` — Express application.
- `routes/simulations.js` — CRUD endpoints.
- `db/pool.js` — PostgreSQL connection pool.
- `db/init.js` — schema initialization.

### 3. Data Design

```text
simulations
------------
id              UUID PK
name            VARCHAR(120)
vehicle_type    VARCHAR(30)
speed_multiplier NUMERIC
waypoints       JSONB
created_at      TIMESTAMP
updated_at      TIMESTAMP
```

JSONB is intentionally used for route coordinates because a simulation is normally loaded as a complete ordered path.

### 4. Simulation Algorithm

1. The user creates an ordered list of latitude/longitude points.
2. The application computes the distance of each path segment using the haversine formula.
3. Segment distances are accumulated to obtain total route distance.
4. A normalized distance target is advanced on each animation frame.
5. The target is located inside the corresponding segment.
6. Latitude and longitude are linearly interpolated between the segment endpoints.
7. Vehicle heading is calculated from the segment direction.
8. The marker is updated until total progress reaches 100%.

### 5. Main REST API

`GET /api/simulations`  
Returns saved simulations.

`POST /api/simulations`  
Creates a simulation.

`GET /api/simulations/:id`  
Returns one simulation.

`DELETE /api/simulations/:id`  
Deletes a simulation.

### 6. Error Handling

- Backend validates name and waypoint count.
- Client disables simulation controls when fewer than two waypoints exist.
- API errors are shown as user-facing status messages.
- Invalid database operations return appropriate HTTP status codes.

### 7. Security Design

- Database connection is configured with environment variables.
- CORS is limited to the configured frontend origin.
- Google Maps browser API key is exposed only through the frontend environment and should be protected through HTTP referrer restrictions.
- No database credentials are sent to the browser.

### 8. Future Extension

The design can be extended with:
- PostGIS geometry columns for geospatial analysis.
- Socket.IO for live multi-vehicle simulation.
- Actual road-following routes through Google Routes API.
- Geofencing.
- Historical playback.
- User authentication and role-based access control.
