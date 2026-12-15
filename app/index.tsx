import { useLanguage } from '../src/i18n/useLanguage';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  detectInitialFormat,
  pipelineSteps,
  processImage,
} from '../src/processing/imagePipeline';

type SelectedPhoto = {
  name: string;
  uri: string;
  mimeType?: string | null;
};

export default function HomeScreen() {
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);
  const [resultUri, setResultUri] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { language, t, chooseLanguage } = useLanguage();
  if (!language) return null;
  const pickPhoto = async () => {
    try {
      const selection = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });

      if (selection.canceled || !selection.assets.length) {
        return;
      }

      const selected = selection.assets[0];
      setPhoto({
        name: selected.name,
        uri: selected.uri,
        mimeType: selected.mimeType,
      });
      setResultUri(null);
      setCompletedSteps(0);
    } catch {
      Alert.alert(t.openError, t.openRetry);
    }
  };

  const startProcessing = async () => {
    if (!photo || isProcessing) {
      return;
    }

    setIsProcessing(true);
    setResultUri(null);
    setCompletedSteps(0);

    try {
      const initialFormat = detectInitialFormat(photo.mimeType, photo.name);
      const uri = await processImage(photo.uri, initialFormat, (step) => {
        setCompletedSteps(step);
      });
      setResultUri(uri);
    } catch {
      Alert.alert(
        t.processError,
        t.invalid,
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const saveToGallery = async () => {
    if (!resultUri || isSaving) {
      return;
    }

    setIsSaving(true);

    try {
      const needsPermission = Platform.OS === 'android' && Platform.Version < 29;
      if (needsPermission && !(await requestPermissionsAsync(true)).granted) {
        Alert.alert(
          t.permission,
          t.allow,
        );
        return;
      }

      await Asset.create(resultUri);
      Alert.alert(t.done, t.saved);
    } catch {
      Alert.alert(t.saveError, t.retry);
    } finally {
      setIsSaving(false);
    }
  };

  const progressWidth = `${(completedSteps / pipelineSteps.length) * 100}%` as `${number}%`;
  const activeStep = pipelineSteps[Math.min(completedSteps, pipelineSteps.length - 1)];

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
                <Pressable accessibilityRole="button" accessibilityLabel={t.language}
                  disabled={isProcessing || isSaving} hitSlop={5} onPress={chooseLanguage}
                  style={styles.languageButton}>
                  <Text style={styles.languageText}>{language.toUpperCase()} ▾</Text>
                </Pressable>
              </View>
            </View>
          </View>
          <Text style={styles.subtitle}>
            {t.intro}
          </Text>
        </View>

        <View style={styles.card}>
          {photo ? (
            <Image resizeMode="contain" source={{ uri: resultUri ?? photo.uri }} style={styles.preview} />
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.imageGlyph}>▧</Text>
              <Text style={styles.emptyTitle}>{t.empty}</Text>
              <Text style={styles.emptyHint}>{t.formats}</Text>
            </View>
          )}
          {photo ? <Text style={styles.fileName} numberOfLines={1}>{resultUri ? t.result : photo.name}</Text> : null}
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={isProcessing || isSaving}
          onPress={pickPhoto}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, (isProcessing || isSaving) && styles.disabled]}
        >
          <Text style={styles.secondaryButtonText}>{photo ? t.another : t.choose}</Text>
        </Pressable>

        {photo && !resultUri ? (
          <Pressable
            accessibilityRole="button"
            disabled={isProcessing}
            onPress={startProcessing}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, isProcessing && styles.disabled]}
          >
            {isProcessing ? <ActivityIndicator color="#FFFFFF" /> : null}
            <Text style={styles.primaryButtonText}>{isProcessing ? t.processing : t.start}</Text>
          </Pressable>
        ) : null}

        {isProcessing ? (
          <View accessibilityLiveRegion="polite" style={styles.progressCard}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressTitle}>{t.step} {Math.min(completedSteps + 1, pipelineSteps.length)} {t.of} {pipelineSteps.length}</Text>
              <Text style={styles.progressPercent}>{Math.round((completedSteps / pipelineSteps.length) * 100)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
            <Text style={styles.stageLabel}>{t[activeStep.label]}</Text>
          </View>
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

        <View style={styles.stepsCard}>
          <Text style={styles.stepsHeading}>{t.steps}</Text>
          {pipelineSteps.map((step, index) => (
            <View key={`${index}-${step.label}`} style={styles.stepRow}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <Text style={styles.stepText}>{t[step.label]}</Text>
              {completedSteps > index ? <Text style={styles.stepCheck}>✓</Text> : null}
            </View>
          ))}
        </View>
        <Text style={styles.author}>{t.author}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F5F8',
  },
  content: {
    padding: 22,
    paddingBottom: 36,
    gap: 14,
  },
  heading: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandIcon: { width: 54, height: 54, borderRadius: 14 },
  brandText: { flex: 1 },
  eyebrow: {
    color: '#5070A5',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  languageButton: { backgroundColor: '#E2EAF9', paddingHorizontal: 13, paddingVertical: 10, borderRadius: 13, marginTop: 5 },
  languageText: { color: '#24477D', fontSize: 14, fontWeight: '700' },
  title: {
    color: '#14243B',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 8,
  },
  subtitle: {
    color: '#68778B',
    fontSize: 15,
    lineHeight: 21,
    marginTop: 5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E7EF',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: 250,
    backgroundColor: '#E8EDF4',
    resizeMode: 'contain',
  },
  emptyPreview: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  imageGlyph: {
    color: '#5E7EAF',
    fontSize: 46,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#263A56',
    fontSize: 17,
    fontWeight: '700',
  },
  emptyHint: {
    color: '#7C899A',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
  fileName: {
    color: '#627187',
    fontSize: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2459C5',
    borderRadius: 15,
    flexDirection: 'row',
    gap: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D7DFEA',
    borderRadius: 15,
    borderWidth: 1,
  },
  secondaryButtonText: {
    color: '#294466',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.55,
  },
  progressCard: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E7EF',
    borderRadius: 16,
    borderWidth: 1,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressTitle: {
    color: '#263A56',
    fontSize: 14,
    fontWeight: '700',
  },
  progressPercent: {
    color: '#2459C5',
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#E8EDF5',
    borderRadius: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3974E8',
    borderRadius: 8,
  },
  stageLabel: {
    color: '#65758B',
    fontSize: 13,
    marginTop: 10,
  },
  resultSection: {
    gap: 10,
  },
  successLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 3,
  },
  successDot: {
    color: '#16845B',
    fontSize: 13,
  },
  successText: {
    color: '#267052',
    fontSize: 14,
    fontWeight: '700',
  },
  author: { textAlign: 'center', color: '#526580', fontSize: 13, paddingVertical: 8 },
  stepsCard: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E7EF',
    borderRadius: 16,
    borderWidth: 1,
    gap: 11,
  },
  stepsHeading: {
    color: '#8290A2',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  stepRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  stepNumber: {
    color: '#5677A8',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    width: 20,
  },
  stepText: {
    color: '#354960',
    flex: 1,
    fontSize: 13,
  },
  stepCheck: {
    color: '#16845B',
    fontSize: 15,
    fontWeight: '800',
  },
});
