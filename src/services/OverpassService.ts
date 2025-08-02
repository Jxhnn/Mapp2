import Road, { RoadClass } from '../models/Road';

const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter';

// Mapper les tags 'highway' d'OSM à notre type RoadClass
const mapHighwayTagToRoadClass = (highwayTag: string): RoadClass => {
	const mapping: { [key: string]: RoadClass } = {
		motorway: 'motorway',
		trunk: 'trunk',
		primary: 'primary',
		secondary: 'secondary',
		tertiary: 'tertiary',
		residential: 'residential',
		unclassified: 'unclassified',
		service: 'service',
	};
	return mapping[highwayTag] || 'unknown';
};

export const OverpassService = {
	getRoadAtLocation: async (lat: number, lon: number): Promise<Road> => {
		// La requête Overpass QL
		// 'way(around:10, lat, lon)[highway]' -> trouve les routes dans un rayon de 10m
		const query = `
      [out:json];
      way(around:10,${lat},${lon})[highway];
      out tags;
    `;

		try {
			const response = await fetch(OVERPASS_API_URL, {
				method: 'POST',
				body: `data=${encodeURIComponent(query)}`,
			});

			if (!response.ok) {
				throw new Error(`Overpass API responded with status ${response.status}`);
			}

			const data = await response.json();

			if (data.elements && data.elements.length > 0) {
				const roadElement = data.elements[0]; // On prend la première route trouvée
				const tags = roadElement.tags;

				return {
					class: mapHighwayTagToRoadClass(tags.highway),
					name: tags.name,
					maxspeed: tags.maxspeed ? parseInt(tags.maxspeed, 10) : undefined,
				};
			}

			// Si aucune route n'est trouvée à proximité
			return { class: 'unknown' };

		} catch (error) {
			console.error("Overpass query failed:", error);
			// Renvoyer 'unknown' en cas d'erreur réseau pour ne pas bloquer l'app
			return { class: 'unknown' };
		}
	},
};