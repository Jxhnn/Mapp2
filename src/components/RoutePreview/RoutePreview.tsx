
import React from 'react';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
	Button,
	Card,
	Dialog,
	PanningProvider,
	Text,
	TouchableOpacity,
	View
} from 'react-native-ui-lib';

import RoutePreviewStyles from './RoutePreviewStyles';

// Fonction utilitaire pour formater la durée (ex: 3661s -> 1h 1min)
const formatDuration = (seconds: number) => {
	const h = Math.floor(seconds / 3600);
	const m = Math.floor((seconds % 3600) / 60);
	return `${h > 0 ? `${h}h ` : ''}${m}min`;
};

// Fonction utilitaire pour formater la distance
const formatDistance = (km: number) => {
	return `${km.toFixed(1)} km`;
};


interface RoutePreviewProps {
	isVisible: boolean;
	distance: number; // en kilomètres
	duration: number; // en secondes
	onStartNavigation: () => void;
	onEditRoute: () => void;
}

const RoutePreview: React.FC<RoutePreviewProps> = ({
	isVisible,
	distance,
	duration,
	onStartNavigation,
	onEditRoute,
}) => {
	const insets = useSafeAreaInsets();

	if (!isVisible) {
		return null;
	}

	return (
		<View animated paddingB-16 absT style={[
			RoutePreviewStyles.dialogContent,
			{ paddingTop: insets.top + 10 }
		]}>
			<Card padding-16 marginH-16 elevation={5} br40>
				<View row spread centerV>
					<View>
						<Text text50BO>{formatDuration(duration)}</Text>
						<Text text70 grey30>{formatDistance(distance)}</Text>
					</View>
					<TouchableOpacity onPress={onEditRoute} marginR-16>
						<Text text70 link>Modifier</Text>
					</TouchableOpacity>
				</View>
				<Button
					label="Démarrer"
					onPress={onStartNavigation}
					size={Button.sizes.large}
					br20
					marginT-16
				/>
			</Card>
		</View>

	);
};

export default RoutePreview;