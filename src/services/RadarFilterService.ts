
import { getDistance } from 'geolib';

import Radar from '../models/Radar';

export const RadarFilterService = {
	findRadarsNearRoute: (allRadars: Radar[], routeLine: { latitude: number; longitude: number; }[]): Radar[] => {
		if (!allRadars || allRadars.length === 0 || !routeLine || routeLine.length === 0) {
			return [];
		}

		// Étape 1: Échantillonner la route pour ne pas tester chaque point
		const sampleRouteLine = (line: typeof routeLine, step = 200) => {
			const sampled = [line[0]];
			let last = line[0];
			for (const pt of line) {
				if (getDistance(last, pt) >= step) {
					sampled.push(pt);
					last = pt;
				}
			}
			return sampled;
		};
		const simplifiedRoute = sampleRouteLine(routeLine, 200);

		// Étape 2: Création d'un index grille des radars (spatial hashing)
		const cellSize = 0.01; // ≈ 1.1 km
		const radarGrid = new Map<string, Radar[]>();
		for (const radar of allRadars) {
			const key = `${Math.floor(radar.latitude / cellSize)}-${Math.floor(radar.longitude / cellSize)}`;
			if (!radarGrid.has(key)) radarGrid.set(key, []);
			radarGrid.get(key)!.push(radar);
		}

		// Étape 3: Recherche des radars proches via les cellules voisines
		const seen = new Set<string>();
		const nearbyRadars: Radar[] = [];

		for (const pt of simplifiedRoute) {
			const latCell = Math.floor(pt.latitude / cellSize);
			const lonCell = Math.floor(pt.longitude / cellSize);

			for (let dLat = -1; dLat <= 1; dLat++) {
				for (let dLon = -1; dLon <= 1; dLon++) {
					const key = `${latCell + dLat}-${lonCell + dLon}`;
					const radarsInCell = radarGrid.get(key);
					if (!radarsInCell) continue;

					for (const radar of radarsInCell) {
						if (seen.has(radar.id)) continue;

						const dist = getDistance(radar, pt);
						// Seuil de 100 mètres pour être considéré "proche"
						if (dist < 100) {
							nearbyRadars.push(radar);
							seen.add(radar.id);
						}
					}
				}
			}
		}
		return nearbyRadars;
	}
};