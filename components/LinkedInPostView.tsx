/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — LinkedInPostView
 *
 * ENTRANCE  (component mounts)
 *     0ms   root view  fadeIn(0→1, 220ms) + slideUp(Y:20→0, spring)
 *
 * REGENERATE SHEET  (delegated to useSheetAnimation)
 *     0ms   backdrop fades in
 *     0ms   sheet springs up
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
import { LinkedInTone, LINKEDIN_TONES } from '../services/aiService';
import { useTheme } from '../contexts/ThemeContext';
import { useSheetAnimation, SHEET_BACKDROP_COLOR } from '../hooks/useSheetAnimation';

// ─── Constants ────────────────────────────────────────────────────────────────

const ENTRANCE_DURATION = 220;
const ENTRANCE_SPRING = { damping: 22, stiffness: 200 } as const;
const ENTRANCE_Y = 20;
const CHAR_WARN_THRESHOLD = 2700;
const CHAR_MAX = 3000;
// No theme token for destructive/error red — universal semantic color, intentional exception to the no-hardcode rule
const CHAR_WARN_COLOR = '#EF4444';

// ─── Props ────────────────────────────────────────────────────────────────────

interface LinkedInPostViewProps {
  post: string;
  tone: LinkedInTone;
  topic: string;
  isRegenerating: boolean;
  onBack: () => void;
  onRegenerate: (tone: LinkedInTone) => void;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonPost() {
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
  }, []);

  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.95] });
  const lineWidths = ['95%', '88%', '92%', '76%', '90%', '83%', '95%', '70%', '88%'];

  return (
    <Animated.View style={[skeletonStyles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity }]}>
      {lineWidths.map((w, i) => (
        <View
          key={i}
          style={[
            skeletonStyles.line,
            {
              width: w as any,
              backgroundColor: colors.handle,
              marginBottom: i === 2 || i === 5 ? 20 : 10,
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

const skeletonStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 4,
  },
  line: { height: 14, borderRadius: 7 },
});

// ─── Spinning sync icon ───────────────────────────────────────────────────────

function SpinningIcon({ color }: { color: string }) {
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 900, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, []);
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
  currentTone: LinkedInTone;
  onClose: () => void;
  onRegenerate: (tone: LinkedInTone) => void;
}

function LinkedInRegenerateSheet({ visible, currentTone, onClose, onRegenerate }: RegenerateSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

  const [selectedId, setSelectedId] = useState(currentTone.id);

  useEffect(() => {
    if (visible) setSelectedId(currentTone.id);
  }, [visible, currentTone.id]);

  const selectedTone = LINKEDIN_TONES.find(t => t.id === selectedId) ?? currentTone;

  const handleConfirm = useCallback(() => {
    onClose();
    onRegenerate(selectedTone);
  }, [selectedTone, onClose, onRegenerate]);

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
            sheetStyles.sheet,
            sheetStyle,
            { backgroundColor: colors.surfaceElevated, paddingBottom: insets.bottom + 16 },
          ]}
        >
          <View style={[sheetStyles.handle, { backgroundColor: colors.handle }]} />
          <Text style={[sheetStyles.title, { color: colors.text }]}>Regenerate post</Text>

          <View style={[sheetStyles.warningRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
            <Text style={[sheetStyles.warningText, { color: colors.textMuted }]}>
              Replaces the current post
            </Text>
          </View>

          <View style={sheetStyles.pillGrid}>
            {LINKEDIN_TONES.map(t => {
              const sel = selectedId === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    sheetStyles.pill,
                    {
                      borderColor: sel ? colors.action : colors.border,
                      backgroundColor: sel ? colors.primarySubtle : colors.surface,
                    },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setSelectedId(t.id); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={t.name}
                >
                  <Text
                    style={[
                      sheetStyles.pillText,
                      { color: sel ? colors.action : colors.textSecondary },
                      sel && { fontWeight: '700' },
                    ]}
                  >
                    {t.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[sheetStyles.toneDesc, { color: colors.textMuted }]}>
            {selectedTone.description}
          </Text>

          <TouchableOpacity
            style={[sheetStyles.cta, { backgroundColor: colors.action }]}
            onPress={handleConfirm}
            accessibilityRole="button"
            accessibilityLabel={
              selectedId === currentTone.id ? 'Regenerate' : `Switch to ${selectedTone.name}`
            }
          >
            <Ionicons name="sparkles" size={16} color={colors.background} />
            <Text style={[sheetStyles.ctaText, { color: colors.background }]}>
              {selectedId === currentTone.id ? 'Regenerate' : `Switch to ${selectedTone.name}`}
            </Text>
          </TouchableOpacity>
        </Reanimated.View>
      </GestureDetector>
    </Modal>
  );
}

const sheetStyles = StyleSheet.create({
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
  toneDesc: { fontSize: 13, lineHeight: 19, marginBottom: 20 },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, borderRadius: 16,
  },
  ctaText: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});

// ─── Main component ───────────────────────────────────────────────────────────
//
//  LAYOUT STRUCTURE:
//
//  <root Animated.View flex:1>
//    <SafeAreaView>              ← header (back + title)
//    <KeyboardAvoidingView flex:1>
//      <ScrollView>
//        <tone label row>        ← read-only current tone pill
//        <post card | skeleton>  ← TextInput or shimmer
//      </ScrollView>
//    </KeyboardAvoidingView>
//    <footer>                    ← Copy + Share + Regenerate
//  </root>

export default function LinkedInPostView({
  post: initialPost,
  tone,
  topic: _topic,
  isRegenerating,
  onBack,
  onRegenerate,
}: LinkedInPostViewProps) {
  const { colors, resolved } = useTheme();
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState(initialPost);
  const [showRegenerateSheet, setShowRegenerateSheet] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync post text when a new post is generated
  useEffect(() => { setPost(initialPost); }, [initialPost]);

  // Entrance animation
  const entranceFade = useRef(new Animated.Value(0)).current;
  const entranceY    = useRef(new Animated.Value(ENTRANCE_Y)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(entranceFade, { toValue: 1, duration: ENTRANCE_DURATION, useNativeDriver: true }),
      Animated.spring(entranceY, { toValue: 0, ...ENTRANCE_SPRING, useNativeDriver: true }),
    ]).start();
  }, []);

  const charCount = post.length;
  const charCountColor = charCount > CHAR_WARN_THRESHOLD ? CHAR_WARN_COLOR : colors.textMuted;

  const handleCopy = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Clipboard.setStringAsync(post);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [post]);

  const handleShare = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await Share.share({ message: post });
    } catch { /* cancelled */ }
  }, [post]);

  const handleRegeneratePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowRegenerateSheet(true);
  }, []);

  return (
    <Animated.View
      style={[
        styles.root,
        { backgroundColor: colors.background, opacity: entranceFade, transform: [{ translateY: entranceY }] },
      ]}
    >
      <StatusBar barStyle={resolved === 'dark' ? 'light-content' : 'dark-content'} />

      {/* ── Header ─────────────────────────────────────────────────── */}
      <SafeAreaView style={{ backgroundColor: colors.background }}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>LinkedIn Post</Text>
          <View style={styles.headerRight} />
        </View>
      </SafeAreaView>

      {/* ── Content ─────────────────────────────────────────────────── */}
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Tone label (read-only) */}
          <View style={styles.toneLabelRow}>
            <View style={[styles.toneLabel, { backgroundColor: colors.primarySubtle }]}>
              <Text style={[styles.toneLabelText, { color: colors.action }]}>{tone.name}</Text>
            </View>
          </View>

          {/* Post card or skeleton */}
          {isRegenerating ? (
            <SkeletonPost />
          ) : (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TextInput
                value={post}
                onChangeText={setPost}
                multiline
                scrollEnabled={false}
                style={[styles.postInput, { color: colors.text }]}
                textAlignVertical="top"
                accessibilityLabel="LinkedIn post text"
                accessibilityHint="Tap to edit"
              />
              <Text style={[styles.charCount, { color: charCountColor }]}>
                {charCount} / {CHAR_MAX}
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + 8, backgroundColor: colors.background, borderTopColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={[styles.copyBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
          onPress={handleCopy}
          disabled={isRegenerating}
          accessibilityRole="button"
          accessibilityLabel={copied ? 'Copied to clipboard' : 'Copy post to clipboard'}
          accessibilityState={{ disabled: isRegenerating }}
        >
          <Ionicons
            name={copied ? 'checkmark' : 'copy-outline'}
            size={16}
            color={copied ? colors.action : colors.textSecondary}
          />
          <Text style={[styles.copyBtnLabel, { color: copied ? colors.action : colors.textSecondary }]}>
            {copied ? 'Copied!' : 'Copy'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shareBtn, { backgroundColor: colors.action }]}
          onPress={handleShare}
          disabled={isRegenerating}
          accessibilityRole="button"
          accessibilityLabel="Share post"
          accessibilityState={{ disabled: isRegenerating }}
        >
          <Ionicons name="share-outline" size={16} color={colors.background} />
          <Text style={[styles.shareBtnLabel, { color: colors.background }]}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.regenerateBtn, { backgroundColor: isRegenerating ? colors.buttonDisabled : colors.action }]}
          onPress={handleRegeneratePress}
          disabled={isRegenerating}
          accessibilityRole="button"
          accessibilityLabel="Regenerate post"
          accessibilityState={{ disabled: isRegenerating }}
        >
          {isRegenerating
            ? <SpinningIcon color={colors.background} />
            : <Ionicons name="sparkles" size={17} color={colors.background} />
          }
          <Text style={[styles.regenerateBtnLabel, { color: colors.background }]}>
            {isRegenerating ? 'Generating…' : 'Regenerate'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Regenerate sheet ──────────────────────────────────────── */}
      <LinkedInRegenerateSheet
        visible={showRegenerateSheet}
        currentTone={tone}
        onClose={() => setShowRegenerateSheet(false)}
        onRegenerate={onRegenerate}
      />
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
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
  headerRight: { width: 32 },

  content: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  toneLabelRow: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  toneLabel: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  toneLabelText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },

  card: {
    marginHorizontal: 16, marginTop: 4,
    borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 20,
  },
  postInput: {
    fontSize: 16, lineHeight: 26, fontWeight: '400', letterSpacing: -0.1,
  },
  charCount: {
    fontSize: 12, fontWeight: '500', textAlign: 'right', marginTop: 12,
  },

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
