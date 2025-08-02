import { useState, useRef, useEffect, useCallback } from 'react';

import { Location } from '@maplibre/maplibre-react-native';
import { getDistance, findNearest } from 'geolib';
import Tts from 'react-native-tts';

import { OFF_ROUTE_THRESHOLD } from '../constants/navigationConstants';
import Maneuver from '../models/Maneuver';
import PlannedWaypoint from '../models/PlannedWaypoint';
import Radar from '../models/Radar';
import Road from '../models/Road';
import RouteGeoJSON from '../models/RouteGeoJSON';
import { OverpassService } from '../services/OverpassService';
import { SoundService } from '../services/SoundService';
import DistanceUtils from '../utils/DistanceUtils';

export const useNavigationLogic = (
  isNavigating: boolean,
  route: RouteGeoJSON | undefined,
  maneuvers: Maneuver[],
  waypoints: PlannedWaypoint[],
  radarsNearRoute: Radar[],
  allRadars: Radar[],
  preferredLocale: string,
  handlePlanRoute: (points: PlannedWaypoint[]) => void,
) => {
  // États internes à la logique de navigation
  const [currentManeuverIndex, setCurrentManeuverIndex] = useState<number>(0);
  const [distanceToNextManeuver, setDistanceToNextManeuver] = useState<number | undefined>(undefined);
  const [currentUserLocation, setCurrentUserLocation] = useState<Location | undefined>(undefined);
  const [currentRoad, setCurrentRoad] = useState<Road | undefined>(undefined);
  const [activeRadar, setActiveRadar] = useState<Radar | undefined>(undefined);
  const [currentSpeedLimit, setCurrentSpeedLimit] = useState<number | undefined>(undefined);
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);

  // Refs
  const announcedManeuversRef = useRef<Set<number>>(new Set());
  const announcedRadarsRef = useRef<Set<string>>(new Set());
  const lastRoadCheckLocationRef = useRef<{ lat: number; lon: number } | undefined>(undefined);

  // Effet pour gérer la limite de vitesse
  useEffect(() => {
    if (activeRadar?.vma) {
      setCurrentSpeedLimit(activeRadar.vma);
    } else if (currentRoad?.maxspeed) {
      setCurrentSpeedLimit(currentRoad.maxspeed);
    } else {
      setCurrentSpeedLimit(undefined);
    }
  }, [activeRadar, currentRoad]);

  const handleUserLocationUpdate = useCallback(async (location: Location) => {

    console.log('location update')

    setCurrentUserLocation(location);
    const coords = { lat: location.coords.latitude, lon: location.coords.longitude };

    if (!isNavigating || maneuvers.length === 0 || !route) {
      return;
    }

    // --- Logique de détection de sortie de route ---
    const routeCoordinates = route.features[0].geometry.coordinates.map(c => ({
      latitude: c[1],
      longitude: c[0],
    }));

    const nearestPointOnRoute = findNearest(location.coords, routeCoordinates);
    const distanceToRoute = getDistance(location.coords, nearestPointOnRoute);

    if (distanceToRoute > OFF_ROUTE_THRESHOLD) {
      setIsRecalculating(true);
      SoundService.playWrongRouteBeep();
      Tts.speak("Recalcul de l'itinéraire en cours.");

      // Construire les nouveaux waypoints : position actuelle + destinations restantes
      // Logique simplifiée pour l'exemple
      const remainingWaypoints = waypoints.slice(currentManeuverIndex > 0 ? 1 : 0);
      const newWaypoints: PlannedWaypoint[] = [
        { ...coords, id: 'recalc-start', name: 'Position actuelle' },
        ...remainingWaypoints.slice(1)
      ];

      handlePlanRoute(newWaypoints);
      return;
    }

    // Logique de detection de prochaine manoeuvre
    const currentManeuver = maneuvers[currentManeuverIndex];
    if (!currentManeuver) return;

    // Obtenir les coordonnées du prochain changement de direction
    // (Le début de la manœuvre actuelle)
    const nextManeuverPoint = {
      latitude: route.features[0].geometry.coordinates[currentManeuver.begin_shape_index][1],
      longitude: route.features[0].geometry.coordinates[currentManeuver.begin_shape_index][0],
    };

    // Calculer la distance
    const distance = getDistance(
      { latitude: location.coords.latitude, longitude: location.coords.longitude },
      nextManeuverPoint
    );

    setDistanceToNextManeuver(distance); // Mettre à jour la distance pour l'UI

    // Déclencher la prochaine étape si on est très proche (ex: moins de 50 mètres)
    if (distance < 50 && currentManeuverIndex < maneuvers.length - 1) {

      const nextIndex = currentManeuverIndex + 1;
      const nextManeuver = maneuvers[nextIndex];

      // On vérifie qu'on ne l'a pas déjà annoncé (ce qui ne devrait pas arriver, mais c'est une sécurité)
      if (nextManeuver && !announcedManeuversRef.current.has(nextIndex)) {
        setCurrentManeuverIndex(nextIndex);
        setDistanceToNextManeuver(undefined);

        Tts.speak(nextManeuver.verbal_transition_alert_instruction);
        console.log('speaking')
        announcedManeuversRef.current.add(nextIndex);
      }

      return;
    }

    if (distance < 300 && !announcedManeuversRef.current.has(currentManeuverIndex)) {
      Tts.speak(currentManeuver.verbal_post_transition_instruction);
      console.log('speaking')
      announcedManeuversRef.current.add(currentManeuverIndex);
    }

    if (!isNavigating) return;

    const distanceSinceLastCheck = lastRoadCheckLocationRef.current
      ? getDistance(coords, lastRoadCheckLocationRef.current)
      : Infinity;

    if (distanceSinceLastCheck > 100) {
      console.info("Significant movement detected, fetching current road infos from Overpass...");
      OverpassService.getRoadAtLocation(coords.lat, coords.lon).then(roadInfo => {
        setCurrentRoad(roadInfo);
        lastRoadCheckLocationRef.current = coords;
      });
    }

    if (currentRoad) {
      if (activeRadar) {
        const distanceToActiveRadar = getDistance(location.coords, activeRadar);
        if (distanceToActiveRadar > DistanceUtils.getWarningDistance(currentRoad?.class || 'unknown') + 200) {
          console.info(`Vous sortez d'une zone de contrôle`);
          setActiveRadar(undefined);
        }
      }


      for (const radar of radarsNearRoute) {
        if (announcedRadarsRef.current.has(radar.id) || activeRadar) {
          continue;
        }

        console.log('currentRoad', currentRoad, )

        const distanceToRadar = getDistance(coords, radar);
        const warningDistance = DistanceUtils.getWarningDistance(currentRoad.class);

        if (distanceToRadar < warningDistance) {
          Tts.speak(`Vous venez d'entrer dans une zone de contrôle`);
          setActiveRadar(radar);
          announcedRadarsRef.current.add(radar.id);
          break;
        }
      }
    }
  }, [isNavigating, maneuvers, route, currentManeuverIndex, currentRoad, waypoints, handlePlanRoute, activeRadar, radarsNearRoute]);

  const resetNavigationState = () => {
    announcedManeuversRef.current.clear();
    announcedRadarsRef.current.clear();
    setCurrentManeuverIndex(0);
    setActiveRadar(undefined);
  };

  return {
    currentUserLocation,
    currentManeuverIndex,
    distanceToNextManeuver,
    activeRadar,
    currentSpeedLimit,
    isRecalculating,
    handleUserLocationUpdate,
    resetNavigationState,
  };
};