
import type { FeatureCollection, LineString, Point } from 'geojson';

import Maneuver from "./Maneuver";
import RouteGeoJSON from "./RouteGeoJSON";
import TripSummary from './TripSummary';

interface RouteData {
	routeGeoJson: RouteGeoJSON;
	maneuvers: Maneuver[];
	maneuverLines: FeatureCollection<LineString>;
	maneuverHeads: FeatureCollection<Point, { bearing: number }>;
	summary: TripSummary;
}

export default RouteData;