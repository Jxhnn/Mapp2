import Waypoint from "./Waypoint";

interface PlannedWaypoint extends Omit<Waypoint, 'lat' | 'lon'> {
  lat: number;
  lon: number;
}

export default PlannedWaypoint;