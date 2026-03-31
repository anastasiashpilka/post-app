/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — ReelsView
 *
 * ENTRANCE  (component mounts)
 *     0ms   root view  fadeIn(0→1, 220ms) + slideUp(Y:20→0, spring)
 *
 * REGENERATE SHEET  (delegated to useSheetAnimation)
 *     0ms   backdrop fades in / sheet springs up
 *   CLOSE   backdrop out ‖ sheet slides down
 *
 * SKELETON SHIMMER  (while isRegenerating)
 *   opacity oscillates 0.5 ↔ 0.95 (700ms per phase)
 * ───────────────────────────────────────────────────────────── */

import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReelScene, ReelStyle, REEL_STYLES } from '../services/aiService';
import { useTheme } from '../contexts/ThemeContext';
import { useSheetAnimation, SHEET_BACKDROP_COLOR } from '../hooks/useSheetAnimation';

// ─── Constants ────────────────────────────────────────────────────────────────

const WORDS_PER_SEC = 2.5;
const ENTRANCE_DURATION = 220;
const ENTRANCE_SPRING = { damping: 22, stiffness: 200 } as const;
const ENTRANCE_Y = 20;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sceneDuration(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_SEC));
}

function totalDuration(scenes: ReelScene[]): number {
  return scenes.reduce((sum, s) => sum + sceneDuration(s.text), 0);
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ReelsViewProps {
  scenes: ReelScene[];
  style: ReelStyle;
  isRegenerating: boolean;
  onBack: () => void;
  onRegenerate: (style: ReelStyle) => void;
  onScenesChange: (scenes: ReelScene[]) => void;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonReels() {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.95] });

  return (
    <Animated.View style={{ opacity }}>
      {[0, 1, 2, 3].map(i => (
        <View
          key={i}
          style={[skeletonStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={skeletonStyles.topRow}>
            <View style={[skeletonStyles.badge, { backgroundColor: colors.handle }]} />
            <View style={[skeletonStyles.timingBadge, { backgroundColor: colors.handle }]} />
          </View>
          {[0, 1].map(j => (
            <View
              key={j}
              style={[skeletonStyles.line, { backgroundColor: colors.handle, width: j === 1 ? '70%' : '95%' as any }]}
            />
          ))}
        </View>
      ))}
    </Animated.View>
  );
}

const skeletonStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  badge: { width: 48, height: 14, borderRadius: 7 },
  timingBadge: { width: 28, height: 14, borderRadius: 7 },
  line: { height: 14, borderRadius: 7, marginBottom: 10 },
});

// ─── Spinning icon ────────────────────────────────────────────────────────────

function SpinningIcon({ color }: { color: string }) {
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 900, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [rotation]);
  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Ionicons name="sync-outline" size={17} color={color} />
    </Animated.View>
  );
}

// ─── Regenerate sheet ─────────────────────────────────────────────────────────

interface RegenerateSheetProps {
  visible: boolean;
  currentStyle: ReelStyle;
  onClose: () => void;
  onRegenerate: (style: ReelStyle) => void;
}

function ReelRegenerateSheet({ visible, currentStyle, onClose, onRegenerate }: RegenerateSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

  const [selectedId, setSelectedId] = useState(currentStyle.id);

  useEffect(() => {
    if (visible) setSelectedId(currentStyle.id);
  }, [visible, currentStyle.id]);

  const selectedStyle = REEL_STYLES.find(s => s.id === selectedId) ?? currentStyle;

  const handleConfirm = useCallback(() => {
    onClose();
    onRegenerate(selectedStyle);
  }, [selectedStyle, onClose, onRegenerate]);

  if (!isRendered) return null;

  return (
    <Modal visible={isRendered} transparent animationType="none">
      <Reanimated.View
        style={[StyleSheet.absoluteFillObject, { backgroundColor: SHEET_BACKDROP_COLOR }, backdropStyle]}
        pointerEvents="none"
      />
      <GestureDetector gesture={dismissGesture}>
        <Reanimated.View
          style={[
            regenSheetStyles.sheet,
            sheetStyle,
            { backgroundColor: colors.surfaceElevated, paddingBottom: insets.bottom + 16 },
          ]}
        >
          <View style={[regenSheetStyles.handle, { backgroundColor: colors.handle }]} />
          <Text style={[regenSheetStyles.title, { color: colors.text }]}>Regenerate reel</Text>

          <View style={[regenSheetStyles.warningRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
            <Text style={[regenSheetStyles.warningText, { color: colors.textMuted }]}>
              Replaces the current reel
            </Text>
          </View>

          <View style={regenSheetStyles.pillGrid}>
            {REEL_STYLES.map(s => {
              const sel = selectedId === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    regenSheetStyles.pill,
                    {
                      borderColor: sel ? colors.action : colors.border,
                      backgroundColor: sel ? colors.primarySubtle : colors.surface,
                    },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setSelectedId(s.id); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={s.name}
                >
                  <Text
                    style={[
                      regenSheetStyles.pillText,
                      { color: sel ? colors.action : colors.textSecondary },
                      sel && { fontWeight: '700' },
                    ]}
                  >
                    {s.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[regenSheetStyles.styleDesc, { color: colors.textMuted }]}>
            {selectedStyle.description}
          </Text>

          <TouchableOpacity
            style={[regenSheetStyles.cta, { backgroundColor: colors.action }]}
            onPress={handleConfirm}
            accessibilityRole="button"
            accessibilityLabel={selectedId === currentStyle.id ? 'Regenerate' : `Switch to ${selectedStyle.name}`}
          >
            <Ionicons name="sparkles" size={16} color={colors.background} />
            <Text style={[regenSheetStyles.ctaText, { color: colors.background }]}>
              {selectedId === currentStyle.id ? 'Regenerate' : `Switch to ${selectedStyle.name}`}
            </Text>
          </TouchableOpacity>
        </Reanimated.View>
      </GestureDetector>
    </Modal>
  );
}

const regenSheetStyles = StyleSheet.create({
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingTop: 12,
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3, marginBottom: 12 },
  warningRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, marginBottom: 18,
  },
  warningText: { fontSize: 12, fontWeight: '500', letterSpacing: -0.1 },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5 },
  pillText: { fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
  styleDesc: { fontSize: 13, lineHeight: 19, marginBottom: 20 },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, borderRadius: 16,
  },
  ctaText: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});

// ─── Scene card ───────────────────────────────────────────────────────────────

interface SceneCardProps {
  scene: ReelScene;
  onTextChange: (id: string, text: string) => void;
}

function SceneCard({ scene, onTextChange }: SceneCardProps) {
  const { colors } = useTheme();
  const isHook = scene.role === 'hook';
  const isCta = scene.role === 'cta';
  const labelColor = (isHook || isCta) ? colors.action : colors.textSecondary;
  const dur = sceneDuration(scene.text);

  return (
    <View
      style={[
        sceneCardStyles.card,
        {
          backgroundColor: isHook ? colors.primarySubtle : colors.surface,
          borderColor: isHook ? colors.action : colors.border,
          borderWidth: isHook ? 1.5 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={sceneCardStyles.cardHeader}>
        <Text style={[sceneCardStyles.label, { color: labelColor }]}>
          {scene.label.toUpperCase()}
        </Text>
        <Text style={[sceneCardStyles.timing, { color: colors.textMuted }]}>
          ~{dur}s
        </Text>
      </View>

      <TextInput
        value={scene.text}
        onChangeText={(text: string) => onTextChange(scene.id, text)}
        multiline
        scrollEnabled={true}
        maxHeight={200}
        style={[sceneCardStyles.input, { color: colors.text }]}
        textAlignVertical="top"
        accessibilityLabel={`${scene.label} scene text`}
        accessibilityHint="Tap to edit"
      />
    </View>
  );
}

const sceneCardStyles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  timing: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  input: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
    letterSpacing: -0.1,
  },
});

// ─── Main component ───────────────────────────────────────────────────────────

export default function ReelsView({
  scenes: initialScenes,
  style,
  isRegenerating,
  onBack,
  onRegenerate,
  onScenesChange,
}: ReelsViewProps) {
  const { colors, resolved } = useTheme();
  const insets = useSafeAreaInsets();

  const [scenes, setScenes] = useState(initialScenes);
  const [showRegenerateSheet, setShowRegenerateSheet] = useState(false);
  const [allCopied, setAllCopied] = useState(false);
  const allCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync scenes when a new generation arrives
  useEffect(() => { setScenes(initialScenes); }, [initialScenes]);

  // Entrance animation
  const entranceFade = useRef(new Animated.Value(0)).current;
  const entranceY    = useRef(new Animated.Value(ENTRANCE_Y)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(entranceFade, { toValue: 1, duration: ENTRANCE_DURATION, useNativeDriver: true }),
      Animated.spring(entranceY, { toValue: 0, ...ENTRANCE_SPRING, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleSceneChange = useCallback((id: string, text: string) => {
    setScenes(prev => {
      const updated = prev.map(s => s.id === id ? { ...s, text } : s);
      onScenesChange(updated);
      return updated;
    });
  }, [onScenesChange]);

  const handleCopyAll = useCallback(async () => {
    if (allCopyTimerRef.current) clearTimeout(allCopyTimerRef.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const text = scenes
      .map(s => `${s.label.toUpperCase()}\n\n${s.text}`)
      .join('\n\n');
    await Clipboard.setStringAsync(text);
    setAllCopied(true);
    allCopyTimerRef.current = setTimeout(() => setAllCopied(false), 1500);
  }, [scenes]);

  useEffect(() => {
    return () => { if (allCopyTimerRef.current) clearTimeout(allCopyTimerRef.current); };
  }, []);

  const handleShare = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const text = scenes
      .map(s => `${s.label.toUpperCase()}\n\n${s.text}`)
      .join('\n\n');
    try {
      await Share.share({ message: text });
    } catch { /* cancelled */ }
  }, [scenes]);

  const handleRegeneratePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowRegenerateSheet(true);
  }, []);

  const total = isRegenerating ? null : totalDuration(scenes);

  return (
    <Animated.View
      style={[
        mainStyles.root,
        {
          backgroundColor: colors.background,
          opacity: entranceFade,
          transform: [{ translateY: entranceY }],
        },
      ]}
    >
      <StatusBar barStyle={resolved === 'dark' ? 'light-content' : 'dark-content'} />

      {/* ── Header ─────────────────────────────────────────────────── */}
      <SafeAreaView style={{ backgroundColor: colors.background }}>
        <View style={[mainStyles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={onBack}
            style={mainStyles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[mainStyles.headerTitle, { color: colors.textSecondary }]}>Expert Reel</Text>
          {total !== null ? (
            <View style={[mainStyles.durationBadge, { backgroundColor: colors.primarySubtle }]}>
              <Text style={[mainStyles.durationText, { color: colors.action }]}>~{total}s</Text>
            </View>
          ) : (
            <View style={mainStyles.headerRight} />
          )}
        </View>
      </SafeAreaView>

      {/* ── Content ─────────────────────────────────────────────────── */}
      <KeyboardAvoidingView
        style={mainStyles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[mainStyles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Style label */}
          <View style={mainStyles.styleLabelRow}>
            <View style={[mainStyles.styleLabel, { backgroundColor: colors.primarySubtle }]}>
              <Text style={[mainStyles.styleLabelText, { color: colors.action }]}>{style.name}</Text>
            </View>
          </View>

          {/* Scene cards or skeleton */}
          {isRegenerating ? (
            <SkeletonReels />
          ) : (
            scenes.map(scene => (
              <SceneCard
                key={scene.id}
                scene={scene}
                onTextChange={handleSceneChange}
              />
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <View
        style={[
          mainStyles.footer,
          {
            paddingBottom: insets.bottom + 8,
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[mainStyles.copyBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
          onPress={handleCopyAll}
          disabled={isRegenerating}
          accessibilityRole="button"
          accessibilityLabel={allCopied ? 'Copied to clipboard' : 'Copy all scenes'}
          accessibilityState={{ disabled: isRegenerating }}
        >
          <Ionicons
            name={allCopied ? 'checkmark' : 'copy-outline'}
            size={16}
            color={allCopied ? colors.action : colors.textSecondary}
          />
          <Text style={[mainStyles.copyBtnLabel, { color: allCopied ? colors.action : colors.textSecondary }]}>
            {allCopied ? 'Copied!' : 'Copy all'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[mainStyles.shareBtn, { backgroundColor: colors.action }]}
          onPress={handleShare}
          disabled={isRegenerating}
          accessibilityRole="button"
          accessibilityLabel="Share reel script"
          accessibilityState={{ disabled: isRegenerating }}
        >
          <Ionicons name="share-outline" size={16} color={colors.background} />
          <Text style={[mainStyles.shareBtnLabel, { color: colors.background }]}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            mainStyles.regenerateBtn,
            { backgroundColor: isRegenerating ? colors.buttonDisabled : colors.action },
          ]}
          onPress={handleRegeneratePress}
          disabled={isRegenerating}
          accessibilityRole="button"
          accessibilityLabel="Regenerate reel"
          accessibilityState={{ disabled: isRegenerating }}
        >
          {isRegenerating
            ? <SpinningIcon color={colors.background} />
            : <Ionicons name="sparkles" size={17} color={colors.background} />
          }
          <Text style={[mainStyles.regenerateBtnLabel, { color: colors.background }]}>
            {isRegenerating ? 'Generating…' : 'Regenerate'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Regenerate sheet ──────────────────────────────────────── */}
      <ReelRegenerateSheet
        visible={showRegenerateSheet}
        currentStyle={style}
        onClose={() => setShowRegenerateSheet(false)}
        onRegenerate={onRegenerate}
      />
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const mainStyles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { paddingVertical: 4, paddingHorizontal: 4 },
  headerTitle: {
    flex: 1, textAlign: 'center',
    fontSize: 15, fontWeight: '600', letterSpacing: -0.2,
  },
  durationBadge: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 12,
    minWidth: 48,
  },
  durationText: { fontSize: 12, fontWeight: '700', letterSpacing: -0.1 },
  headerRight: { width: 48 },

  content: { flex: 1 },
  scrollContent: { paddingTop: 4 },

  styleLabelRow: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  styleLabel: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  styleLabelText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },

  footer: {
    flexDirection: 'row', gap: 8,
    paddingHorizontal: 16, paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 16, borderWidth: 1.5,
  },
  copyBtnLabel: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 14, borderRadius: 16,
  },
  shareBtnLabel: { fontSize: 14, fontWeight: '700', letterSpacing: -0.1 },
  regenerateBtn: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    paddingVertical: 14, borderRadius: 16,
  },
  regenerateBtnLabel: { fontSize: 14, fontWeight: '700', letterSpacing: -0.1 },
});
