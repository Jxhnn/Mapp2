
import React, { useCallback, useState } from 'react';

import { ActivityIndicator, Button, Icon } from '@ant-design/react-native';
import type { FeatureCollection, LineString, Point } from 'geojson';
import { StyleSheet, Platform, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Assets, Dialog, FloatingButton, Text, View } from 'react-native-ui-lib';

import MapViewContainer from '../components/MapViewContainer/MapViewContainer';
import NavigationInfo from '../components/NavigationInfo/NavigationInfo';
import RoutePlanner from '../components/RoutePlanner/RoutePlanner';
import RoutePreview from '../components/RoutePreview/RoutePreview';
import Speedometer from '../components/Speedometer/Speedometer';
import { useAppInitialization } from '../hooks/useAppInitialization';
import { useLocationPermission } from '../hooks/useLocationPermission';
import { useNavigationLogic } from '../hooks/useNavigationLogic';
import Maneuver from '../models/Maneuver';
import PlannedWaypoint from '../models/PlannedWaypoint';
import Radar from '../models/Radar';
import RouteGeoJSON from '../models/RouteGeoJSON';
import TripSummary from '../models/TripSummary';
import { RadarFilterService } from '../services/RadarFilterService';
import { ValhallaService } from '../services/ValhallaService';

const MapScreen: React.FC = () => {

	// States
	const [route, setRoute] = useState<RouteGeoJSON | undefined>(undefined);
	const [maneuverLines, setManeuverLines] = useState<FeatureCollection<LineString> | undefined>(undefined);
	const [maneuverHeads, setManeuverHeads] = useState<FeatureCollection<Point, { bearing: number }> | undefined>(undefined);
	const [waypoints, setWaypoints] = useState<PlannedWaypoint[]>([]);
	const [summary, setSummary] = useState<TripSummary | undefined>(undefined);
	const [maneuvers, setManeuvers] = useState<Maneuver[]>([]);
	const [radarsNearRoute, setRadarsNearRoute] = useState<Radar[]>([]);
	const [isNavigating, setIsNavigating] = useState<boolean>(false);
	const [isPlanning, setIsPlanning] = useState<boolean>(false);
	const [isLoading, setIsLoading] = useState<boolean>(false);
	const [cameraManuallyMoved, setCameraManuallyMoved] = useState<boolean>(false);

	// Hooks
	const permissionsGranted = useLocationPermission();
	const { allRadars, preferredLocale, isInitialized } = useAppInitialization()
	const insets = useSafeAreaInsets();

	const handlePlanRoute = useCallback(async (points: PlannedWaypoint[]) => {
		if (!isInitialized || points.length < 2) return;
		setIsLoading(true);
		setIsPlanning(false);
		try {
			const { 
				routeGeoJson, 
				maneuvers: newManeuvers, 
				maneuverHeads: newManeuverHeads, 
				maneuverLines: newManeuverLines,
				summary: newSummary
			} = await ValhallaService.getRoute(points, preferredLocale);

			const routeLine = routeGeoJson.features[0].geometry.coordinates.map(c => ({ latitude: c[1], longitude: c[0] }));

			setRoute(routeGeoJson);
			setManeuverLines(newManeuverLines);
			setManeuverHeads(newManeuverHeads);
			setSummary(newSummary);
			setWaypoints(points);
			setManeuvers(newManeuvers);
			setRadarsNearRoute(RadarFilterService.findRadarsNearRoute(allRadars, routeLine));
		} catch (e: unknown) {
			console.error("Failed to fetch route:", e);
		} finally { 
			setIsLoading(false); 
		}
	}, [isInitialized, preferredLocale, allRadars]);

	const {
		currentUserLocation,
		currentManeuverIndex,
		distanceToNextManeuver,
		currentSpeedLimit,
		isRecalculating,
		handleUserLocationUpdate,
		resetNavigationState,
	} = useNavigationLogic(isNavigating, route, maneuvers, waypoints, radarsNearRoute, allRadars, preferredLocale, handlePlanRoute);

	// --- GESTIONNAIRES D'ÉVÉNEMENTS (GLUE CODE) ---
	const handleStartNavigation = () => {
		resetNavigationState();
		setIsNavigating(true);
		setCameraManuallyMoved(false);
	};

	const handleStopNavigation = () => {
		setRoute(undefined);
		setManeuverHeads(undefined);
		setManeuverLines(undefined);
		setSummary(undefined);
		setWaypoints([]);
		resetNavigationState();
		setIsNavigating(false);
	};

	const handleRecenterCamera = () => {
		setCameraManuallyMoved(false);
	};

	const handleCancel = () => {
		handleStopNavigation();
		setIsPlanning(false);
	};

	if (!isInitialized) {
		return <ActivityIndicator toast size="large" text="Initialisation..." />;
	}

	const navigateButtonStyles: ViewStyle = {
		...styles.fab,
		bottom: insets.bottom + 10,
	};

	// En km/h par défaut
	// TODO: settings to choose speed unit
	const currentSpeed = (currentUserLocation?.coords.speed || 0) * 3.6;

	return (
		<View style={styles.container}>
			<MapViewContainer
				permissionsGranted={permissionsGranted}
				isNavigating={isNavigating}
				route={route}
				waypoints={waypoints}
				cameraManuallyMoved={cameraManuallyMoved}
				onCameraManuallyMoved={() => setCameraManuallyMoved(true)}
				onUserLocationUpdate={handleUserLocationUpdate}
				maneuverLines={maneuverLines}
        maneuverHeads={maneuverHeads}
				currentSpeed={currentSpeed}
			/>

			{isLoading && <ActivityIndicator toast size="large" text="Calcul de l'itinéraire..." />}
			{isRecalculating && <ActivityIndicator toast size="large" text="Calcul de l'itinéraire" />}

			<FloatingButton
				visible={!isPlanning && !route && !isLoading}
				button={{
					style: navigateButtonStyles,
					onPress: () => setIsPlanning(true),
					label: 'Voyager',
				}}
			/>

			{isNavigating && cameraManuallyMoved && (
				<Button
					type="primary"
					style={styles.recenterButton}
					onPress={handleRecenterCamera}
				>
					<Icon name="aim" />
				</Button>
			)}

			<Speedometer
				currentSpeed={isNavigating ? currentSpeed : undefined}
				maxSpeed={currentSpeedLimit}
			/>

			{isNavigating && (
				<NavigationInfo
					isNavigating={isNavigating}
					currentManeuver={maneuvers[currentManeuverIndex]}
					onClose={handleStopNavigation}
					distanceToNextManeuver={distanceToNextManeuver}
				/>
			)}

			<RoutePlanner
				onPlanRoute={handlePlanRoute}
				onCancel={handleCancel}
				initialWaypoints={waypoints}
				currentUserLocation={currentUserLocation}
				isVisible={isPlanning}
			/>
			
			<RoutePreview
				isVisible={!isPlanning && !isNavigating && !!summary}
				distance={summary?.length || 0}
				duration={summary?.time || 0}
				onStartNavigation={handleStartNavigation}
				onEditRoute={() => {
					handleStopNavigation();
					setIsPlanning(true);
				}}
			/>
		</View>
	);
};

const styles = StyleSheet.create({
	container: { flex: 1 },
	fab: {
		position: 'absolute',
		right: 16,
		width: 'auto',
		userSelect: 'none',
		borderRadius: 28,
		...Platform.select({
			ios: {
				shadowColor: '#000',
				shadowOffset: { width: 0, height: 2 },
				shadowOpacity: 0.3,
				shadowRadius: 2,
			},
			android: {
				elevation: 4,
			},
		}),
	},
	recenterButton: {
		position: 'absolute',
		right: 16,
		bottom: 90,
		width: 56,
		height: 56,
		borderRadius: 28,
		...Platform.select({
			ios: {
				shadowColor: '#000',
				shadowOffset: { width: 0, height: 2 },
				shadowOpacity: 0.3,
				shadowRadius: 2,
			},
			android: { elevation: 6 },
		}),
	},
});

export default MapScreen;