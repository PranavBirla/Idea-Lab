import { BHOPAL_CENTER } from '../config/constants.js';

/**
 * Computes an approximate location (~350-500m precision) so exact residential
 * addresses and coordinates are never exposed publicly.
 */
export function anonymizeCoordinates(lng, lat) {
  const numLng = Number(lng);
  const numLat = Number(lat);
  if (!Number.isFinite(numLng) || !Number.isFinite(numLat)) {
    return [BHOPAL_CENTER.lng, BHOPAL_CENTER.lat];
  }
  // Round to ~0.004 degrees (~400m) for neighborhood-level privacy
  const approxLng = Math.round(numLng / 0.004) * 0.004;
  const approxLat = Math.round(numLat / 0.004) * 0.004;
  return [Number(approxLng.toFixed(4)), Number(approxLat.toFixed(4))];
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

