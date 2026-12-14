import express from "express";
import { pool } from "../db/pool.js";

const router = express.Router();

function validatePayload(body) {
  const name = String(body?.name ?? "").trim();
  const vehicleType = String(body?.vehicleType ?? "car").trim();
  const waypoints = body?.waypoints;
  const speedMultiplier = Number(body?.speedMultiplier ?? 1);

  if (!name || name.length > 120) {
    return { error: "Name is required and must be <= 120 characters." };
  }

  if (!Array.isArray(waypoints) || waypoints.length < 2) {
    return { error: "At least two waypoints are required." };
  }

  for (const point of waypoints) {
    if (
      typeof point?.lat !== "number" ||
      typeof point?.lng !== "number" ||
      point.lat < -90 ||
      point.lat > 90 ||
      point.lng < -180 ||
      point.lng > 180
    ) {
      return { error: "Every waypoint must contain valid lat/lng numbers." };
    }
  }

  if (!Number.isFinite(speedMultiplier) || speedMultiplier <= 0) {
    return { error: "Speed multiplier must be greater than zero." };
  }

  return { value: { name, vehicleType, waypoints, speedMultiplier } };
}

router.get("/", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, vehicle_type AS "vehicleType",
              speed_multiplier AS "speedMultiplier",
              waypoints, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM simulations
       ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load simulations." });
  }
});

router.post("/", async (req, res) => {
  const parsed = validatePayload(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  try {
    const { name, vehicleType, waypoints, speedMultiplier } = parsed.value;

    const { rows } = await pool.query(
      `INSERT INTO simulations (name, vehicle_type, speed_multiplier, waypoints)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING id, name, vehicle_type AS "vehicleType",
                 speed_multiplier AS "speedMultiplier",
                 waypoints, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [name, vehicleType, speedMultiplier, JSON.stringify(waypoints)]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save simulation." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, vehicle_type AS "vehicleType",
              speed_multiplier AS "speedMultiplier",
              waypoints, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM simulations
       WHERE id = $1`,
      [req.params.id]
    );

    if (!rows[0]) return res.status(404).json({ error: "Simulation not found." });
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load simulation." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM simulations WHERE id = $1",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Simulation not found." });
    }

    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete simulation." });
  }
});

export default router;
