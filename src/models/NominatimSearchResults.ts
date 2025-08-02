
interface Address {
	city?: string
	municipality?: string
	county: string
	state: string
	region?: string
	postcode?: string
	country: string
	country_code: string
	village?: string
	province?: string
}

interface NominatimSearchResult {
	place_id: number
	licence: string
	osm_type: string
	osm_id: number
	lat: string
	lon: string
	category: string
	type: string
	place_rank: number
	importance: number
	addresstype: string
	name: string
	display_name: string
	address: Address
	boundingbox: string[]
}

export default NominatimSearchResult;