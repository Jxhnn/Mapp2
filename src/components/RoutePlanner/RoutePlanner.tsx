import React, { useState, useEffect, useCallback, useRef } from 'react';

import { Location } from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
	Button,
	Picker,
	PickerValue,
	Text,
	TouchableOpacity,
	View,
} from 'react-native-ui-lib';

import RoutePlannerStyles from './RoutePlannerStyles';
import LocationSearchResult from '../../models/LocationSearchResult';
import PlannedWaypoint from '../../models/PlannedWaypoint';
import Waypoint from '../../models/Waypoint';
import SortableList from '../SortableList/SortableList';

import NominatimService from '@/src/services/NominatimService';


interface RoutePlannerProps {
	isVisible: boolean;
	onPlanRoute: (points: PlannedWaypoint[]) => void;
	onCancel: () => void;
	currentUserLocation: Location | undefined;
	initialWaypoints: PlannedWaypoint[];
}

const RoutePlanner: React.FC<RoutePlannerProps> = ({
	onPlanRoute,
	onCancel,
	currentUserLocation,
	initialWaypoints,
	isVisible
}) => {
	const [waypoints, setWaypoints] = useState<Waypoint[]>(initialWaypoints);
	const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
	const [isSearching, setIsSearching] = useState(false);

	// Refs
	const debounceTimer = useRef<NodeJS.Timeout | null>(null);

	// Hooks
	const insets = useSafeAreaInsets();

	const handlePickerOpen = useCallback(() => {
		// Reset to the default state when picker is opened
		setIsSearching(false);
		if (currentUserLocation) {
			const myLocationOption: LocationSearchResult = {
				id: 'current_location',
				displayName: '📍 Ma Position Actuelle',
				lat: currentUserLocation.coords.latitude,
				lon: currentUserLocation.coords.longitude,
			};
			setSearchResults([myLocationOption]);
		} else {
			setSearchResults([]);
		}
	}, [currentUserLocation]);

	// This is the new, corrected search handler
	const handleSearch = useCallback((query: string) => {
		if (debounceTimer.current) {
			clearTimeout(debounceTimer.current);
		}

		if (!query || query.length < 3) {
            // If search is cleared or too short, revert to the initial state
			handlePickerOpen();
			return;
		}

		debounceTimer.current = setTimeout(async () => {
			setIsSearching(true);
			const results = await NominatimService.searchLocation(query);
            // We can add "My Location" to every search result if desired
			if (currentUserLocation) {
				results.unshift({
					id: 'current_location',
					displayName: '📍 Ma Position Actuelle',
					lat: currentUserLocation.coords.latitude,
					lon: currentUserLocation.coords.longitude,
				});
			}
			setSearchResults(results);
			setIsSearching(false);
		}, 500); // 500ms debounce delay
	}, [currentUserLocation, handlePickerOpen]);


	useEffect(() => {
        // Initialize waypoints if they are empty
		if (waypoints.length < 2) {
			const newPoints = [...waypoints];
			while (newPoints.length < 2) {
				newPoints.push({ id: `temp-${Date.now()}-${newPoints.length}`, name: '', lat: null, lon: null });
			}
			setWaypoints(newPoints);
		}
	}, [waypoints]);

	const handleLocationSelect = (resultId: PickerValue, index: number): void => {
        // Find from all possible results, not just the last search
		const allOptions = [...searchResults];
        const selectedWaypoint = waypoints[index];
        if (selectedWaypoint && !allOptions.some(opt => opt.id === selectedWaypoint.id)) {
            allOptions.push({
                id: selectedWaypoint.id,
                name: selectedWaypoint.name,
                lat: selectedWaypoint.lat,
                lon: selectedWaypoint.lon,
								displayName: selectedWaypoint.name
            } as LocationSearchResult)
        }

		const location = allOptions.find((place) => place.id === resultId);
		if (!location) return;

		const updatedWaypoints = [...waypoints];
		updatedWaypoints[index] = {
			id: location.id,
			name: location.displayName,
			lat: location.lat,
			lon: location.lon,
		};
		setWaypoints(updatedWaypoints);
	};

	const addWaypoint = () => {
		const newWaypoints = [...waypoints];
		const newStop = { id: `temp-${Date.now()}`, name: '', lat: null, lon: null };
		newWaypoints.splice(waypoints.length - 1, 0, newStop);
		setWaypoints(newWaypoints);
	};

	const removeWaypoint = (index: number) => {
		const updated = waypoints.filter((_, i) => i !== index);
		setWaypoints(updated);
	};

	const renderItem = ({ item, index }: { item: Waypoint; index: number }) => {
		const isStart = index === 0;
		const isEnd = index === waypoints.length - 1;
		const placeholder = isStart ? 'Lieu de départ' : isEnd ? 'Destination' : 'Étape intermédiaire';

		// This logic is still important: ensure the selected item is always in the list of options
		const pickerOptions = [...searchResults];
		const isSelectedInList = pickerOptions.some(opt => opt.id === item.id);

		if (item.id && item.name && !isSelectedInList && !item.id.startsWith('temp-')) {
			pickerOptions.unshift({
				id: item.id,
				displayName: item.name,
				lat: item.lat!,
				lon: item.lon!,
			});
		}

		return (
			<View row centerV paddingH-16 style={RoutePlannerStyles.row}>
				<View paddingV-12 marginR-8>
					<Text>☰</Text>
				</View>

				<View flex>
					<Picker
						useDialog={false}
						value={item.id}
						placeholder={placeholder}
						onChange={(value: PickerValue) => handleLocationSelect(value, index)}
						containerStyle={RoutePlannerStyles.pickerContainer}
						showSearch
						searchPlaceholder={'Rechercher une adresse...'}
						onSearchChange={handleSearch}
						onPress={handlePickerOpen}
						searchStyle={RoutePlannerStyles.searchInputStyle}
						placeholderTextColor={'#000'}
						items={pickerOptions.map(o => ({ value: o.id, label: o.displayName }))}
					/>
				</View>

				{waypoints.length > 2 && (
					<TouchableOpacity onPress={() => removeWaypoint(index)} padding-8>
						<Text>✕</Text>
					</TouchableOpacity>
				)}
			</View>
		);
	};

	const filledWaypoints = waypoints.filter(
		(wp): wp is PlannedWaypoint => wp.lat !== null && wp.lon !== null
	);

	if (!isVisible) return <React.Fragment />

	return (
		<View flex bg-white br40 absB style={[RoutePlannerStyles.routePlanner, { bottom: insets.bottom + 10 }]}>
			<View row spread centerV padding-16 style={RoutePlannerStyles.header}>
				<Text text60BO>Planifier un itinéraire</Text>
				<TouchableOpacity onPress={onCancel} padding-8>
					<Text>✕</Text>
				</TouchableOpacity>
			</View>

			<View flex>
				<SortableList
					flexMigration={true}
					data={waypoints}
					onOrderChange={setWaypoints}
					renderItem={renderItem}
					contentContainerStyle={RoutePlannerStyles.sortableListContainer}
				/>
			</View>

			<View centerH marginV-8>
				<Button label="Ajouter un arrêt" link onPress={addWaypoint} />
			</View>

			<View padding-16>
				<Button
					label="Calculer l'itinéraire"
					onPress={() => onPlanRoute(filledWaypoints)}
					disabled={filledWaypoints.length < 2}
					br20
					size={Button.sizes.large}
				/>
			</View>
		</View>
	);
};


export default RoutePlanner;