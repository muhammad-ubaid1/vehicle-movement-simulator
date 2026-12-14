import {
  CarFront,
  CirclePlay,
  CirclePause,
  RotateCcw,
  Route,
  Save,
  Trash2,
  Gauge,
  MapPinPlus,
  Undo2
} from "lucide-react";

const VEHICLES = [
  { value: "car", label: "Car", icon: "🚗" },
  { value: "van", label: "Van", icon: "🚐" },
  { value: "truck", label: "Truck", icon: "🚚" },
  { value: "motorcycle", label: "Motorcycle", icon: "🏍️" }
];

export default function ControlPanel({
  waypointCount,
  vehicleType,
  setVehicleType,
  speedMultiplier,
  setSpeedMultiplier,
  isPlaying,
  onPlayPause,
  onRestart,
  onClear,
  onUndo,
  onSave,
  distance,
  eta,
  progress
}) {
  const selectedVehicle = VEHICLES.find((v) => v.value === vehicleType);

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><CarFront size={19} /></div>
        <div>
          <div className="brand-title">Vehicle Motion Lab</div>
          <div className="brand-subtitle">Route simulation studio</div>
        </div>
      </div>

      <section className="panel-section">
        <div className="section-heading">
          <span>01</span>
          <div>
            <h3>Build a route</h3>
            <p>Click anywhere on the map to add stops.</p>
          </div>
        </div>

        <div className="route-state">
          <MapPinPlus size={17} />
          <strong>{waypointCount}</strong>
          <span>{waypointCount === 1 ? "waypoint" : "waypoints"}</span>
        </div>

        <div className="inline-actions">
          <button className="ghost-btn" onClick={onUndo} disabled={waypointCount === 0}>
            <Undo2 size={16} /> Undo
          </button>
          <button className="ghost-btn danger" onClick={onClear} disabled={waypointCount === 0}>
            <Trash2 size={16} /> Clear
          </button>
        </div>
      </section>

      <section className="panel-section">
        <div className="section-heading">
          <span>02</span>
          <div>
            <h3>Vehicle</h3>
            <p>Choose the simulated vehicle.</p>
          </div>
        </div>

        <div className="vehicle-grid">
          {VEHICLES.map((vehicle) => (
            <button
              key={vehicle.value}
              className={`vehicle-option ${vehicleType === vehicle.value ? "active" : ""}`}
              onClick={() => setVehicleType(vehicle.value)}
            >
              <span>{vehicle.icon}</span>
              {vehicle.label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel-section">
        <div className="section-heading">
          <span>03</span>
          <div>
            <h3>Simulation</h3>
            <p>Control playback speed and progress.</p>
          </div>
        </div>

        <div className="speed-label">
          <span><Gauge size={16} /> Speed</span>
          <strong>{speedMultiplier.toFixed(1)}×</strong>
        </div>

        <input
          className="speed-range"
          type="range"
          min="0.5"
          max="10"
          step="0.5"
          value={speedMultiplier}
          onChange={(event) => setSpeedMultiplier(Number(event.target.value))}
        />

        <div className="playback-grid">
          <button className="primary-btn" onClick={onPlayPause} disabled={waypointCount < 2}>
            {isPlaying ? <CirclePause size={19} /> : <CirclePlay size={19} />}
            {isPlaying ? "Pause" : "Play"}
          </button>
          <button className="ghost-btn" onClick={onRestart} disabled={waypointCount < 2}>
            <RotateCcw size={17} /> Restart
          </button>
        </div>

        <div className="metrics">
          <div><span>Route</span><strong>{distance}</strong></div>
          <div><span>ETA</span><strong>{eta}</strong></div>
          <div><span>Progress</span><strong>{progress.toFixed(0)}%</strong></div>
        </div>
      </section>

      <section className="panel-section save-card">
        <div className="save-icon"><Save size={17} /></div>
        <div>
          <h3>Save this simulation</h3>
          <p>Store the route in PostgreSQL for later replay.</p>
        </div>
        <button className="save-btn" onClick={onSave} disabled={waypointCount < 2}>
          <Save size={16} /> Save route
        </button>
      </section>

      <div className="hint">
        <Route size={15} />
        <span>{selectedVehicle?.label} · click-to-route · smooth interpolation</span>
      </div>
    </aside>
  );
}
