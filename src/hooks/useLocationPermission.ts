
import { useState, useEffect } from 'react';

import { PermissionsAndroid, Platform } from 'react-native';

export const useLocationPermission = (): boolean => {
	const [permissionsGranted, setPermissionsGranted] = useState<boolean>(false);

	useEffect(() => {
		const requestPermission = async () => {
			if (Platform.OS === 'android') {
				try {
					const granted = await PermissionsAndroid.request(
						PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
					);
					if (granted === PermissionsAndroid.RESULTS.GRANTED) {
						setPermissionsGranted(true);
					}
				} catch (err) {
					console.warn('Location permission request failed:', err);
				}
			} else {
				// On iOS, permission is handled via Info.plist and the component itself.
				// We can assume it will be granted if the keys are present.
				setPermissionsGranted(true);
			}
		};

		requestPermission();
	}, []);

	return permissionsGranted;
};