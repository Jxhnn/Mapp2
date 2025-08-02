
import NominatimSearchResult from "../models/NominatimSearchResults";

class NominatimService {

	static searchLocation = async (query: string): Promise<SearchAdress[]> => {
		if (!query || query.length < 3) {
			return []; // Don't search for very short strings
		}

		// A good user-agent is required by Nominatim's usage policy.
		const userAgent = 'Mapp/1.0 (willamthomas290@gmail.com)';

		const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
			query
		)}&format=json&addressdetails=1&limit=20`;

		try {
			const response = await fetch(url, {
				headers: {
					'User-Agent': userAgent,
				},
			});
			const textResponse = await response.text();
			const json = await JSON.parse(textResponse);
			return json.map((place: NominatimSearchResult) => ({
				id: String(place.place_id),
				displayName: place.display_name,
				lat: parseFloat(place.lat),
				lon: parseFloat(place.lon),
			}));
		} catch (error) {
			console.error('Nominatim search failed:', error);
			return [];
		}
	};
}

export default NominatimService;