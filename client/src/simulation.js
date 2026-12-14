const EARTH_RADIUS_M = 6371000;

export function haversine(a, b) {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function buildSegments(points) {
  if (points.length < 2) return [];

  const segments = [];
  let cumulative = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    const distance = haversine(start, end);
    segments.push({
      start,
      end,
      distance,
      startDistance: cumulative,
      endDistance: cumulative + distance
    });
    cumulative += distance;
  }

  return { segments, totalDistance: cumulative };
}

export function pointAtDistance(segments, targetDistance) {
  if (!segments.length) return null;

  const total = segments[segments.length - 1].endDistance;
  const d = Math.min(Math.max(targetDistance, 0), total);

  const segment =
    segments.find((s) => d >= s.startDistance && d <= s.endDistance) ||
    segments[segments.length - 1];

  const localDistance = d - segment.startDistance;
  const t =
    segment.distance === 0
      ? 0
      : Math.min(Math.max(localDistance / segment.distance, 0), 1);

  return {
    lat: segment.start.lat + (segment.end.lat - segment.start.lat) * t,
    lng: segment.start.lng + (segment.end.lng - segment.start.lng) * t,
    heading: bearing(segment.start, segment.end)
  };
}

export function bearing(a, b) {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}
