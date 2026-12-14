# Vehicle Movement Simulator — PERN

A polished Google Maps based vehicle movement simulator built with:

- PostgreSQL
- Express + Node.js
- React + Vite
- Google Maps JavaScript API

## Features

- Click on the map to add route waypoints.
- Animated vehicle marker moving along the selected route.
- Play / pause / restart simulation.
- Adjustable speed.
- Reverse movement.
- Route distance and ETA estimate.
- Route progress bar.
- Clear route.
- Save and load simulations using PostgreSQL.
- Delete saved simulations.
- Dark/light UI styling with a responsive control panel.
- Vehicle heading rotates with the direction of travel.
- Multiple vehicle profiles (car, van, truck, motorcycle).
- Quick demo route button.

## Requirements

- Node.js 20+
- PostgreSQL 14+
- A Google Maps Platform API key

Google Maps JavaScript API requires an API key and billing for standard use. For production, restrict the key by HTTP referrers and restrict it to the APIs the application needs.

## Setup

### 1. Database

Create a PostgreSQL database:

```sql
CREATE DATABASE vehicle_simulator;
```

Then run:

```bash
cd server
npm install
npm run db:init
```

Or execute `server/sql/schema.sql` manually.

### 2. Server

Create `server/.env`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/vehicle_simulator
CORS_ORIGIN=http://localhost:5173
```

Then:

```bash
cd server
npm install
npm run dev
```

### 3. Client

Create `client/.env`:

```env
VITE_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY
VITE_API_BASE_URL=http://localhost:5000/api
```

Then:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173

## Google Maps setup

Enable the Maps JavaScript API in Google Cloud and create a browser key. Restrict it to your development/production origins and restrict the APIs that the key can use.

The simulator itself only needs the JavaScript map functionality; it does not require the Directions API because routes are user-drawn.

## Suggested production additions

- User authentication
- WebSocket-based live vehicle tracking
- Multiple vehicles synchronized from the server
- Replay of recorded GPS traces
- PostGIS route storage and spatial queries
- Role-based admin dashboard
- Geofences and alerts
