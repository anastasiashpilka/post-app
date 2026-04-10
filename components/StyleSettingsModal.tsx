import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';
import {
  Alert,
  Dimensions,
  Image,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { ThemeColors, useTheme } from '../contexts/ThemeContext';
import { TypographyConfig } from '../src/types/index';

// ─── Slide Geometry (mirrors CarouselCard) ────────────────────────────────────

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.85;
const CARD_H = CARD_W * 1.35;
const CARD_PAD = 20;
const TEXT_H = CARD_H - CARD_PAD * 2;

// Conservative per-device font ceilings: the point at which additional size
// pushes content off the slide and the slider stops being useful.
export const MAX_TITLE_FS = Math.max(22, Math.floor((TEXT_H * 0.29) / 2.6));
export const MAX_BODY_FS = Math.max(16, Math.floor((TEXT_H * 0.56) / 5.6));
export const MAX_LINE_H = Math.round(MAX_BODY_FS * 2.2);
const MIN_TITLE_FS = 12;
const MIN_BODY_FS = 9;
const MIN_LINE_H = 12;

// ─── Fonts ────────────────────────────────────────────────────────────────────

const FONTS: { name: string; value: string }[] = [
  { name: 'System', value: 'System' },
  { name: 'Serif', value: 'Georgia' },
  { name: 'Mono', value: 'Courier New' },
  { name: 'Modern', value: 'Helvetica' },
  { name: 'Clean', value: 'Verdana' },
  { name: 'Chic', value: 'Avenir-Light' },
  { name: 'Classic', value: 'Times New Roman' },
  { name: 'Book', value: 'Palatino' },
  { name: 'Hand', value: 'Chalkboard SE' },
  { name: 'Marker', value: 'Marker Felt' },
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface StyleSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  bgColor: string;
  setBgColor: (c: string, applyToAll: boolean) => void;
  highlightColor: string;
  setHighlightColor: (c: string, applyToAll: boolean) => void;
  textColor: string;
  setTextColor: (c: string, applyToAll: boolean) => void;
  typography: TypographyConfig;
  setTypography: (t: TypographyConfig, applyToAll: boolean) => void;
  bgType: 'solid' | 'photo';
  setBgType: (t: 'solid' | 'photo', applyToAll: boolean) => void;
  bgImage: string | null;
  setBgImage: (img: string | null, applyToAll: boolean) => void;
  mode?: 'background' | 'text' | 'all';
  titleTypography?: Partial<TypographyConfig>;
  setTitleTypography?: (t: Partial<TypographyConfig>, applyToAll: boolean) => void;
  onApplyToAll?: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns a normalized #RRGGBB string if valid, or null. */
function parseHex(raw: string): string | null {
  const s = raw.trim().replace(/^#/, '');
  return /^[0-9A-Fa-f]{6}$/.test(s) ? `#${s.toUpperCase()}` : null;
}

function hueToHex(hue: number): string {
  const s = 100, l = 50;
  const a = s * Math.min(l, 100 - l) / 100;
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const v = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * v / 100).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

// ─── SectionLabel ─────────────────────────────────────────────────────────────

function SectionLabel({ text, color }: { text: string; color: string }) {
  return <Text style={[styles.sectionLabel, { color }]}>{text}</Text>;
}

// ─── Segmented control ────────────────────────────────────────────────────────

interface SegmentedProps<T extends string> {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  colors: ThemeColors;
}
function Segmented<T extends string>({ options, value, onChange, colors }: SegmentedProps<T>) {
  return (
    <View style={[styles.segmented, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {options.map(o => (
        <TouchableOpacity
          key={o.id}
          onPress={() => { Haptics.selectionAsync(); onChange(o.id); }}
          style={[styles.segTab, value === o.id && { backgroundColor: colors.primarySubtle }]}
        >
          <Text style={[styles.segText, {
            color: value === o.id ? colors.primary : colors.textMuted,
            fontWeight: value === o.id ? '700' : '400',
          }]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Unified font picker (Title / Body toggle) ───────────────────────────────

interface UnifiedFontPickerProps {
  target: 'title' | 'body';
  onTargetChange: (t: 'title' | 'body') => void;
  titleFont: string;
  bodyFont: string;
  onSelectTitle: (v: string) => void;
  onSelectBody: (v: string) => void;
  colors: ThemeColors;
}
function UnifiedFontPicker({ target, onTargetChange, titleFont, bodyFont, onSelectTitle, onSelectBody, colors }: UnifiedFontPickerProps) {
  const activeFont = target === 'title' ? titleFont : bodyFont;
  const onSelect = target === 'title' ? onSelectTitle : onSelectBody;
  return (
    <View style={styles.fontGroup}>
      {/* Toggle */}
      <View style={[styles.fontToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {(['title', 'body'] as const).map(t => (
          <TouchableOpacity
            key={t}
            onPress={() => { Haptics.selectionAsync(); onTargetChange(t); }}
            style={[styles.fontToggleTab, target === t && { backgroundColor: colors.primarySubtle }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: target === t ? colors.primary : colors.textMuted }}>
              {t === 'title' ? 'Title' : 'Body'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {/* Font pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.fontScroll}>
          {FONTS.map(f => {
            const active = activeFont === f.value;
            return (
              <TouchableOpacity
                key={f.value}
                onPress={() => { Haptics.selectionAsync(); onSelect(f.value); }}
                style={[styles.fontPill, {
                  backgroundColor: active ? colors.primarySubtle : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                }]}
              >
                <Text style={{ fontSize: 17, fontFamily: f.value, color: active ? colors.primary : colors.textMuted }}>Aa</Text>
                <Text style={{ fontSize: 9, marginTop: 2, color: active ? colors.primary : colors.textMuted, fontWeight: active ? '700' : '500' }}>
                  {f.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Slider row ───────────────────────────────────────────────────────────────

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  onChange: (v: number) => void;
  colors: ThemeColors;
}
function SliderRow({ label, value, min, max, step = 1, decimals = 0, onChange, colors }: SliderRowProps) {
  const displayValue = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  const atMax = value >= max - 0.001;

  return (
    <View style={styles.sliderRow}>
      {/* Label + current value */}
      <View style={styles.sliderMeta}>
        <Text style={[styles.sliderLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.sliderValue, { color: atMax ? '#F59E0B' : colors.primary }]}>
          {displayValue}
          {atMax && <Text style={styles.maxBadge}> max</Text>}
        </Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={min}
        maximumValue={max}
        value={value}
        step={step}
        onValueChange={onChange}
        minimumTrackTintColor={atMax ? '#F59E0B' : colors.primary}
        maximumTrackTintColor={colors.border}
        thumbTintColor={atMax ? '#F59E0B' : colors.primary}
      />
    </View>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────

export default function StyleSettingsModal({
  visible,
  onClose,
  bgColor,
  setBgColor,
  highlightColor,
  setHighlightColor,
  textColor,
  setTextColor,
  typography,
  setTypography,
  bgType,
  setBgType,
  bgImage,
  setBgImage,
  mode = 'all',
  titleTypography,
  setTitleTypography,
  onApplyToAll,
}: StyleSettingsModalProps) {
  const { colors } = useTheme();
  const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

  const [colorTarget, setColorTarget] = useState<'background' | 'text'>('background');
  const [fontTarget, setFontTarget] = useState<'title' | 'body'>('title');
  const [applyToAll, setApplyToAll] = useState(true);

  // Hex input state
  const [hexInput, setHexInput] = useState('');
  const hexRef = useRef<TextInput>(null);

  // Keyboard avoidance — Reanimated shared value (layout property, separate from sheet animation)
  const kbBottom = useSharedValue(0);
  const kbStyle = useAnimatedStyle(() => { 'worklet'; return { bottom: kbBottom.value }; });

  const scrollRef = useRef<ScrollView>(null);

  // Dismiss keyboard + clear hex on close
  useEffect(() => {
    if (!visible) {
      Keyboard.dismiss();
      setHexInput('');
    }
  }, [visible]);

  // ── Keyboard avoidance ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!isRendered) return;
    const willShow = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const willHide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = Keyboard.addListener(willShow, (e) => {
      const duration = Platform.OS === 'ios' ? (e.duration ?? 250) : 200;
      kbBottom.value = withTiming(e.endCoordinates.height, { duration }, (finished?: boolean) => {
        if (finished) runOnJS(() => { scrollRef.current?.scrollToEnd({ animated: true }); })();
      });
    });

    const onHide = Keyboard.addListener(willHide, (e) => {
      const duration = Platform.OS === 'ios' ? (e.duration ?? 200) : 200;
      kbBottom.value = withTiming(0, { duration });
    });

    return () => { onShow.remove(); onHide.remove(); };
  }, [isRendered]);

  // ── Pre-select tab based on mode ────────────────────────────────────────────
  useEffect(() => {
    if (mode === 'background' || mode === 'all') setColorTarget('background');
    else if (mode === 'text') setColorTarget('text');
  }, [mode, visible]);

  // ── Color handlers ──────────────────────────────────────────────────────────
  const applyColor = useCallback((color: string) => {
    Haptics.selectionAsync();
    if (colorTarget === 'background') setBgColor(color, applyToAll);
    else setTextColor(color, applyToAll);
  }, [colorTarget, applyToAll, setBgColor, setTextColor]);

  const currentColor = colorTarget === 'background' ? bgColor : textColor;

  // ── Image picker ────────────────────────────────────────────────────────────
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow access to your photo library in Settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1.35],
      quality: 1,
    });
    if (!result.canceled && result.assets.length > 0) {
      setBgImage(result.assets[0].uri, applyToAll);
      setBgType('photo', applyToAll);
    }
  };

  // ── Custom hex ──────────────────────────────────────────────────────────────
  const handleHexChange = (raw: string) => {
    setHexInput(raw);
    const hex = parseHex(raw);
    if (hex) applyColor(hex);
  };

  // Reset hex field when switching color targets so the input shows a fresh state
  useEffect(() => {
    setHexInput('');
  }, [colorTarget]);

  if (!isRendered) return null;

  // Section visibility flags
  const showBg = mode !== 'text';
  const showColor = !(mode === 'background' && bgType === 'photo');
  const showTypo = mode !== 'background';

  // Color target options based on mode
  const colorTargetOptions =
    mode === 'all'
      ? [{ id: 'background' as const, label: 'Background' }, { id: 'text' as const, label: 'Text' }]
      : mode === 'text'
        ? [{ id: 'text' as const, label: 'Text Color' }]
        : [];

  return (
    <Modal visible={isRendered} transparent animationType="none" onRequestClose={onClose}>

      {/* ── Backdrop ─────────────────────────────────────────────────────────── */}
      <Animated.View style={[StyleSheet.absoluteFillObject, styles.backdrop, backdropStyle]}>
        <TouchableOpacity
          style={StyleSheet.absoluteFillObject}
          activeOpacity={1}
          onPress={() => { Keyboard.dismiss(); onClose(); }}
        />
      </Animated.View>

      {/* ── Keyboard-aware container ─────────────────────────────────────────── */}
      {/* Reanimated `bottom` shifts the sheet above the keyboard.               */}
      {/* The inner sheet uses native driver for its slide transform separately. */}
      <Animated.View
        pointerEvents="box-none"
        style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, kbStyle]}
      >
        {/* ── Sheet ── */}
        <Animated.View
          style={[styles.sheet, { backgroundColor: colors.background }, sheetStyle]}
        >
          {/* Handle zone — swipe here to dismiss */}
          <GestureDetector gesture={dismissGesture}>
            <View style={styles.dragZone}>
              <View style={[styles.handle, { backgroundColor: colors.handle }]} />
            </View>
          </GestureDetector>

          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {mode === 'background' ? 'Background' : mode === 'text' ? 'Text Style' : 'Style'}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={[styles.doneText, { color: colors.primary }]}>Done</Text>
            </TouchableOpacity>
          </View>

          {/* Apply to all */}
          <View style={[styles.applyRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.applyLabel, { color: colors.textSecondary }]}>Apply to all slides</Text>
              <Text style={[styles.applySubLabel, { color: colors.textMuted }]}>
                {applyToAll ? 'All slides' : 'This slide only'}
              </Text>
            </View>
            <Switch
              value={applyToAll}
              onValueChange={(val) => {
                setApplyToAll(val);
                if (val && onApplyToAll) onApplyToAll();
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Apply changes to all slides"
              accessibilityRole="switch"
              accessibilityState={{ checked: applyToAll }}
            />
          </View>

          {/* ── Scrollable body ──────────────────────────────────────────────── */}
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >

            {/* ═══ BACKGROUND SECTION ═══════════════════════════════════════ */}
            {showBg && (
              <View style={styles.section}>
                <SectionLabel text="BACKGROUND" color={colors.textMuted} />
                <Segmented
                  options={[{ id: 'solid' as const, label: 'Fill' }, { id: 'photo' as const, label: 'Photo' }]}
                  value={bgType}
                  onChange={v => setBgType(v, applyToAll)}
                  colors={colors}
                />

                {/* ── Photo picker ──────────────────────────────────── */}
                {bgType === 'photo' && (
                  <View style={styles.photoPicker}>
                    <TouchableOpacity
                      onPress={pickImage}
                      style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      {bgImage
                        ? <Image source={{ uri: bgImage }} style={styles.photoPreview} />
                        : <Text style={[styles.photoBtnLabel, { color: colors.textMuted }]}>+ Select from gallery</Text>
                      }
                    </TouchableOpacity>
                    {bgImage && (
                      <TouchableOpacity onPress={() => setBgImage(null, applyToAll)} style={{ marginTop: 8 }}>
                        <Text style={styles.removePhoto}>Remove Photo</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

              </View>
            )}

            {/* ═══ COLOR SECTION ════════════════════════════════════════════ */}
            {showColor && (
              <View style={styles.section}>
                <SectionLabel text={mode === 'background' ? 'COLOR' : 'COLORS'} color={colors.textMuted} />

                {/* Target tabs (only when multiple targets exist) */}
                {colorTargetOptions.length > 1 && (
                  <Segmented
                    options={colorTargetOptions}
                    value={colorTarget}
                    onChange={setColorTarget}
                    colors={colors}
                  />
                )}

                {/* ── Hue gradient slider ─────────────────────────────────── */}
                {/* hueWrap is 44px tall (touch target). The gradient track     */}
                {/* is only 8px tall and centered — slider thumb rides on it.   */}
                <View style={styles.hueWrap}>
                  <View style={styles.hueTrackContainer} pointerEvents="none">
                    <LinearGradient
                      colors={['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={StyleSheet.absoluteFillObject}
                    />
                  </View>
                  <Slider
                    style={StyleSheet.absoluteFillObject}
                    minimumValue={0}
                    maximumValue={360}
                    onValueChange={v => applyColor(hueToHex(v))}
                    minimumTrackTintColor="transparent"
                    maximumTrackTintColor="transparent"
                    thumbTintColor="#FFFFFF"
                  />
                </View>

                {/* ── Hex input ───────────────────────────────────────────── */}
                {/* Swatch shows live color. Counter appears while typing.    */}
                <View style={[styles.hexRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.hexPreview, { backgroundColor: currentColor, borderColor: colors.border }]} />
                  <Text style={[styles.hexHash, { color: colors.textMuted }]}>#</Text>
                  <TextInput
                    ref={hexRef}
                    value={hexInput.replace(/^#/, '')}
                    onChangeText={raw => handleHexChange(raw.replace(/^#/, ''))}
                    onSubmitEditing={() => Keyboard.dismiss()}
                    placeholder="RRGGBB"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    returnKeyType="done"
                    maxLength={6}
                    style={[styles.hexInput, { color: colors.text }]}
                  />
                  {/* Compact counter — only visible while typing */}
                  {hexInput.length > 0 && (
                    <View style={[
                      styles.hexCounter,
                      {
                        backgroundColor: hexInput.length === 6 ? colors.primarySubtle : colors.background,
                        borderColor: hexInput.length === 6 ? colors.primary : colors.border,
                      },
                    ]}>
                      <Text style={[styles.hexCounterText, { color: hexInput.length === 6 ? colors.primary : colors.textMuted }]}>
                        {hexInput.length === 6 ? '✓' : `${hexInput.length}/6`}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* ═══ TYPOGRAPHY SECTION ═══════════════════════════════════════ */}
            {showTypo && (
              <View style={styles.section}>
                <SectionLabel text="TYPOGRAPHY" color={colors.textMuted} />

                {/* ── Font family + context-aware size ────────────── */}
                <UnifiedFontPicker
                  target={fontTarget}
                  onTargetChange={setFontTarget}
                  titleFont={titleTypography?.fontFamily ?? typography.fontFamily}
                  bodyFont={typography.fontFamily}
                  onSelectTitle={v => setTitleTypography?.({ ...titleTypography, fontFamily: v }, applyToAll)}
                  onSelectBody={v => setTypography({ ...typography, fontFamily: v }, applyToAll)}
                  colors={colors}
                />

                {/* ── Size slider — only for the active element ─── */}
                {fontTarget === 'title' ? (
                  <SliderRow
                    label="Title size"
                    value={titleTypography?.fontSize ?? Math.round(typography.fontSize * 1.25)}
                    min={MIN_TITLE_FS}
                    max={MAX_TITLE_FS}
                    onChange={v => setTitleTypography?.({ ...titleTypography, fontSize: v }, applyToAll)}
                    colors={colors}
                  />
                ) : (
                  <SliderRow
                    label="Body size"
                    value={typography.fontSize}
                    min={MIN_BODY_FS}
                    max={MAX_BODY_FS}
                    onChange={v => setTypography({ ...typography, fontSize: v }, applyToAll)}
                    colors={colors}
                  />
                )}

                {/* ── Letter spacing ────────────────────────────────── */}
                <SliderRow
                  label="Letter spacing"
                  value={typography.letterSpacing ?? 0}
                  min={-2}
                  max={10}
                  step={0.5}
                  decimals={1}
                  onChange={v => setTypography({ ...typography, letterSpacing: v }, applyToAll)}
                  colors={colors}
                />

              </View>
            )}

          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: SHEET_BACKDROP_COLOR,
  },

  // ── Sheet ──────────────────────────────────────────────────────────────────
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: SCREEN_H * 0.45,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 20,
  },
  dragZone: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
    // Wide invisible touch target for the dismiss gesture
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  doneText: {
    fontSize: 16,
    fontWeight: '600',
  },
  applyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  applyLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  applySubLabel: {
    fontSize: 11,
    marginTop: 1,
  },

  scrollBody: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  // ── Sections ────────────────────────────────────────────────────────────────
  section: {
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 10,
  },

  // ── Segmented control ───────────────────────────────────────────────────────
  segmented: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    marginBottom: 12,
  },
  segTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segText: {
    fontSize: 13,
  },

  // ── Photo picker ────────────────────────────────────────────────────────────
  photoPicker: {
    marginBottom: 12,
  },
  photoBtn: {
    height: 100,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  photoBtnLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  removePhoto: {
    color: '#EF4444',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },

  // ── Hue gradient slider ─────────────────────────────────────────────────────
  // hueWrap: tall touch area, no overflow:hidden so thumb is never clipped.
  // hueTrackContainer: thin pill (8 px) centered inside the touch area.
  hueWrap: {
    height: 44,
    marginBottom: 10,
    position: 'relative',
    justifyContent: 'center',
  },
  hueTrackContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 18,       // (44 - 8) / 2
    bottom: 18,
    borderRadius: 4,
    overflow: 'hidden',
  },
  // ── Custom hex input ────────────────────────────────────────────────────────
  // The hex row: TextInput + live preview square + character counter
  hexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
    marginBottom: 4,
  },
  hexInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.5,
    height: 28,
    padding: 0,
  },
  // Small square that previews the entered hex color in real-time
  hexPreview: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
  },
  // Inline character counter badge inside hex row
  hexCounter: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 36,
    alignItems: 'center',
  },
  hexCounterText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // ── Font pickers ─────────────────────────────────────────────────────────────
  fontGroup: {
    marginBottom: 10,
  },
  fontScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  fontPill: {
    width: 62,
    height: 54,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Sliders ──────────────────────────────────────────────────────────────────
  sliderRow: {
    marginBottom: 6,
  },
  sliderMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 2,
  },
  sliderLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  sliderValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  maxBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: '#F59E0B',
  },
  slider: {
    width: '100%',
    height: 32,
    marginHorizontal: -8,
  },

  hexHash: {
    fontSize: 15,
    fontWeight: '600',
    paddingRight: 2,
  },

  // ── Unified font toggle ───────────────────────────────────────────────────────
  fontToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  fontToggleTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 7,
  },

});
