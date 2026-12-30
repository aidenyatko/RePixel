import { Image, Pressable, Text, View } from 'react-native';
import { styles } from '../theme';
import type en from '../i18n/en.json';
import type { Photo } from '../processing/imagePipeline';

export function PhotoPreview({ photo, resultUri, isSaved, t }: {
  photo: Photo; resultUri: string | null; isSaved: boolean; t: typeof en;
}) {
  return (
    <View style={styles.card}>
      <Image resizeMode="contain" source={{ uri: resultUri ?? photo.uri }} style={styles.preview} />
      {resultUri ? (
        <Text accessibilityLiveRegion="polite" style={styles.successText}>{isSaved ? t.saved : t.ready}</Text>
      ) : (
        <Text style={styles.fileName}>{photo.name}</Text>
      )}
    </View>
  );
}

export function ProgressBar({ percent, cancel, cancelling, t }: {
  percent: number; cancel: () => void; cancelling: boolean; t: typeof en;
}) {
  const progressWidth = (percent + '%') as `${number}%`;
  return (
    <View style={styles.actionGroup}>
      <View accessibilityRole="progressbar" accessibilityLabel={t.processing} accessibilityValue={{ min: 0, max: 100, now: percent }} style={styles.progressCard}>
        <View style={styles.progressLabels}>
          <Text style={styles.progressTitle}>{cancelling ? t.cancelling : t.processing}</Text>
          <Text style={styles.progressPercent}>{percent}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
      </View>
      <Pressable accessibilityRole="button" disabled={cancelling} onPress={cancel}
        style={({ pressed }) => [styles.secondaryButton, pressed && styles.surfacePressed]}>
        <Text style={styles.secondaryButtonText}>{cancelling ? t.cancelling : t.cancel}</Text>
      </Pressable>
    </View>
  );
}
