
import { useState, useEffect } from 'react';

import { LightLayerStyle } from '@maplibre/maplibre-react-native';

// Helper function for linear interpolation of numbers
const interpolate = (value: number, in_min: number, in_max: number, out_min: number, out_max: number): number => {
	return ((value - in_min) * (out_max - out_min)) / (in_max - in_min) + out_min;
};

// Helper function to interpolate between two colors
const interpolateColor = (color1: number[], color2: number[], factor: number): string => {
	const result = color1.slice();
	for (let i = 0; i < 3; i++) {
		result[i] = Math.round(result[i] + factor * (color2[i] - result[i]));
	}
	return `rgb(${result[0]}, ${result[1]}, ${result[2]})`;
};

// Define color and intensity stops for different times of day
const stops = {
	dawn: { time: 5, color: [255, 219, 172], intensity: 0.3, starIntensity: 0.8 }, // #ffdbac
	sunrise: { time: 7, color: [252, 224, 163], intensity: 0.5, starIntensity: 0.3 }, // #fce0a3
	day: { time: 12, color: [255, 255, 255], intensity: 0.7, starIntensity: 0.0 }, // #ffffff
	sunset: { time: 19, color: [255, 192, 120], intensity: 0.5, starIntensity: 0.3 }, // #ffc078
	dusk: { time: 21, color: [50, 70, 100], intensity: 0.2, starIntensity: 0.8 }, // #324664
	night: { time: 0, color: [20, 40, 70], intensity: 0.1, starIntensity: 1.0 }, // #142846
};

export const useDynamicAtmosphere = () => {
	const [lightStyle, setLightStyle] = useState<LightLayerStyle>({});
	// const [skyLayerStyle, setSkyLayerStyle] = useState<SkyLayerStyle>({});
	// const [atmosphereStyle, setAtmosphereStyle] = useState<AtmosphereLayerStyle>({});

	useEffect(() => {
		const update = () => {
			const now = new Date();
			const hours = now.getHours() + now.getMinutes() / 60;

			// Calculate sun position (azimuthal angle)
			// 0h = 0deg (north), 6h = 90deg (east), 12h = 180deg (south), 18h = 270deg (west)
			const azimuthalAngle = (hours / 24) * 360;

			// Determine the two stops to interpolate between
			let firstStopKey: keyof typeof stops = 'night';
			let secondStopKey: keyof typeof stops = 'dawn';

			if (hours >= 5 && hours < 7) { firstStopKey = 'dawn'; secondStopKey = 'sunrise'; }
			else if (hours >= 7 && hours < 12) { firstStopKey = 'sunrise'; secondStopKey = 'day'; }
			else if (hours >= 12 && hours < 19) { firstStopKey = 'day'; secondStopKey = 'sunset'; }
			else if (hours >= 19 && hours < 21) { firstStopKey = 'sunset'; secondStopKey = 'dusk'; }
			// else it's night (dusk to dawn)

			const firstStop = stops[firstStopKey];
			const secondStop = stops[secondStopKey];

			const factor = interpolate(hours, firstStop.time, secondStop.time, 0, 1);

			const interpolatedColor = interpolateColor(firstStop.color, secondStop.color, factor);
			const interpolatedIntensity = interpolate(hours, firstStop.time, secondStop.time, firstStop.intensity, secondStop.intensity);
			const interpolatedStarIntensity = interpolate(hours, firstStop.time, secondStop.time, firstStop.starIntensity, secondStop.starIntensity);

			// Update the styles
			setLightStyle({
				anchor: 'viewport',
				position: [1.5, azimuthalAngle, 45], // [distance, azimuthal, polar angle]
				color: interpolatedColor,
				intensity: interpolatedIntensity,
			});

			// setSkyLayerStyle({
			// 	skyType: 'atmosphere',
			// 	skyAtmosphereSun: [azimuthalAngle, 80], // [azimuthal, polar]
			// 	skyAtmosphereSunIntensity: 15,
			// 	skyAtmosphereHaloColor: interpolatedColor,
			// 	skyAtmosphereColor: 'rgb(200, 220, 255)', // A nice base blue for atmospheric scattering
			// });

			// setAtmosphereStyle({
			// 	color: 'white', // Color of fog
			// 	highColor: 'rgb(50, 150, 255)', // Sky color at zenith
			// 	spaceColor: 'rgb(11, 20, 38)', // Deep space color
			// 	horizonBlend: 0.1, // Smooth transition between atmosphere and space
			// 	starIntensity: interpolatedStarIntensity,
			// 	range: [0.5, 10], // Fog fade-in range [start, end] in map units
			// });
		};

		update();
		const intervalTimeout = setInterval(update, 60000);

		return () => {
			clearInterval(intervalTimeout);
		};
	}, []);

	return { lightStyle };
};