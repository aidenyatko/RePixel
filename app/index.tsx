import { Link } from 'expo-router';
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
    isProcessing, isSaving, isSaved, busy, cancelling, percent } = usePhotoProcessor(t);
  const { visible, onLogoReady } = useColdStart(language !== null);
  if (visible) return <BrandedSplash onLogoReady={onLogoReady} />;
  if (!language) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brandRow}>
          <View style={styles.brand}>
            <Image source={require('../assets/icon.png')} style={styles.brandIcon} />
            <Text style={styles.title} adjustsFontSizeToFit numberOfLines={1}>RePixel</Text>
          </View>
          <View style={styles.headerActions}>
            <Link href="/faq" asChild>
              <Pressable accessibilityLabel={t.faq} accessibilityRole="link"
                style={styles.help} android_ripple={{ color: '#D7E1F3', radius: 24 }}>
                <Text style={styles.helpText} maxFontSizeMultiplier={1.5}>?</Text>
              </Pressable>
            </Link>
            <LanguagePicker language={language} title={t.language} closeLabel={t.close}
              disabled={busy} onSelect={chooseLanguage} />
          </View>
        </View>

        {photo ? (
          <PhotoPreview photo={photo} resultUri={resultUri} isSaved={isSaved} t={t} />
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={t.choose}
            disabled={busy} onPress={pickPhoto}
            style={styles.actionGroup}>
            {({ pressed }) => (
              <>
                <View style={[styles.card, styles.emptyPreview, pressed && styles.surfacePressed]}>
                  <Text accessible={false} style={styles.imageGlyph}>▧</Text>
                  <Text style={styles.emptyTitle}>{t.empty}</Text>
                </View>
                <View style={[styles.secondaryButton, pressed && styles.surfacePressed, busy && styles.disabled]}>
                  <Text style={styles.secondaryButtonText}>{t.choose}</Text>
                </View>
              </>
            )}
          </Pressable>
        )}

        {photo && !resultUri && !isProcessing ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={startProcessing}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, busy && styles.disabled]}>
            <Text style={styles.primaryButtonText}>{t.start}</Text>
          </Pressable>
        ) : null}

        {isProcessing ? (
          <ProgressBar percent={percent} cancel={cancel} cancelling={cancelling} t={t} />
        ) : null}

        {resultUri && !isSaved ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={saveToGallery}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, busy && styles.disabled]}>
            {isSaving ? <ActivityIndicator color="#FFFFFF" /> : null}
            <Text style={styles.primaryButtonText}>{isSaving ? t.saving : t.save}</Text>
          </Pressable>
        ) : null}

        {photo && !isProcessing ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={pickPhoto}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.surfacePressed, busy && styles.disabled]}>
            <Text style={styles.secondaryButtonText}>{t.another}</Text>
          </Pressable>
        ) : null}

        <Text style={styles.author}>by Aidenyatko</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
