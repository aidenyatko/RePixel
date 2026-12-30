import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { languages, type Language } from './useLanguage';

type Props = {
  language: Language;
  title: string;
  closeLabel: string;
  disabled: boolean;
  onSelect: (code: Language) => Promise<void>;
};

export function LanguagePicker({ language, title, closeLabel, disabled, onSelect }: Props) {
  const [visible, setVisible] = useState(false);
  const trigger = useRef<React.ComponentRef<typeof Pressable>>(null);
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const [anchor, setAnchor] = useState(0);
  const menuBottom = height - insets.bottom - 12;
  const menuTop = anchor + 200 * fontScale <= menuBottom ? anchor : insets.top + 12;
  function open() {
    trigger.current?.measureInWindow((_x, y, _w, h) => {
      setAnchor(y + h + 8);
      setVisible(true);
    });
  }
  const close = () => setVisible(false);

  return (
    <>
      <Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={title + ', ' + languages[language]}
        disabled={disabled} hitSlop={5} onPress={open}
        style={({ pressed }) => [s.trigger, pressed && s.pressed]}>
        <View style={s.globe}>
          <View style={s.meridian} />
          <View style={s.equator} />
        </View>
        <Text style={s.current}>{language.toUpperCase()}</Text>
        <View style={s.arrow} />
      </Pressable>
      <Modal transparent statusBarTranslucent visible={visible} animationType="fade" onRequestClose={close}>
        <View style={s.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} style={StyleSheet.absoluteFill} onPress={close} />
          <View style={[s.menu, {
            top: menuTop,
            right: insets.right + 22,
            maxHeight: menuBottom - menuTop,
            width: Math.min(234 * Math.max(1, fontScale), width - insets.left - insets.right - 44),
          }]}>
            <ScrollView contentContainerStyle={s.options} bounces={false}>
              {(Object.keys(languages) as Language[]).map(code => {
                const selected = code === language;
                return (
                  <Pressable key={code} accessibilityRole="radio" accessibilityState={{ checked: selected }}
                    accessibilityLabel={languages[code]} onPress={() => {
                      close();
                      if (!selected) void onSelect(code);
                    }}
                    style={({ pressed }) => [s.row, selected && s.selected, pressed && s.pressed]}>
                    <View style={[s.badge, selected && s.blue]}>
                      <Text style={[s.code, selected && s.white]}>{code.toUpperCase()}</Text>
                    </View>
                    <Text style={[s.name, selected && s.active]}>{languages[code]}</Text>
                    {selected && <View style={s.tick}><View style={s.check} /></View>}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFFFFF', borderColor: '#D7E1F3', borderWidth: 1, paddingHorizontal: 12, minHeight: 48, borderRadius: 24, marginLeft: 'auto' },
  globe: { height: 17, width: 17, borderWidth: 1.5, borderRadius: 9, borderColor: '#2459C5', alignItems: 'center', justifyContent: 'center' },
  meridian: { width: 8, height: 15, borderRadius: 6, borderWidth: 1, borderColor: '#2459C5' },
  equator: { position: 'absolute', width: 15, height: 1, backgroundColor: '#2459C5' },
  current: { color: '#24477D', fontWeight: '700', fontSize: 14 },
  arrow: { width: 7, height: 7, borderColor: '#436199', borderRightWidth: 1.6, borderBottomWidth: 1.6, transform: [{ rotate: '45deg' }], marginBottom: 4 },
  pressed: { opacity: 0.65 },
  overlay: { flex: 1, backgroundColor: 'rgba(10,25,52,0.16)' },
  menu: { position: 'absolute', backgroundColor: 'white', borderRadius: 20, padding: 7, elevation: 10 },
  options: { gap: 3 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14 },
  selected: { backgroundColor: '#EFF5FF', borderColor: '#90B6FF' },
  badge: { paddingHorizontal: 3, minWidth: 34, minHeight: 34, borderRadius: 12, backgroundColor: '#F0F3FA', alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 13, fontWeight: '800', color: '#506488' },
  blue: { backgroundColor: '#2459C5' },
  white: { color: 'white' },
  name: { flex: 1, color: '#213651', fontSize: 16, fontWeight: '600' },
  active: { color: '#194DAC' },
  tick: { width: 23, height: 23, backgroundColor: '#2459C5', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  check: { width: 6, height: 11, borderRightWidth: 2, borderBottomWidth: 2, borderColor: 'white', transform: [{ rotate: '45deg' }], marginBottom: 3 },
});
