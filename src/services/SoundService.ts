
import Sound from 'react-native-sound';

Sound.setCategory('Playback');


export class SoundService {

	static wrongRouteSound: Sound | undefined = undefined;

	static initialize = (): Promise<void> => {
		return Promise.resolve();
		if (SoundService.wrongRouteSound) return Promise.resolve();
		return new Promise((resolve, reject) => {
			SoundService.wrongRouteSound = new Sound('wrongroute', Sound.MAIN_BUNDLE, (error) => {
				if (error) {
					console.error('Failed to load the sound', error);
					reject(error);
					return;
				}

				console.info('Wrong route sound loaded successfully.');

				resolve();
			});
		});
	};

	static playWrongRouteBeep = () => {
		if (SoundService.wrongRouteSound) {
			SoundService.wrongRouteSound.play((success) => {
				if (!success) {
					console.error('Sound playback failed');
				}
			});
		} else {
			console.error('Sound not initialized');
		}
	};

	static release = () => {
		if (SoundService.wrongRouteSound) {
			SoundService.wrongRouteSound.release();
		}
	};
};