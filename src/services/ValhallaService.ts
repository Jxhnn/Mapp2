
import { decode } from '@mapbox/polyline';
import * as turf from '@turf/turf';
import type { FeatureCollection, Point, Feature, LineString } from 'geojson';


import { MANEUVER_ARROW_LENGTH } from '../constants/navigationConstants';
import Maneuver from '../models/Maneuver';
import PlannedWaypoint from '../models/PlannedWaypoint';
import RouteData from '../models/RouteData';
import RouteGeoJSON from '../models/RouteGeoJSON';
import ValhallaResponse from '../models/ValhallaResponse';

export const ValhallaService = {
	getRoute: async (points: PlannedWaypoint[], languageTag: string = 'en-US'): Promise<RouteData> => {
		if (points.length < 2) {
			throw new Error('At least two waypoints are required to plan a route.');
		}

		const locations = points.map(p => ({ lat: p.lat, lon: p.lon }));

		const response = await fetch(
			`https://valhalla1.openstreetmap.de/route?json=${JSON.stringify({
				locations,
				costing: 'auto',
				directions_options: {
					units: 'kilometers',
					language: languageTag,
				},
			})}`
		);

		const json: ValhallaResponse = await response.json();

		if (!response.ok || json.error_code || !json.trip) {
			throw new Error(`Valhalla Error: ${json.error_code} - ${json.error}`);
		}

		const mainLineString = {
			type: 'LineString',
			coordinates: decode(json.trip.legs[0].shape, 6).map(([lat, lon]) => [lon, lat]),
		} as const;
		const routeGeoJson: RouteGeoJSON = {
			type: 'FeatureCollection',
			features: [
				{
					type: 'Feature',
					properties: {},
					geometry: mainLineString,
				},
			]
		};

		const maneuvers: Maneuver[] = json.trip.legs[0].maneuvers;

		const maneuverLinesFeatures: Feature<LineString>[] = [];
		const maneuverHeadsFeatures: Feature<Point, { bearing: number }>[] = [];

		const totalRouteLengthKm = turf.length({
			type: 'Feature',
			properties: {},
			geometry: mainLineString,
		}, { units: 'kilometers' });

		for (const maneuver of maneuvers) {
			const maneuverPointCoords = mainLineString.coordinates[maneuver.begin_shape_index];
			if (!maneuverPointCoords) continue;

			// Trouver la distance du point de manœuvre depuis le début de la route. C'est notre "centre".
			const maneuverPointOnLine = turf.nearestPointOnLine(mainLineString, turf.point(maneuverPointCoords));
			const maneuverDistanceKm = maneuverPointOnLine.properties.location;

			// Calculer la moitié de la longueur de la flèche en kilomètres
			const halfArrowLengthKm = (MANEUVER_ARROW_LENGTH / 2) / 1000;

			// Déterminer les points de DÉPART et de FIN du segment.
			// On s'assure de ne pas aller en dessous de 0 ou au-delà de la longueur totale de la route.
			const startDistanceKm = Math.max(0, maneuverDistanceKm - halfArrowLengthKm);
			const endDistanceKm = Math.min(totalRouteLengthKm, maneuverDistanceKm + halfArrowLengthKm);

            // Obtenir les features Point pour le début et la fin
			const startPoint = turf.along(mainLineString, startDistanceKm, { units: 'kilometers' });
			const endPoint = turf.along(mainLineString, endDistanceKm, { units: 'kilometers' });

			// Extraire le segment de ligne qui sera centré sur la manœuvre
			const lineSlice = turf.lineSlice(startPoint, endPoint, mainLineString);
			maneuverLinesFeatures.push(lineSlice);

			// La pointe de la flèche est à la fin de notre nouveau segment
			const sliceCoords = lineSlice.geometry.coordinates;
			const headCoords = sliceCoords[sliceCoords.length - 1];
			// Le point précédent est utilisé pour calculer l'orientation
			const preHeadCoords = sliceCoords.length > 1 ? sliceCoords[sliceCoords.length - 2] : startPoint.geometry.coordinates;

			const bearing = ValhallaService.calculateBearing(preHeadCoords as [number, number], headCoords as [number, number]);

			maneuverHeadsFeatures.push(turf.point(headCoords, { bearing }));
		}

		const maneuverLines: FeatureCollection<LineString> = turf.featureCollection(maneuverLinesFeatures);
		const maneuverHeads: FeatureCollection<Point, { bearing: number }> = turf.featureCollection(maneuverHeadsFeatures);

		return { routeGeoJson, maneuvers, maneuverHeads, maneuverLines, summary: json.trip.summary };
	},

	calculateBearing: (from: [number, number], to: [number, number]): number => {

		if (from[0] === to[0] && from[1] === to[1]) {
			return 0;
		}

		const [lon1, lat1] = from.map(deg => deg * Math.PI / 180);
		const [lon2, lat2] = to.map(deg => deg * Math.PI / 180);

		const dLon = lon2 - lon1;

		const y = Math.sin(dLon) * Math.cos(lat2);
		const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
		const bearingRad = Math.atan2(y, x);

		const bearingDeg = (bearingRad * 180 / Math.PI + 360) % 360;
		return bearingDeg;
	}
};