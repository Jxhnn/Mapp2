import React, { useRef } from 'react';

import {
	Camera,
	CameraRef,
	Images,
	Light,
	LineLayer,
	LineLayerStyle,
	Location,
	MapView,
	PointAnnotation,
	RegionPayload,
	ShapeSource,
	SymbolLayer,
	SymbolLayerStyle,
	UserLocation,
	UserTrackingMode,
} from '@maplibre/maplibre-react-native';
import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import { View, Text, StyleSheet } from 'react-native';

import { useDynamicAtmosphere } from '../../hooks/useDynamicAtmosphere';
import PlannedWaypoint from '../../models/PlannedWaypoint';
import RouteGeoJSON from '../../models/RouteGeoJSON';
import UserLocationArrow from '../UserLocationArrow/UserLocationArrow';

import arrowImage from '@/assets/arrow.svg';

const defaultCameraSettings = {
	zoomLevel: 1,
	centerCoordinate: [0, 0],
};

interface Props {
	permissionsGranted: boolean;
	isNavigating: boolean;
	route: RouteGeoJSON | undefined;
	waypoints: PlannedWaypoint[];
	cameraManuallyMoved: boolean;
	maneuverLines: FeatureCollection<LineString> | undefined;
	maneuverHeads: FeatureCollection<Point, { bearing: number }> | undefined;
	currentSpeed: number,
	onCameraManuallyMoved: () => void;
	onUserLocationUpdate: (location: Location) => void;
}

const MapViewContainer: React.FC<Props> = ({
	permissionsGranted,
	isNavigating,
	route,
	waypoints,
	cameraManuallyMoved,
	maneuverLines,
	maneuverHeads,
	currentSpeed,
	onCameraManuallyMoved,
	onUserLocationUpdate,
}) => {

	// States
	const [hasStarted, setHasStarted] = React.useState<boolean>(false);

	// Refs
	const cameraRef = useRef<CameraRef>(null);
	const isFollowingUserRef = useRef<boolean>(true);

	// Hooks
	const { lightStyle, skyLayerStyle, atmosphereStyle } = useDynamicAtmosphere();

	const renderWaypointMarkers = () => {
		return waypoints.map((point, index) => (
			<PointAnnotation key={point.id} id={point.id} coordinate={[point.lon, point.lat]}>
				<View style={styles.markerContainer}>
					<Text style={styles.markerText}>{index + 1}</Text>
				</View>
			</PointAnnotation>
		));
	};

	const handleRegionChange = (feature: Feature<Point, RegionPayload>) => {
		if (feature.properties.isUserInteraction) {
			if (isFollowingUserRef.current) {
				onCameraManuallyMoved();
			}
		}
	};

	const shouldFollowUser = isNavigating && !cameraManuallyMoved;

	isFollowingUserRef.current = shouldFollowUser;

	return (
		<MapView
			style={styles.map}
			mapStyle="https://wms.wheregroup.com/tileserver/style/osm-liberty.json"
			attributionEnabled={false}
			logoEnabled={false}
			onRegionDidChange={handleRegionChange}
		>
			<Camera
				ref={cameraRef}
				defaultSettings={defaultCameraSettings}
				followUserLocation={isNavigating}
				followUserMode={currentSpeed > 10 ?  UserTrackingMode.FollowWithHeading : UserTrackingMode.FollowWithCourse}
				followZoomLevel={18}
				followPitch={60}
				animationMode='flyTo'
				followHeading={10}
			/>
			{permissionsGranted && (
				<UserLocation
					minDisplacement={10}
					showsUserHeadingIndicator={true}
					animated={true}
					visible={true}
					onUpdate={(location) => {
						if (!hasStarted) {
							setHasStarted(true);
							cameraRef.current?.setCamera({
								centerCoordinate: [location.coords.longitude, location.coords.latitude],
								zoomLevel: 14,
								animationMode: 'flyTo',
								animationDuration: 2000,
							});
						}
						onUserLocationUpdate(location);
					}}
				/>
			)}
			<Light style={lightStyle} id={'lightSource'}  />

			{route ? (
				<ShapeSource id="routeSource" key='routeSource' shape={route}>
					<LineLayer
						id="routeLayer"
						style={mapStyles.routeLine}
					/>
					<LineLayer
						id="routeLineAnimated"
						style={mapStyles.routeLineAnimated}
					/>
				</ShapeSource>
			) : (
				<View />
			)}

			{maneuverLines && (
				<ShapeSource id="maneuverLinesSource" shape={maneuverLines}>
					<LineLayer
						minZoomLevel={16}
						id="maneuverLineCasingLayer"
						style={mapStyles.maneuverLineCasing}
					/>
					<LineLayer
						minZoomLevel={16}
						id="maneuverLineLayer"
						style={mapStyles.maneuverLine}
					/>
				</ShapeSource>
			)}

			{maneuverHeads && (
				<ShapeSource id="maneuverHeadsSource" shape={maneuverHeads}>
					<SymbolLayer
						minZoomLevel={16}
						id="maneuverHeadLayer"
						style={mapStyles.maneuverHead}
					/>
				</ShapeSource>
			)}

			{waypoints.length > 0 && renderWaypointMarkers()}
		</MapView>
	);
};

const styles = StyleSheet.create({
	map: { flex: 1 },
	markerContainer: {
		width: 30, height: 30, borderRadius: 15, backgroundColor: '#007AFF',
		justifyContent: 'center', alignItems: 'center', borderColor: 'white',
		borderWidth: 2, elevation: 5,
	},
	markerText: { color: 'white', fontWeight: 'bold' },
	radarMarkerContainer: {
		width: 24,
		height: 24,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 0, 0)', // Rouge semi-transparent
		justifyContent: 'center',
		alignItems: 'center',
		borderColor: 'white',
		borderWidth: 1,
	},
});

const mapStyles: { [key: string]: LineLayerStyle | SymbolLayerStyle } = {
	routeLine: {
		lineColor: '#005a9c', // Bleu foncé pour la base
		lineWidth: 8,
		lineOpacity: 0.7,
	},
	routeLineAnimated: {
		// line-gradient va créer l'effet d'écoulement
		lineGradient: [
			'interpolate',
			['linear'],
			['line-progress'], // C'est la variable qui change de 0 à 1 le long de la ligne
			0, 'rgba(0, 170, 255, 1)',   // Début du dégradé (bleu clair)
			0.5, 'rgba(0, 170, 255, 0)', // Milieu (transparent)
			1, 'rgba(0, 170, 255, 1)'    // Fin (bleu clair, pour un effet de boucle)
		],
		lineWidth: 8,
	},
	maneuverHead: {
		iconImage: arrowImage,
		iconSize: 1.2,
		iconAllowOverlap: true,
		iconIgnorePlacement: true,
		iconRotate: ['get', 'bearing'],
		iconRotationAlignment: 'map',
		iconAnchor: 'center',
	},
	maneuverLineCasing: {
		lineColor: '#000000',
		lineWidth: 7,
		lineOpacity: 1,
	},
	maneuverLine: {
		lineColor: '#FFFFFF',
		lineWidth: 4,
		lineOpacity: 1,
	},
};

export default MapViewContainer;