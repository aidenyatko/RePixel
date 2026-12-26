import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../src/i18n/useLanguage';
import { styles } from '../src/theme';

export default function FaqScreen() {
  const { language, t } = useLanguage();
  if (!language) return null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {[
          [t.whatQuestion, t.intro],
          [t.whereQuestion, t.offline],
          [t.limitsQuestion, t.formats],
          [t.repixelQuestion, t.repixelAnswer],
        ].map(([question, answer]) => (
          <View style={[styles.card, styles.faqItem]} key={question}>
            <Text accessibilityRole="header" style={styles.question}>{question}</Text>
            <Text style={styles.subtitle}>{answer}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
