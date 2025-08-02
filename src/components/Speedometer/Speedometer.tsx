import React, { useEffect, useRef, useState } from 'react';

import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface SpeedometerProps {
	currentSpeed?: number;
	maxSpeed?: number;
}

// Define the custom cubic-bezier easing function for the bouncy effect
const customEasing = Easing.bezier(0.42, 1.67, 0.21, 0.9);

const GREEN_COLOR = '#4CAF50';
const YELLOW_COLOR = '#FFC107';
const RED_COLOR = '#F44336';

const Speedometer: React.FC<SpeedometerProps> = ({
	currentSpeed, // On enlève les valeurs par défaut pour mieux gérer l'état undefined
	maxSpeed,
}) => {
	// --> LA CORRECTION CLÉ : Un état pour contrôler le rendu du composant
	const [isMounted, setIsMounted] = useState<boolean>(false);

	// On détermine si le compteur DEVRAIT être visible
	const shouldBeVisible = typeof currentSpeed === 'number' && typeof maxSpeed === 'number';

	const speedAnimation = useRef<Animated.Value>(new Animated.Value(0)).current;
	// L'animation commence toujours à 0 (caché)
	const visibilityAnimation = useRef<Animated.Value>(new Animated.Value(0)).current;

	const containerSize = 90;

	const strokeWidth = 8;
	const radius = (containerSize / 2) - (strokeWidth / 2) - 2;
	const circumference = 2 * Math.PI * radius;
	const svgSize = containerSize - 4;

	// Effet pour gérer l'apparition et la disparition
	useEffect(() => {
		// Si le composant doit être visible, on s'assure qu'il est monté
		if (shouldBeVisible) {
			setIsMounted(true);
		}

		// On lance l'animation vers la cible (1 pour visible, 0 pour caché)
		Animated.timing(visibilityAnimation, {
			toValue: shouldBeVisible ? 1 : 0,
			duration: 600,
			easing: customEasing,
			useNativeDriver: true,
		}).start(({ finished }) => {
			// Callback après la fin de l'animation
			if (finished && !shouldBeVisible) {
				// Si l'animation de masquage est terminée, on peut démonter le composant
				setIsMounted(false);
			}
		});
	}, [shouldBeVisible, visibilityAnimation]);

	// Effet pour l'animation de la vitesse (inchangé, mais plus sûr)
	useEffect(() => {
		// On s'assure que la vitesse est un nombre avant d'animer
		if (typeof currentSpeed === 'number') {
			Animated.timing(speedAnimation, {
				toValue: currentSpeed,
				duration: 500,
				useNativeDriver: false, // Correction importante précédente
			}).start();
		}
	}, [currentSpeed, speedAnimation]);

	const progress = speedAnimation.interpolate({
		inputRange: [0, maxSpeed || 100],
		outputRange: [circumference, 0],
		extrapolate: 'clamp',
	});

	const strokeColor = speedAnimation.interpolate({
		inputRange: [
			0,
			(maxSpeed || 100) * 0.7, // 70% de la vitesse max
			(maxSpeed || 100) * 0.9, // 90% de la vitesse max
			(maxSpeed || 100)
		],
		outputRange: [
			GREEN_COLOR,
			GREEN_COLOR, // Reste vert jusqu'à 70%
			YELLOW_COLOR, // Passe au jaune entre 70% et 90%
			RED_COLOR,    // Passe au rouge au-delà de 90%
		],
	});

	const containerStyle = {
		opacity: visibilityAnimation,
		transform: [
			{
				translateY: visibilityAnimation.interpolate({
					inputRange: [0, 1],
					outputRange: [120, 0],
				}),
			},
			{
				scale: visibilityAnimation.interpolate({
					inputRange: [0, 1],
					outputRange: [0.8, 1],
				}),
			},
		],
	};
	
	if (!isMounted) {
		return null;
	}

	return (
		<Animated.View style={[styles.container, containerStyle, { width: containerSize, height: containerSize, borderRadius: containerSize / 2 }]}>
			{/* Le SVG sert de fond */}
			<Svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
				<Circle
					cx={svgSize / 2}
					cy={svgSize / 2}
					r={radius}
					stroke="#e8e8e8"
					strokeWidth={strokeWidth}
					fill="transparent"
				/>
				<AnimatedCircle
					cx={svgSize / 2}
					cy={svgSize / 2}
					r={radius}
					stroke={strokeColor}
					strokeWidth={strokeWidth}
					fill="transparent"
					strokeDasharray={circumference}
					strokeDashoffset={progress}
					strokeLinecap="round"
					transform={`rotate(-90 ${svgSize / 2} ${svgSize / 2})`}
				/>
			</Svg>

			{/* Le conteneur de texte est superposé par-dessus avec un positionnement absolu */}
			<View style={styles.textContainer}>
				<Text style={styles.speedText}>{Math.round(currentSpeed || 0)}</Text>
				<Text style={styles.unitText}>km/h</Text>
			</View>
		</Animated.View>
	);
};


const styles = StyleSheet.create({
	container: {
		position: 'absolute',
		left: 20,
		bottom: 20,
		backgroundColor: 'white',
		// Centrer les enfants (le SVG)
		alignItems: 'center',
		justifyContent: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.25,
		shadowRadius: 3.84,
		elevation: 5,
	},
	textContainer: {
		// Positionnement absolu pour se superposer au SVG
		position: 'absolute',
		// Centrer le texte à l'intérieur de ce conteneur
		alignItems: 'center',
		justifyContent: 'center',
	},
	speedText: {
		fontSize: 32,
		fontWeight: 'bold',
		color: '#333',
	},
	unitText: {
		fontSize: 14,
		color: 'gray',
		marginTop: -5,
	},
});

export default Speedometer;