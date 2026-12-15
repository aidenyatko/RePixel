import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import en from './en.json';
import ru from './ru.json';
import uk from './uk.json';

const messages = { en, ru, uk };
const key = 'repixel.language';
export type Language = keyof typeof messages;
export const languages: Record<Language, string> = { en: 'English', ru: 'Русский', uk: 'Українська' };

function supported(code?: string | null): code is Language {
  return code === 'ru' || code === 'uk' || code === 'en';
}

export function useLanguage() {
  const [language, setLanguage] = useState<Language | null>(null);

  useEffect(() => {
    let active = true;
    async function restore() {
      const device = getLocales()[0]?.languageCode;
      const fallback = supported(device) ? device : 'en';
      try {
        const saved = await AsyncStorage.getItem(key);
        if (supported(saved)) {
          if (active) setLanguage(saved);
          return;
        }
        await AsyncStorage.setItem(key, fallback);
      } catch {
        if (active) Alert.alert(messages[fallback].language, messages[fallback].storage);
      }
      if (active) setLanguage(fallback);
    }
    void restore();
    return () => { active = false; };
  }, []);

  const t = messages[language ?? 'en'];
  async function chooseLanguage(code: Language) {
    try {
      await AsyncStorage.setItem(key, code);
      setLanguage(code);
    } catch {
      Alert.alert(t.language, t.storage);
    }
  }

  return { language, t, chooseLanguage };
}
