# Software Requirements Specification
## Vehicle Movement Simulator

### 1. Introduction

#### 1.1 Purpose
The Vehicle Movement Simulator is a web application that allows a user to define a vehicle route by clicking locations on Google Maps and then simulate vehicle movement along that route. The system is intended for demonstrations, coursework, testing of tracking interfaces, and future extension into real-time fleet monitoring.

#### 1.2 Scope
The system provides route creation, visual simulation, playback controls, vehicle configuration, route statistics, and persistence of saved simulations. The application follows a PERN architecture.

#### 1.3 Definitions
- **Waypoint:** A geographic coordinate selected by the user.
- **Route:** Ordered sequence of waypoints.
- **Simulation:** A saved route together with vehicle and playback configuration.
- **Progress:** Percentage of route travelled by the simulated vehicle.

### 2. Overall Description

#### 2.1 Product Perspective
The system consists of:
1. React frontend for interaction and visualization.
2. Express REST backend for persistence.
3. PostgreSQL database for saved simulations.
4. Google Maps JavaScript API for map rendering and interaction.

#### 2.2 User Classes
**General User:** Creates routes, configures a vehicle, runs simulations, and saves/loads routes.

#### 2.3 Operating Environment
- Modern Chrome, Edge, Firefox, or Safari browser.
- Node.js 20+ runtime.
- PostgreSQL 14+.
- Internet access for Google Maps resources.

### 3. Functional Requirements

**FR-01: Map Display**  
The system shall display an interactive Google Map.

**FR-02: Waypoint Selection**  
The system shall allow the user to click the map to create ordered route waypoints.

**FR-03: Route Visualization**  
The system shall render the route as a polyline and identify waypoint order.

**FR-04: Vehicle Simulation**  
The system shall animate a vehicle marker along the selected route.

**FR-05: Playback Controls**  
The system shall provide play, pause, restart, reverse, and clear-route operations.

**FR-06: Speed Control**  
The system shall allow the user to select the simulation speed.

**FR-07: Vehicle Configuration**  
The system shall support at least car, van, truck, and motorcycle profiles.

**FR-08: Route Metrics**  
The system shall display route distance, estimated simulation time, and current progress.

**FR-09: Persistence**  
The system shall allow a user to save, load, and delete simulations using the backend.

**FR-10: Responsive Interface**  
The interface shall work on desktop and tablet-sized screens.

### 4. Non-Functional Requirements

**NFR-01 Performance:** Animation should remain smooth on ordinary modern hardware.

**NFR-02 Usability:** Main simulation controls shall remain visible without navigating between pages.

**NFR-03 Security:** Database credentials shall be server-side environment variables; the Google Maps browser key shall use appropriate HTTP-referrer and API restrictions in production.

**NFR-04 Maintainability:** Frontend, backend, and database code shall be separated into independent modules.

**NFR-05 Reliability:** Invalid routes and empty waypoint lists shall be handled without crashing.

### 5. External Interfaces

#### 5.1 User Interface
- Interactive map.
- Route/vehicle control panel.
- Progress indicator.
- Saved simulations panel.
- Toast/status messages.

#### 5.2 Software Interfaces
- Google Maps JavaScript API.
- Express REST API.
- PostgreSQL.

### 6. Data Requirements

A simulation stores:
- id
- name
- vehicle type
- speed multiplier
- route waypoints
- creation/update timestamps

### 7. Use Cases

**UC-01 Create Route:** User clicks at least two points on the map.

**UC-02 Run Simulation:** User starts playback and watches the vehicle travel across the route.

**UC-03 Save Simulation:** User provides a name and stores the current route.

**UC-04 Load Simulation:** User selects a saved simulation and restores its route.

**UC-05 Delete Simulation:** User removes a saved simulation.

### 8. Assumptions and Constraints

- Google Maps Platform access is correctly configured.
- Route simulation is based on straight-line interpolation between selected waypoints.
- The application does not claim to reproduce real traffic behavior.
- Production deployments should comply with Google Maps Platform terms, attribution, and API key security requirements.
