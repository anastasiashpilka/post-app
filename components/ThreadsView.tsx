/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — ThreadsView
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
import { ThreadTweet, ThreadStyle, THREAD_STYLES } from '../services/aiService';
import { useTheme } from '../contexts/ThemeContext';
import { useSheetAnimation, SHEET_BACKDROP_COLOR } from '../hooks/useSheetAnimation';

// ─── Constants ────────────────────────────────────────────────────────────────

const CHAR_LIMIT = 280;
const CHAR_WARN_THRESHOLD = 260;
// No theme token for destructive/error red — universal semantic color
const CHAR_WARN_COLOR = '#EF4444';
const ENTRANCE_DURATION = 220;
const ENTRANCE_SPRING = { damping: 22, stiffness: 200 } as const;
const ENTRANCE_Y = 20;

// ─── Props ────────────────────────────────────────────────────────────────────

interface ThreadsViewProps {
  tweets: ThreadTweet[];
  style: ThreadStyle;
  topic: string;
  isRegenerating: boolean;
  onBack: () => void;
  onRegenerate: (style: ThreadStyle) => void;
  onTweetsChange: (tweets: ThreadTweet[]) => void;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonThread() {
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
      {[0, 1, 2].map(i => (
        <View
          key={i}
          style={[skeletonStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[skeletonStyles.badge, { backgroundColor: colors.handle }]} />
          {[0, 1, 2].map(j => (
            <View
              key={j}
              style={[
                skeletonStyles.line,
                { backgroundColor: colors.handle, width: (j === 2 ? '60%' : '95%') as any },
              ]}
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
  badge: { width: 28, height: 14, borderRadius: 7, marginBottom: 12 },
  line: { height: 14, borderRadius: 7, marginBottom: 10 },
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
  currentStyle: ThreadStyle;
  onClose: () => void;
  onRegenerate: (style: ThreadStyle) => void;
}

function ThreadRegenerateSheet({ visible, currentStyle, onClose, onRegenerate }: RegenerateSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

  const [selectedId, setSelectedId] = useState(currentStyle.id);

  useEffect(() => {
    if (visible) setSelectedId(currentStyle.id);
  }, [visible, currentStyle.id]);

  const selectedStyle = THREAD_STYLES.find(s => s.id === selectedId) ?? currentStyle;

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
          <Text style={[regenSheetStyles.title, { color: colors.text }]}>Regenerate thread</Text>

          <View style={[regenSheetStyles.warningRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
            <Text style={[regenSheetStyles.warningText, { color: colors.textMuted }]}>
              Replaces the current thread
            </Text>
          </View>

          <View style={regenSheetStyles.pillGrid}>
            {THREAD_STYLES.map(s => {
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

// ─── Tweet card ───────────────────────────────────────────────────────────────

interface TweetCardProps {
  tweet: ThreadTweet;
  index: number;
  total: number;
  onTextChange: (id: string, text: string) => void;
}

function TweetCard({ tweet, index, total, onTextChange }: TweetCardProps) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const charCount = tweet.text.length;
  const isOverLimit = charCount > CHAR_LIMIT;
  const charColor = charCount > CHAR_WARN_THRESHOLD ? CHAR_WARN_COLOR : colors.textMuted;

  const handleCopy = useCallback(async () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Clipboard.setStringAsync(tweet.text);
    setCopied(true);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1500);
  }, [tweet.text]);

  useEffect(() => {
    return () => { if (copyTimerRef.current) clearTimeout(copyTimerRef.current); };
  }, []);

  return (
    <View
      style={[
        tweetCardStyles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isOverLimit ? CHAR_WARN_COLOR : colors.border,
        },
      ]}
    >
      <View style={tweetCardStyles.cardHeader}>
        <View style={[tweetCardStyles.badge, { backgroundColor: colors.primarySubtle }]}>
          <Text style={[tweetCardStyles.badgeText, { color: colors.action }]}>
            {index + 1}/{total}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleCopy}
          style={tweetCardStyles.copyIconBtn}
          accessibilityRole="button"
          accessibilityLabel={copied ? 'Copied' : `Copy tweet ${index + 1}`}
        >
          <Ionicons
            name={copied ? 'checkmark' : 'copy-outline'}
            size={16}
            color={copied ? colors.action : colors.textMuted}
          />
        </TouchableOpacity>
      </View>

      <TextInput
        value={tweet.text}
        onChangeText={(text: string) => onTextChange(tweet.id, text)}
        multiline
        scrollEnabled={false}
        style={[tweetCardStyles.input, { color: colors.text }]}
        textAlignVertical="top"
        accessibilityLabel={`Tweet ${index + 1} text`}
        accessibilityHint="Tap to edit"
      />

      <Text style={[tweetCardStyles.charCount, { color: charColor }]}>
        {charCount}/{CHAR_LIMIT}
      </Text>
    </View>
  );
}

const tweetCardStyles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  copyIconBtn: { padding: 4 },
  input: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
    letterSpacing: -0.1,
  },
  charCount: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'right',
    marginTop: 10,
  },
});

// ─── Main component ───────────────────────────────────────────────────────────

export default function ThreadsView({
  tweets: initialTweets,
  style,
  topic: _topic,
  isRegenerating,
  onBack,
  onRegenerate,
  onTweetsChange,
}: ThreadsViewProps) {
  const { colors, resolved } = useTheme();
  const insets = useSafeAreaInsets();

  const [tweets, setTweets] = useState(initialTweets);
  const [showRegenerateSheet, setShowRegenerateSheet] = useState(false);
  const [allCopied, setAllCopied] = useState(false);
  const allCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync tweets when a new generation arrives
  useEffect(() => { setTweets(initialTweets); }, [initialTweets]);

  // Entrance animation
  const entranceFade = useRef(new Animated.Value(0)).current;
  const entranceY    = useRef(new Animated.Value(ENTRANCE_Y)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(entranceFade, { toValue: 1, duration: ENTRANCE_DURATION, useNativeDriver: true }),
      Animated.spring(entranceY, { toValue: 0, ...ENTRANCE_SPRING, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleTweetChange = useCallback((id: string, text: string) => {
    setTweets(prev => {
      const updated = prev.map(t =>
        t.id === id ? { ...t, text, charCount: text.length } : t
      );
      onTweetsChange(updated);
      return updated;
    });
  }, [onTweetsChange]);

  const handleCopyAll = useCallback(async () => {
    if (allCopyTimerRef.current) clearTimeout(allCopyTimerRef.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const text = tweets.map((t, i) => `${i + 1}/ ${t.text}`).join('\n\n');
    await Clipboard.setStringAsync(text);
    setAllCopied(true);
    allCopyTimerRef.current = setTimeout(() => setAllCopied(false), 1500);
  }, [tweets]);

  useEffect(() => {
    return () => { if (allCopyTimerRef.current) clearTimeout(allCopyTimerRef.current); };
  }, []);

  const handleShare = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const text = tweets.map((t, i) => `${i + 1}/ ${t.text}`).join('\n\n');
    try {
      await Share.share({ message: text });
    } catch { /* cancelled */ }
  }, [tweets]);

  const handleRegeneratePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowRegenerateSheet(true);
  }, []);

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
          <Text style={[mainStyles.headerTitle, { color: colors.textSecondary }]}>Thread</Text>
          <View style={mainStyles.headerRight} />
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
          {/* Style label (read-only) */}
          <View style={mainStyles.styleLabelRow}>
            <View style={[mainStyles.styleLabel, { backgroundColor: colors.primarySubtle }]}>
              <Text style={[mainStyles.styleLabelText, { color: colors.action }]}>{style.name}</Text>
            </View>
          </View>

          {/* Tweet cards or skeleton */}
          {isRegenerating ? (
            <SkeletonThread />
          ) : (
            tweets.map((tweet, i) => (
              <TweetCard
                key={tweet.id}
                tweet={tweet}
                index={i}
                total={tweets.length}
                onTextChange={handleTweetChange}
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
          accessibilityLabel={allCopied ? 'Copied to clipboard' : 'Copy all tweets'}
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
          accessibilityLabel="Share thread"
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
          accessibilityLabel="Regenerate thread"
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
      <ThreadRegenerateSheet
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
  headerRight: { width: 32 },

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
