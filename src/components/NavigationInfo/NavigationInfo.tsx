
import React from 'react';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, View, Text } from 'react-native-ui-lib';

import NavigationInfoStyles from './NavigationInfoStyles';
import Maneuver from '../../models/Maneuver';

interface Props {
	isNavigating: boolean;
	currentManeuver: Maneuver | null;
	distanceToNextManeuver: number | undefined;
	onClose: () => void;
}

const NavigationInfo: React.FC<Props> = ({
	currentManeuver,
	onClose,
	distanceToNextManeuver
}) => {
	
	// Hooks
	const insets = useSafeAreaInsets();

	if (!currentManeuver) {
		// TODO: Handle case where navigation has started but there's no step
		return null;
	}

	const formatDistance = (distanceInMeters: number | undefined): string => {
		if (distanceInMeters === undefined) {
			return '';
		}
		if (distanceInMeters >= 1000) {
			return `${(distanceInMeters / 1000).toFixed(1)} km`;
		}
		return `${Math.round(distanceInMeters / 10) * 10} m,`;
	};

	return (
		<View absT paddingH-16 style={[
			{ top: insets.top + 10 },
			NavigationInfoStyles.root
		]}>
			<Card elevation={8} br20 padding-16>
				<Text text80 grey30>
					Dans {formatDistance(distanceToNextManeuver)}
				</Text>
				<Text text60BO marginB-16>
					{currentManeuver.instruction}
				</Text>
				<Button
					label="Arrêter la navigation"
					// Utiliser une couleur rouge pour une action de "danger"
					backgroundColor="#d9534f"
					onPress={onClose}
				/>
			</Card>
		</View>
	);
};

export default NavigationInfo;