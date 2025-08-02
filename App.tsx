import React from 'react';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import MapScreen from './src/screens/MapScreen';

const App: React.FC = () => {
	return (
		<SafeAreaProvider>
			<GestureHandlerRootView>
				<MapScreen />
			</GestureHandlerRootView>
		</SafeAreaProvider>
	);
};

export default App;