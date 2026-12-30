import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguagePicker } from '../src/i18n/LanguagePicker';
import { useLanguage } from '../src/i18n/useLanguage';
import { usePhotoProcessor } from '../src/hooks/usePhotoProcessor';
import { PhotoPreview, ProgressBar } from '../src/components/PhotoViews';
import { styles } from '../src/theme';
import { BrandedSplash, useColdStart } from '../src/components/BrandedSplash';

export default function HomeScreen() {
  const { language, t, chooseLanguage } = useLanguage();
  const { photo, resultUri, pickPhoto, startProcessing, saveToGallery, cancel,
    isProcessing, isSaving, busy, cancelling, percent } = usePhotoProcessor(t);
  const { visible, onLogoReady } = useColdStart(language !== null);
  if (visible) return <BrandedSplash onLogoReady={onLogoReady} />;
  if (!language) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <View style={styles.brandRow}>
            <Image source={require('../assets/icon.png')} style={styles.brandIcon} />
            <View style={styles.brandText}>
              <Text style={styles.eyebrow}>{t.offline}</Text>
              <View style={styles.titleRow}>
                <Text style={styles.title}>RePixel</Text>
                <LanguagePicker language={language} title={t.language} closeLabel={t.close}
                  disabled={busy} onSelect={chooseLanguage} />
              </View>
            </View>
          </View>
          <Text style={styles.subtitle}>
            {t.intro}
          </Text>
        </View>

        <PhotoPreview photo={photo} resultUri={resultUri} t={t} />

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={pickPhoto}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, busy && styles.disabled]}
        >
          <Text style={styles.secondaryButtonText}>{photo ? t.another : t.choose}</Text>
        </Pressable>

        {photo && !resultUri && !isProcessing ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy} onPress={startProcessing}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.primaryButtonText}>{t.start}</Text>
          </Pressable>
        ) : null}

        {isProcessing ? (
          <ProgressBar percent={percent} cancel={cancel} cancelling={cancelling} t={t} />
        ) : null}

        {resultUri ? (
          <View style={styles.resultSection}>
            <View style={styles.successLabel}>
              <Text style={styles.successDot}>●</Text>
              <Text style={styles.successText}>{t.ready}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={saveToGallery}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, isSaving && styles.disabled]}
            >
              {isSaving ? <ActivityIndicator color="#FFFFFF" /> : null}
              <Text style={styles.primaryButtonText}>{isSaving ? t.saving : t.save}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.author}>by Aidenyatko</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
