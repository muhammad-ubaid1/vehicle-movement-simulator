import { Clock3, FolderOpen, Trash2 } from "lucide-react";

export default function SavedSimulations({ simulations, onLoad, onDelete }) {
  return (
    <section className="saved-panel">
      <div className="saved-title">
        <div>
          <p className="eyebrow">LIBRARY</p>
          <h2>Saved simulations</h2>
        </div>
        <FolderOpen size={19} />
      </div>

      {simulations.length === 0 ? (
        <div className="empty-state">
          <Clock3 size={21} />
          <span>No saved simulations yet.</span>
        </div>
      ) : (
        <div className="saved-list">
          {simulations.map((simulation) => (
            <article className="saved-item" key={simulation.id}>
              <button className="saved-main" onClick={() => onLoad(simulation)}>
                <strong>{simulation.name}</strong>
                <span>
                  {simulation.waypoints?.length || 0} stops · {simulation.vehicleType}
                </span>
              </button>
              <button
                className="icon-btn"
                title="Delete simulation"
                onClick={() => onDelete(simulation.id)}
              >
                <Trash2 size={16} />
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
