import React from 'react';

import Svg, { Defs, LinearGradient, Stop, Path, Filter, FeGaussianBlur, FeOffset, FeMerge, FeMergeNode } from 'react-native-svg';

const UserLocationArrow: React.FC = () => {
	const mainColor = '#007AFF';
	const highlightColor = '#58ACFF';
	const shadowColor = '#004A99';

	return (
		<Svg width="80" height="80" viewBox="0 0 80 80">
			<Defs>
				<LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
					<Stop offset="0" stopColor={highlightColor} stopOpacity="1" />
					<Stop offset="1" stopColor={mainColor} stopOpacity="1" />
				</LinearGradient>
				
				<Filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
					<FeGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
					<FeOffset in="blur" dx="2" dy="5" result="offsetBlur" />
					<FeMerge>
						<FeMergeNode in="offsetBlur" />
						<FeMergeNode in="SourceGraphic" />
					</FeMerge>
				</Filter>
			</Defs>

			<Path
				d="M40 70 L20 30 L40 45 L60 30 Z"
				fill="rgba(0,0,0,0.3)"
				transform="translate(0, 2)"
				filter="url(#shadow)"
			/>

			<Path
				d="M40 70 L20 30 L40 45 L60 30 Z"
				fill={shadowColor}
			/>

			<Path
				d="M40 65 L20 25 L40 40 L60 25 Z"
				fill="url(#grad)"
			/>
		</Svg>
	);
};

export default UserLocationArrow;