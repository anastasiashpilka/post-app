/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — HooksView
 *
 * ENTRANCE  (component mounts)
 *     0ms   root view  fadeIn(0→1, 220ms) + slideUp(Y:20→0, spring)
 *
 * FEED ↔ SKELETON crossfade  (isRegenerating toggles)
 *   →regen  feed fadeOut(1→0, 180ms) ‖ skeleton fadeIn(0→1, 180ms)
 *   →done   skeleton fadeOut(1→0, 140ms) ‖ feed fadeIn(0→1, 200ms)
 *
 * HOOK CARD stagger entrance  (per card, fires when listKey changes)
 *   index×55ms  fadeIn(0→1, 240ms) + slideUp(Y:14→0, spring)
 *
 * REGENERATE SHEET  (delegated to useSheetAnimation)
 *     0ms   backdrop fades in  (0 → 0.58, 260ms)
 *     0ms   sheet springs up   (+SCREEN_H → 0)
 *  ~200ms   sheet settles at rest
 *   CLOSE   backdrop out (200ms) ‖ sheet slides down (220ms)
 *
 * SKELETON SHIMMER  (per card loop)
 *   index×120ms  opacity oscillates 0.5 ↔ 0.95 (700ms per phase)
 *
 * EXPAND TOGGLE  (per card)
 *   expanded text fades in/out: 180ms in, 120ms out
 *
 * LAYOUT NOTES
 *   Header is real-flow (SafeAreaView). Content area is flex:1 between
 *   header and footer — no absoluteFillObject bleeding under the nav bar.
 *   Feed and skeleton layers use absoluteFill *within* the content area.
 * ───────────────────────────────────────────────────────────── */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Modal,
  Platform,
  SafeAreaView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HookItem, HookType, HOOK_TYPES } from '../services/aiService';
import { useTheme } from '../contexts/ThemeContext';
import { useSheetAnimation, SHEET_BACKDROP_COLOR } from '../hooks/useSheetAnimation';

// ─── Animation constants ────────────────────────────────────────────────────────

const TIMING = {
  entrance:         220,
  feedCrossOut:     180,
  feedCrossIn:      200,
  skeletonCrossIn:  180,
  skeletonCrossOut: 140,
  cardFade:         240,
  cardStagger:       55,
  shimmerPhase:     700,
  shimmerStagger:   120,
  expandIn:         180,
  expandOut:        120,
};

const CONFIG = {
  entrance: { damping: 22, stiffness: 200 } as const,
  card:     { damping: 22, stiffness: 200 } as const,
  entranceY: 20,
  cardY:     14,
};

// ─── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Split hook text into:
 *   opener  — first sentence (the actual hook — the scroll-stopper)
 *   rest    — supporting context / body copy
 *
 * If the text is a single sentence or the rest is very short, rest is "".
 */
function splitHook(text: string): { opener: string; rest: string } {
  const match = text.match(/^(.+?[.!?])(\s+)([\s\S]+)$/);
  if (match && match[3].trim().length > 50) {
    return { opener: match[1], rest: match[3].trim() };
  }
  return { opener: text, rest: '' };
}

/**
 * Format selected hooks into a shareable multi-line string.
 * Each hook is numbered, separated by a blank line.
 */
function formatShareText(hooks: HookItem[], hookTypeName: string): string {
  const lines = hooks.map((h, i) => `${i + 1}. ${h.text}`);
  return [`${hookTypeName} hooks`, '', ...lines].join('\n\n');
}

// ─── Props ──────────────────────────────────────────────────────────────────────

interface HooksViewProps {
  hooks: HookItem[];
  hookType: HookType;
  topic: string;
  isRegenerating: boolean;
  onBack: () => void;
  onRegenerate: () => void;
  onChangeHookType: (type: HookType) => void;
  onSelectHook: (text: string) => void;
}

// ─── Skeleton card ───────────────────────────────────────────────────────────────

function SkeletonCard({ index }: { index: number }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: TIMING.shimmerPhase, delay: index * TIMING.shimmerStagger, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: TIMING.shimmerPhase, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.95] });

  const lineWidths = [['92%', '85%', '78%'], ['88%', '95%', '70%'], ['80%', '91%', '83%']][index % 3];

  return (
    <Animated.View style={[skeletonStyles.wrap, { opacity }]}>
      <View style={[skeletonStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {/* Variation number placeholder */}
        <View style={[skeletonStyles.numPlaceholder, { backgroundColor: colors.handle }]} />
        {lineWidths.map((w, i) => (
          <View key={i} style={[skeletonStyles.line, { width: w, backgroundColor: colors.handle, marginBottom: i < lineWidths.length - 1 ? 10 : 20 }]} />
        ))}
        <View style={[skeletonStyles.ghostBtn, { backgroundColor: colors.handle }]} />
      </View>
    </Animated.View>
  );
}

const skeletonStyles = StyleSheet.create({
  wrap:            { paddingHorizontal: 16, marginBottom: 14 },
  card:            { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 20 },
  numPlaceholder:  { width: 32, height: 28, borderRadius: 6, marginBottom: 16 },
  line:            { height: 14, borderRadius: 7 },
  ghostBtn:        { height: 36, borderRadius: 10, width: '100%' },
});

// ─── Single hook card ─────────────────────────────────────────────────────────────

interface HookCardProps {
  item: HookItem;
  index: number;
  total: number;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onUseInPost: (text: string) => void;
}

const HookCard = React.memo(function HookCard({
  item, index, total, isSelected, onToggleSelect, onUseInPost,
}: HookCardProps) {
  const { colors } = useTheme();
  const [shared, setShared]     = useState(false);
  const [expanded, setExpanded] = useState(false);

  const fadeAnim    = useRef(new Animated.Value(0)).current;
  const slideAnim   = useRef(new Animated.Value(CONFIG.cardY)).current;
  const restOpacity = useRef(new Animated.Value(0)).current;

  // Card entrance
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: TIMING.cardFade, delay: index * TIMING.cardStagger, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, delay: index * TIMING.cardStagger, ...CONFIG.card, useNativeDriver: true }),
    ]).start();
  }, []);

  const { opener, rest } = useMemo(() => splitHook(item.text), [item.text]);
  const hasRest = rest.length > 0;

  const toggleExpand = useCallback(() => {
    const next = !expanded;
    setExpanded(next);
    Animated.timing(restOpacity, {
      toValue: next ? 1 : 0,
      duration: next ? TIMING.expandIn : TIMING.expandOut,
      useNativeDriver: true,
    }).start();
  }, [expanded]);

  const handleShare = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const result = await Share.share({ message: item.text });
      if (result.action !== Share.dismissedAction) {
        setShared(true);
        setTimeout(() => setShared(false), 1800);
      }
    } catch { /* cancelled */ }
  }, [item.text]);

  const handleUseInPost = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onUseInPost(item.text);
  }, [item.text, onUseInPost]);

  const handleToggle = useCallback(() => {
    Haptics.selectionAsync();
    onToggleSelect(item.id);
  }, [item.id, onToggleSelect]);

  return (
    <Animated.View style={[hookCardStyles.wrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {/* Whole card is tappable to select/deselect */}
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={handleToggle}
        accessibilityRole="button"
        accessibilityLabel={`Variation ${index + 1}. ${isSelected ? 'Selected. Tap to deselect.' : 'Tap to select for sharing.'}`}
        accessibilityState={{ selected: isSelected }}
      >
        <View
          style={[
            hookCardStyles.card,
            { backgroundColor: colors.surface, borderColor: isSelected ? colors.action : colors.border, borderWidth: isSelected ? 1.5 : StyleSheet.hairlineWidth },
            Platform.OS === 'ios'
              ? { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: isSelected ? 0.18 : 0.10, shadowRadius: 8 }
              : { elevation: isSelected ? 4 : 2 },
          ]}
        >
          {/* Header row: variation number + checkbox */}
          <View style={hookCardStyles.headerRow}>
            <View style={hookCardStyles.varGroup}>
              <Text style={[hookCardStyles.varNumber, { color: isSelected ? colors.action : colors.text }]}>
                {index + 1}
              </Text>
              <Text style={[hookCardStyles.varOf, { color: colors.textMuted }]}>of {total}</Text>
            </View>

            {/* Circular checkbox */}
            <View
              style={[
                hookCardStyles.checkbox,
                isSelected
                  ? { backgroundColor: colors.action, borderColor: colors.action }
                  : { backgroundColor: 'transparent', borderColor: colors.border },
              ]}
            >
              {isSelected && <Ionicons name="checkmark" size={12} color={colors.background} />}
            </View>
          </View>

          {/* Opening sentence — the actual hook */}
          <Text style={[hookCardStyles.opener, { color: colors.text }]}>{opener}</Text>

          {/* Rest — supporting copy, collapsed by default */}
          {hasRest && expanded && (
            <Animated.Text style={[hookCardStyles.rest, { color: colors.textSecondary, opacity: restOpacity }]}>
              {rest}
            </Animated.Text>
          )}

          {/* Expand / collapse */}
          {hasRest && (
            <TouchableOpacity
              style={hookCardStyles.expandRow}
              onPress={toggleExpand}
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Collapse hook text' : 'Expand full hook text'}
              hitSlop={{ top: 8, bottom: 8 }}
            >
              <Text style={[hookCardStyles.expandLabel, { color: colors.action }]}>
                {expanded ? 'Show less' : 'Show more'}
              </Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={11} color={colors.action} />
            </TouchableOpacity>
          )}

          {/* Action row */}
          <View style={hookCardStyles.actions}>
            {/* Share — this single hook */}
            <TouchableOpacity
              style={[
                hookCardStyles.shareBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: shared ? colors.action : colors.border,
                },
              ]}
              onPress={handleShare}
              accessibilityRole="button"
              accessibilityLabel={shared ? 'Hook shared' : 'Share this hook'}
            >
              <Ionicons name={shared ? 'checkmark' : 'share-outline'} size={14} color={shared ? colors.action : colors.textSecondary} />
              <Text style={[hookCardStyles.shareBtnLabel, { color: shared ? colors.action : colors.textSecondary }]}>
                {shared ? 'Shared!' : 'Share'}
              </Text>
            </TouchableOpacity>

            {/* Use in post — inserts this hook into the carousel */}
            <TouchableOpacity
              style={[hookCardStyles.useBtn, { backgroundColor: colors.action }]}
              onPress={handleUseInPost}
              accessibilityRole="button"
              accessibilityLabel="Use this hook in post"
            >
              <Text style={[hookCardStyles.useBtnLabel, { color: colors.background }]}>Use in post</Text>
              <Ionicons name="arrow-forward" size={13} color={colors.background} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const hookCardStyles = StyleSheet.create({
  wrap:       { paddingHorizontal: 16, marginBottom: 14 },
  card:       { borderRadius: 16, padding: 18 },

  headerRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  varGroup:   { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  varNumber:  { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  varOf:      { fontSize: 12, fontWeight: '500' },

  checkbox: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },

  opener:     { fontSize: 17, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2, marginBottom: 6 },
  rest:       { fontSize: 15, lineHeight: 23, fontWeight: '400', letterSpacing: -0.1, marginTop: 4, marginBottom: 4 },

  expandRow:  { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4, marginBottom: 14 },
  expandLabel:{ fontSize: 12, fontWeight: '600', letterSpacing: -0.1 },

  actions:    { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },

  shareBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 10, borderWidth: 1.5,
  },
  shareBtnLabel: { fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },

  useBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: 10,
  },
  useBtnLabel: { fontSize: 13, fontWeight: '700', letterSpacing: -0.1 },
});

// ─── Regenerate sheet ─────────────────────────────────────────────────────────────

interface RegenerateSheetProps {
  visible: boolean;
  currentHookType: HookType;
  hookCount: number;
  onClose: () => void;
  onRegenerate: () => void;
  onChangeHookType: (type: HookType) => void;
}

function RegenerateSheet({ visible, currentHookType, hookCount, onClose, onRegenerate, onChangeHookType }: RegenerateSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

  const [selectedId, setSelectedId] = useState(currentHookType.id);

  useEffect(() => { if (visible) setSelectedId(currentHookType.id); }, [visible, currentHookType.id]);

  const selectedType = HOOK_TYPES.find(t => t.id === selectedId) ?? currentHookType;

  const handleConfirm = useCallback(() => {
    onClose();
    if (selectedId === currentHookType.id) onRegenerate();
    else onChangeHookType(selectedType);
  }, [selectedId, currentHookType.id, selectedType, onClose, onRegenerate, onChangeHookType]);

  if (!isRendered) return null;

  return (
    <Modal visible={isRendered} transparent animationType="none">
      <Reanimated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: SHEET_BACKDROP_COLOR }, backdropStyle]} pointerEvents="none" />
      <GestureDetector gesture={dismissGesture}>
        <Reanimated.View style={[sheetStyles.sheet, sheetStyle, { backgroundColor: colors.surfaceElevated, paddingBottom: insets.bottom + 16 }]}>
          <View style={[sheetStyles.handle, { backgroundColor: colors.handle }]} />

          <Text style={[sheetStyles.title, { color: colors.text }]}>Regenerate hooks</Text>

          {/* Warn: replaces current variations */}
          <View style={[sheetStyles.warningRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
            <Text style={[sheetStyles.warningText, { color: colors.textMuted }]}>
              Replaces all {hookCount} current variation{hookCount !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* Hook type picker */}
          <View style={sheetStyles.pillGrid}>
            {HOOK_TYPES.map(t => {
              const sel = selectedId === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[sheetStyles.pill, { borderColor: sel ? colors.primary : colors.border, backgroundColor: sel ? colors.primarySubtle : colors.surface }]}
                  onPress={() => { Haptics.selectionAsync(); setSelectedId(t.id); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={t.name}
                >
                  <Text style={[sheetStyles.pillText, { color: sel ? colors.primary : colors.textSecondary }, sel && { fontWeight: '700' }]}>
                    {t.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[sheetStyles.typeDesc, { color: colors.textMuted }]}>{selectedType.description}</Text>

          <TouchableOpacity
            style={[sheetStyles.cta, { backgroundColor: colors.action }]}
            onPress={handleConfirm}
            accessibilityRole="button"
            accessibilityLabel={selectedId === currentHookType.id ? 'Regenerate' : `Switch to ${selectedType.name}`}
          >
            <Ionicons name="sparkles" size={16} color={colors.background} />
            <Text style={[sheetStyles.ctaText, { color: colors.background }]}>
              {selectedId === currentHookType.id ? 'Regenerate' : `Switch to ${selectedType.name}`}
            </Text>
          </TouchableOpacity>
        </Reanimated.View>
      </GestureDetector>
    </Modal>
  );
}

const sheetStyles = StyleSheet.create({
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3, marginBottom: 12 },
  warningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, marginBottom: 18 },
  warningText: { fontSize: 12, fontWeight: '500', letterSpacing: -0.1 },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5 },
  pillText: { fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
  typeDesc: { fontSize: 13, lineHeight: 19, marginBottom: 20 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, borderRadius: 16 },
  ctaText: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});

// ─── Spinning sync icon ───────────────────────────────────────────────────────────

function SpinningIcon({ color }: { color: string }) {
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 900, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return <Animated.View style={{ transform: [{ rotate }] }}><Ionicons name="sync-outline" size={17} color={color} /></Animated.View>;
}

// ─── Main component ───────────────────────────────────────────────────────────────
//
//  LAYOUT STRUCTURE (flex, not absolute — avoids header overlap):
//
//  <root Animated.View flex:1>
//    <SafeAreaView>           ← top inset + nav header
//      <header row>
//    </SafeAreaView>
//    <content View flex:1>   ← bounded area; feed+skeleton crossfade inside
//      <feed absoluteFill>
//      <skeleton absoluteFill pointerEvents:none>
//    </content>
//    <footer View>            ← contextual: regenerate OR share-selected
//  </root>

export default function HooksView({
  hooks,
  hookType,
  topic: _topic,
  isRegenerating,
  onBack,
  onRegenerate,
  onChangeHookType,
  onSelectHook,
}: HooksViewProps) {
  const { colors, resolved } = useTheme();
  const insets = useSafeAreaInsets();

  const [showRegenerateSheet, setShowRegenerateSheet] = useState(false);
  // Set of selected hook IDs — for multi-select share
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // View entrance
  const entranceFade = useRef(new Animated.Value(0)).current;
  const entranceY    = useRef(new Animated.Value(CONFIG.entranceY)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(entranceFade, { toValue: 1, duration: TIMING.entrance, useNativeDriver: true }),
      Animated.spring(entranceY, { toValue: 0, ...CONFIG.entrance, useNativeDriver: true }),
    ]).start();
  }, []);

  // Feed ↔ skeleton crossfade
  const feedOpacity     = useRef(new Animated.Value(1)).current;
  const skeletonOpacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (isRegenerating) {
      setSelectedIds(new Set()); // clear selection on regenerate
      Animated.parallel([
        Animated.timing(feedOpacity,     { toValue: 0, duration: TIMING.feedCrossOut,     useNativeDriver: true }),
        Animated.timing(skeletonOpacity, { toValue: 1, duration: TIMING.skeletonCrossIn,  useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(skeletonOpacity, { toValue: 0, duration: TIMING.skeletonCrossOut, useNativeDriver: true }),
        Animated.timing(feedOpacity,     { toValue: 1, duration: TIMING.feedCrossIn,      useNativeDriver: true }),
      ]).start();
    }
  }, [isRegenerating]);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleClearSelection = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedIds(new Set());
  }, []);

  // Share all selected hooks as a formatted list
  const handleShareSelected = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const selected = hooks.filter(h => selectedIds.has(h.id));
    if (selected.length === 0) return;
    try {
      await Share.share({ message: formatShareText(selected, hookType.name) });
    } catch { /* cancelled */ }
  }, [hooks, selectedIds, hookType.name]);

  const handleUseInPost = useCallback((text: string) => {
    onSelectHook(text);
  }, [onSelectHook]);

  const listKey = hooks.map(h => h.id).join(',');

  const renderHook = useCallback(
    ({ item, index }: { item: HookItem; index: number }) => (
      <HookCard
        item={item}
        index={index}
        total={hooks.length}
        isSelected={selectedIds.has(item.id)}
        onToggleSelect={handleToggleSelect}
        onUseInPost={handleUseInPost}
      />
    ),
    [handleToggleSelect, handleUseInPost, selectedIds, hooks.length, listKey],
  );

  const selectionCount = selectedIds.size;

  // Sub-header: hook type name + count
  const ListHeader = (
    <View style={subHeaderStyles.wrap}>
      <Text style={[subHeaderStyles.typeLabel, { color: colors.primary }]}>{hookType.name}</Text>
      {isRegenerating
        ? <Text style={[subHeaderStyles.count, { color: colors.textMuted }]}>Generating…</Text>
        : hooks.length > 0 && (
          <Text style={[subHeaderStyles.count, { color: colors.textMuted }]}>
            {hooks.length} variation{hooks.length !== 1 ? 's' : ''} · pick one as your opening line
          </Text>
        )
      }
    </View>
  );

  return (
    <Animated.View
      style={[styles.root, { backgroundColor: colors.background, opacity: entranceFade, transform: [{ translateY: entranceY }] }]}
    >
      <StatusBar barStyle={resolved === 'dark' ? 'light-content' : 'dark-content'} />

      {/* ── Nav header (real layout — does NOT overlap content) ─────────── */}
      <SafeAreaView style={{ backgroundColor: colors.background }}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back to format selection"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>Hooks</Text>
          {/* Selection count badge in header */}
          {selectionCount > 0
            ? (
              <TouchableOpacity onPress={handleClearSelection} style={styles.headerBadge} accessibilityRole="button" accessibilityLabel="Clear selection">
                <View style={[styles.badge, { backgroundColor: colors.action }]}>
                  <Text style={[styles.badgeText, { color: colors.background }]}>{selectionCount}</Text>
                </View>
              </TouchableOpacity>
            )
            : <View style={styles.headerRight} />
          }
        </View>
      </SafeAreaView>

      {/* ── Content area: feed + skeleton crossfade within bounded space ── */}
      <View style={styles.content}>
        {/* Feed */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: feedOpacity }]}>
          <FlatList
            data={hooks}
            keyExtractor={(item: HookItem) => item.id}
            renderItem={renderHook}
            ListHeaderComponent={ListHeader}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            pointerEvents={isRegenerating ? 'none' : 'auto'}
          />
        </Animated.View>

        {/* Skeleton */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: skeletonOpacity }]} pointerEvents="none">
          {ListHeader}
          {[0, 1, 2].map(i => <SkeletonCard key={i} index={i} />)}
        </Animated.View>
      </View>

      {/* ── Footer: contextual actions ───────────────────────────────────── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 8, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        {selectionCount === 0
          ? (
            /* Default: Regenerate */
            <TouchableOpacity
              style={[styles.footerBtn, { backgroundColor: colors.action }]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowRegenerateSheet(true); }}
              disabled={isRegenerating}
              accessibilityRole="button"
              accessibilityLabel="Regenerate hooks"
            >
              {isRegenerating ? <SpinningIcon color={colors.background} /> : <Ionicons name="sparkles" size={17} color={colors.background} />}
              <Text style={[styles.footerBtnLabel, { color: colors.background }]}>
                {isRegenerating ? 'Generating…' : 'Regenerate'}
              </Text>
            </TouchableOpacity>
          )
          : (
            /* Selection mode: share selected + clear */
            <View style={styles.selectionFooter}>
              <TouchableOpacity
                style={[styles.footerBtnSecondary, { borderColor: colors.border, backgroundColor: colors.surface }]}
                onPress={handleClearSelection}
                accessibilityRole="button"
                accessibilityLabel="Deselect all"
              >
                <Ionicons name="close" size={16} color={colors.textSecondary} />
                <Text style={[styles.footerBtnSecondaryLabel, { color: colors.textSecondary }]}>Deselect</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.footerBtnPrimary, { backgroundColor: colors.action }]}
                onPress={handleShareSelected}
                accessibilityRole="button"
                accessibilityLabel={`Share ${selectionCount} selected hook${selectionCount !== 1 ? 's' : ''}`}
              >
                <Ionicons name="share-outline" size={16} color={colors.background} />
                <Text style={[styles.footerBtnLabel, { color: colors.background }]}>
                  Share {selectionCount} selected
                </Text>
              </TouchableOpacity>
            </View>
          )
        }
      </View>

      {/* ── Regenerate sheet ────────────────────────────────────────────── */}
      <RegenerateSheet
        visible={showRegenerateSheet}
        currentHookType={hookType}
        hookCount={hooks.length}
        onClose={() => setShowRegenerateSheet(false)}
        onRegenerate={onRegenerate}
        onChangeHookType={onChangeHookType}
      />
    </Animated.View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const subHeaderStyles = StyleSheet.create({
  wrap:      { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10 },
  typeLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 3 },
  count:     { fontSize: 12, fontWeight: '500', letterSpacing: 0.1, lineHeight: 17 },
});

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn:     { paddingVertical: 4, paddingHorizontal: 4 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '600', letterSpacing: -0.2 },
  headerRight: { width: 32 },
  headerBadge: { width: 32, alignItems: 'flex-end' },
  badge:       { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  badgeText:   { fontSize: 11, fontWeight: '800' },

  // Content area is flex:1 — bounded between header and footer
  content:     { flex: 1 },
  listContent: { paddingTop: 0, paddingBottom: 16 },

  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },

  // Default footer button (Regenerate)
  footerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, borderRadius: 16,
  },
  footerBtnLabel: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },

  // Selection footer
  selectionFooter: { flexDirection: 'row', gap: 10 },
  footerBtnSecondary: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 14, paddingHorizontal: 18,
    borderRadius: 16, borderWidth: 1.5,
  },
  footerBtnSecondaryLabel: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  footerBtnPrimary: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: 16,
  },
});
