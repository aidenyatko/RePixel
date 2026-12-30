import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { splashDelay } from '../splash';
import { colors } from '../theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});
let launchComplete = false;

export function useColdStart(ready: boolean) {
  const [visible, setVisible] = useState(!launchComplete);
  const [shownAt, setShownAt] = useState<number | null>(null);

  function onLogoReady() {
    if (shownAt !== null) return;
    SplashScreen.hide();
    setShownAt(performance.now());
  }

  useEffect(() => {
    if (!visible) return;
    const delay = splashDelay(shownAt, performance.now(), ready);
    if (delay === null) return;
    function finish() {
      launchComplete = true;
      setVisible(false);
    }
    if (!delay) {
      finish();
      return;
    }
    const timer = setTimeout(finish, delay);
    return () => clearTimeout(timer);
  }, [ready, shownAt, visible]);

  return { visible, onLogoReady };
}

export function BrandedSplash({ onLogoReady }: { onLogoReady: () => void }) {
  return (
    <View style={styles.screen}>
      <Image source={require('../../assets/splash-icon.png')} style={styles.logo}
        resizeMode="contain" fadeDuration={0} onLoadEnd={onLogoReady} />
      <View style={styles.caption}>
        <Text style={styles.name} maxFontSizeMultiplier={1.3}>RePixel</Text>
        <Text style={styles.author} maxFontSizeMultiplier={1.3}>by Aidenyatko</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DED7FF' },
  logo: { width: 144, height: 144 },
  caption: { position: 'absolute', top: '50%', marginTop: 78, alignItems: 'center' },
  name: { color: colors.ink, fontSize: 30, fontWeight: '800' },
  author: { color: colors.ink, fontSize: 16, marginTop: 4 },
});
