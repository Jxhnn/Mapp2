
import { useState, useEffect } from 'react';

import * as RNLocalize from "react-native-localize";
import Tts from 'react-native-tts';

import Radar from '../models/Radar';
import RadarService from '../services/RadarService';
import { SoundService } from '../services/SoundService';

export const useAppInitialization = () => {
	const [allRadars, setAllRadars] = useState<Radar[]>([]);
	const [preferredLocale, setPreferredLocale] = useState<string>('fr-FR');
	const [isInitialized, setIsInitialized] = useState<boolean>(false);

	useEffect(() => {
		const initialize = async () => {

			const locale = RNLocalize.getLocales()[0]?.languageTag || 'fr-FR';
			setPreferredLocale(locale);

			try {
				const availableVoices = (await Tts.voices()).filter(v => v.language === locale);
				if (availableVoices.length > 0) {
					await Tts.setDefaultVoice(availableVoices[0].id);
				}
				await Tts.setDefaultLanguage(locale);
				await Tts.setDucking(true);
			} catch (error) {
				console.error("TTS Initialization failed:", error);
			}

			// Services
			SoundService.initialize().catch(error => console.error("Sound Service init failed:", error));
			RadarService.loadRadars()
				.then(setAllRadars)
				.catch(error => console.error("Radar Service init failed:", error));

			setIsInitialized(true);
		};

		initialize();

		return () => {
			Tts.stop();
			SoundService.release();
		};
	}, []);

	return { allRadars, preferredLocale, isInitialized };
};