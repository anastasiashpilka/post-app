import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { HOOK_TYPES, HookType } from '../services/aiService';
import Animated, {
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors, useTheme } from '../contexts/ThemeContext';

const { width: SW, height: SH } = Dimensions.get('window');

const SIDE_PAD  = 16;
const CARD_GAP  = 12;
const CARD_W    = (SW - SIDE_PAD * 2 - CARD_GAP) / 2;

// ─── Spring vocabulary ────────────────────────────────────────────────────────

const SP = {
  push:   { damping: 28, stiffness: 200, mass: 0.9 } as const,
  enter:  { damping: 22, stiffness: 190 }            as const,
  select: { damping: 20, stiffness: 280 }            as const,
  press:  { damping: 20, stiffness: 420 }            as const,
  bounce: { damping: 10, stiffness: 420 }            as const,
  settle: { damping: 18, stiffness: 260 }            as const,
  cta:    { damping: 20, stiffness: 280 }            as const,
};

// ─── Format catalog ───────────────────────────────────────────────────────────

const FORMATS = [
  {
    id:          'carousel',
    title:       'Carousel',
    description: 'Multi-slide visual content',
    icon:        'images-outline'              as const,
    implemented: true,
  },
  {
    id:          'linkedin',
    title:       'LinkedIn Post',
    description: 'Professional content',
    icon:        'business-outline'            as const,
    implemented: true,
  },
  {
    id:          'threads',
    title:       'Threads / X',
    description: 'Short-form content',
    icon:        'chatbubble-ellipses-outline' as const,
    implemented: true,
  },
  {
    id:          'hooks',
    title:       'Hooks',
    description: 'Scroll-stopping openers',
    icon:        'flash-outline'               as const,
    implemented: true,
  },
  {
    id:          'expert-reels',
    title:       'Expert Reels',
    description: 'Educational scripts',
    icon:        'play-circle-outline'         as const,
    implemented: true,
  },
] as const;

type FormatDef = typeof FORMATS[number];

const SLIDE_OPTIONS = [3, 5, 7, 10];

// ─── Props ────────────────────────────────────────────────────────────────────

interface FormatSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectFormat: (formatId: string, hookTypeId?: string) => void;
  currentFormatId?: string;
  completedFormatIds?: string[];
  slideCount?: number;
  onSlideCountChange?: (count: number) => void;
  hookTypeId?: string;
  onHookTypeChange?: (id: string) => void;
  threadTweetCount?: number;
  onThreadTweetCountChange?: (count: number) => void;
}

// ─── FormatCard ───────────────────────────────────────────────────────────────

interface CardProps {
  format: FormatDef;
  isSelected: boolean;
  isDone: boolean;
  enterIndex: number;
  onPress: () => void;
  colors: ThemeColors;
}

/* ─────────────────────────────────────────────────────────
 * FORMAT CARD — SELECTION STATE MACHINE
 *
 * Idle    selectP=0  pressS=1   → muted colors, neutral scale
 * Press   pressS → 0.962        → subtle sink on press-in
 * Release pressS → 1.0          → settle back
 * Select  selectP → 1           → border / bg / icon / title
 *                                  all cross-fade to primary
 *                                  (no bounce — clean transition)
 * ───────────────────────────────────────────────────────── */

const FormatCard = React.memo(function FormatCard({
  format, isSelected, isDone, enterIndex, onPress, colors,
}: CardProps) {
  const { implemented } = format;

  const enterP  = useSharedValue(0);
  const selectP = useSharedValue(isSelected ? 1 : 0);
  const pressS  = useSharedValue(1);

  useEffect(() => {
    enterP.value = withDelay(enterIndex * 55, withSpring(1, SP.enter));
  }, []);

  useEffect(() => {
    // Clean spring to selected state — no bounce, no secondary animation.
    // The card border/bg/icon/text all cross-fade via selectP.
    selectP.value = withSpring(isSelected ? 1 : 0, SP.select);
  }, [isSelected]);

  const handlePressIn  = useCallback(() => { pressS.value = withSpring(0.962, SP.press); }, []);
  const handlePressOut = useCallback(() => { pressS.value = withSpring(1,     SP.settle); }, []);

  // Snapshot palette values for worklet access
  const bBase   = colors.border;
  const bActiv  = colors.primary;
  const bgBase  = colors.surface;
  const bgActv  = colors.primarySubtle;
  const icBase  = colors.iconBg;
  const icActv  = colors.iconBgSelected;
  // Icon & title color endpoints (disabled cards stay muted)
  const iconUnsel = colors.textMuted;
  const iconSel   = implemented ? colors.primary : colors.textMuted;
  const txtUnsel  = implemented ? colors.text    : colors.textMuted;
  const txtSel    = implemented ? colors.primary : colors.textMuted;

  const cardStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity:         enterP.value,
      transform: [
        { translateY: interpolate(enterP.value, [0, 1], [24, 0]) },
        { scale:      pressS.value },
      ],
      borderColor:     interpolateColor(selectP.value, [0, 1], [bBase,  bActiv]),
      backgroundColor: interpolateColor(selectP.value, [0, 1], [bgBase, bgActv]),
    };
  });

  const iconWrapStyle = useAnimatedStyle(() => {
    'worklet';
    return { backgroundColor: interpolateColor(selectP.value, [0, 1], [icBase, icActv]) };
  });

  // Cross-fade: unselected icon fades out, selected icon fades in
  const iconUnselStyle = useAnimatedStyle(() => {
    'worklet';
    return { opacity: interpolate(selectP.value, [0, 1], [1, 0]) };
  });
  const iconSelStyle = useAnimatedStyle(() => {
    'worklet';
    return { opacity: selectP.value };
  });

  // Title color cross-fade via Animated.Text
  const titleStyle = useAnimatedStyle(() => {
    'worklet';
    return { color: interpolateColor(selectP.value, [0, 1], [txtUnsel, txtSel]) };
  });

  return (
    <Animated.View style={[styles.card, { shadowColor: colors.primary }, cardStyle]}>

      {/* "Done" badge — shown only when this format was previously generated */}
      {isDone && (
        <View
          style={[styles.badge, styles.doneBadge, { backgroundColor: colors.primary }]}
          pointerEvents="none"
        >
          <Ionicons name="checkmark-circle" size={11} color={colors.background} />
          <Text style={[styles.badgeText, { color: colors.background }]}>Done</Text>
        </View>
      )}

      {/* "Soon" badge — shown on unimplemented cards that haven't been done */}
      {!implemented && !isDone && (
        <View style={[styles.badge, styles.soonBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <Text style={[styles.badgeText, styles.soonBadgeText, { color: colors.textMuted }]}>Soon</Text>
        </View>
      )}

      <Pressable
        style={[styles.cardInner, !implemented && styles.cardInnerDisabled]}
        onPress={implemented ? onPress : () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        onPressIn={implemented ? handlePressIn : undefined}
        onPressOut={implemented ? handlePressOut : undefined}
        android_ripple={implemented ? { color: colors.primaryDim } : undefined}
        accessibilityRole="button"
        accessibilityLabel={implemented ? format.title : `${format.title} — coming soon`}
        accessibilityState={{ selected: isSelected, disabled: !implemented }}
      >
        <Animated.View style={[styles.iconWrap, iconWrapStyle]}>
          {/* Two icons overlaid — cross-fade between muted and primary */}
          <View style={styles.iconStack}>
            <Animated.View style={[StyleSheet.absoluteFillObject, styles.iconCenter, iconUnselStyle]}>
              <Ionicons
                name={format.icon}
                size={22}
                color={iconUnsel}
                style={!implemented ? { opacity: 0.55 } : undefined}
              />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFillObject, styles.iconCenter, iconSelStyle]}>
              <Ionicons
                name={format.icon}
                size={22}
                color={iconSel}
                style={!implemented ? { opacity: 0.55 } : undefined}
              />
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.Text
          style={[
            styles.cardTitle,
            titleStyle,
            !implemented && { opacity: 0.7 },
          ]}
          numberOfLines={1}
        >
          {format.title}
        </Animated.Text>
        <Text
          style={[styles.cardDesc, { color: colors.textMuted }, !implemented && { opacity: 0.5 }]}
          numberOfLines={2}
        >
          {format.description}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

// ─── SlideCountSection ────────────────────────────────────────────────────────

function SlideCountSection({
  visible,
  slideCount,
  onSlideCountChange,
  colors,
}: {
  visible: boolean;
  slideCount: number;
  onSlideCountChange?: (n: number) => void;
  colors: ThemeColors;
}) {
  const maxH    = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    maxH.value    = withSpring(visible ? 148 : 0, visible ? SP.enter : SP.press);
    opacity.value = withTiming(visible ? 1 : 0, { duration: visible ? 220 : 140 });
  }, [visible]);

  const wrapStyle = useAnimatedStyle(() => {
    'worklet';
    return { maxHeight: maxH.value, opacity: opacity.value, overflow: 'hidden' };
  });

  return (
    <Animated.View style={wrapStyle}>
      <View style={[styles.slideSection, { borderTopColor: colors.border }]}>
        <Text style={[styles.slideSectionTitle, { color: colors.textSecondary }]}>
          Number of slides
        </Text>
        <View style={styles.pillRow}>
          {SLIDE_OPTIONS.map((n) => (
            <TouchableOpacity
              key={n}
              style={[
                styles.pill,
                { borderColor: colors.border, backgroundColor: colors.surface },
                slideCount === n && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => { Haptics.selectionAsync(); onSlideCountChange?.(n); }}
              accessibilityRole="button"
              accessibilityLabel={`${n} slides`}
              accessibilityState={{ selected: slideCount === n }}
            >
              <Text style={[
                styles.pillText,
                { color: slideCount === n ? colors.background : colors.textSecondary },
                slideCount === n && { fontWeight: '700' },
              ]}>
                {n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

// ─── HookTypeSection ──────────────────────────────────────────────────────────

function HookTypeSection({
  visible,
  hookTypeId,
  onHookTypeChange,
  colors,
}: {
  visible: boolean;
  hookTypeId: string;
  onHookTypeChange?: (id: string) => void;
  colors: ThemeColors;
}) {
  const maxH    = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    maxH.value    = withSpring(visible ? 320 : 0, visible ? SP.enter : SP.press);
    opacity.value = withTiming(visible ? 1 : 0, { duration: visible ? 220 : 140 });
  }, [visible]);

  const wrapStyle = useAnimatedStyle(() => {
    'worklet';
    return { maxHeight: maxH.value, opacity: opacity.value, overflow: 'hidden' };
  });

  const selectedType = HOOK_TYPES.find(t => t.id === hookTypeId);

  return (
    <Animated.View style={wrapStyle}>
      <View style={[styles.hookSection, { borderTopColor: colors.border }]}>
        <Text style={[styles.hookSectionTitle, { color: colors.textSecondary }]}>
          Hook style
        </Text>
        <View style={styles.hookPillWrap}>
          {HOOK_TYPES.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[
                styles.hookPill,
                { borderColor: colors.border, backgroundColor: colors.surface },
                hookTypeId === t.id && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => { Haptics.selectionAsync(); onHookTypeChange?.(t.id); }}
              accessibilityRole="button"
              accessibilityLabel={t.name}
              accessibilityState={{ selected: hookTypeId === t.id }}
            >
              <Text
                style={[
                  styles.hookPillText,
                  { color: hookTypeId === t.id ? colors.background : colors.textSecondary },
                  hookTypeId === t.id && { fontWeight: '700' },
                ]}
                numberOfLines={1}
              >
                {t.name}
              </Text>
              {/* No inline description — was causing layout shift on every selection */}
            </TouchableOpacity>
          ))}
        </View>
        {/* Static description line below grid — no layout shift */}
        {selectedType && (
          <Text style={[styles.hookTypeDesc, { color: colors.textMuted }]}>
            {selectedType.description}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

const TWEET_COUNT_OPTIONS = [3, 5, 7, 10];

// ─── TweetCountSection ────────────────────────────────────────────────────────

function TweetCountSection({
  visible,
  threadTweetCount,
  onThreadTweetCountChange,
  colors,
}: {
  visible: boolean;
  threadTweetCount: number;
  onThreadTweetCountChange?: (n: number) => void;
  colors: ThemeColors;
}) {
  const maxH    = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    maxH.value    = withSpring(visible ? 148 : 0, visible ? SP.enter : SP.press);
    opacity.value = withTiming(visible ? 1 : 0, { duration: visible ? 220 : 140 });
  }, [visible]);

  const wrapStyle = useAnimatedStyle(() => {
    'worklet';
    return { maxHeight: maxH.value, opacity: opacity.value, overflow: 'hidden' };
  });

  return (
    <Animated.View style={wrapStyle}>
      <View style={[styles.slideSection, { borderTopColor: colors.border }]}>
        <Text style={[styles.slideSectionTitle, { color: colors.textSecondary }]}>
          Number of tweets
        </Text>
        <View style={styles.pillRow}>
          {TWEET_COUNT_OPTIONS.map((n) => (
            <TouchableOpacity
              key={n}
              style={[
                styles.pill,
                { borderColor: colors.border, backgroundColor: colors.surface },
                threadTweetCount === n && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => { Haptics.selectionAsync(); onThreadTweetCountChange?.(n); }}
              accessibilityRole="button"
              accessibilityLabel={`${n} tweets`}
              accessibilityState={{ selected: threadTweetCount === n }}
            >
              <Text style={[
                styles.pillText,
                { color: threadTweetCount === n ? colors.background : colors.textSecondary },
                threadTweetCount === n && { fontWeight: '700' },
              ]}>
                {n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

// ─── CTA Button ───────────────────────────────────────────────────────────────

function CtaButton({
  selectedFormat,
  isDone,
  onPress,
  colors,
}: {
  selectedFormat: FormatDef | undefined;
  isDone: boolean;
  onPress: () => void;
  colors: ThemeColors;
}) {
  const isActive = !!selectedFormat;
  const enableP  = useSharedValue(isActive ? 1 : 0);
  const pressS   = useSharedValue(1);

  useEffect(() => {
    enableP.value = withSpring(isActive ? 1 : 0, SP.cta);
    if (isActive) {
      pressS.value = withSequence(
        withSpring(0.97, SP.press),
        withSpring(1,    SP.settle),
      );
    }
  }, [isActive]);

  const bgDis = colors.buttonDisabled;
  const bgAct = colors.action;

  const btnStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      backgroundColor: interpolateColor(enableP.value, [0, 1], [bgDis, bgAct]),
      transform: [{ scale: pressS.value }],
    };
  });

  const handlePressIn  = () => { pressS.value = withSpring(0.972, SP.press); };
  const handlePressOut = () => { pressS.value = withSpring(1,     SP.settle); };

  return (
    <Animated.View style={[styles.ctaBtn, btnStyle]}>
      <Pressable
        style={styles.ctaInner}
        onPress={isActive ? onPress : undefined}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={selectedFormat ? `${isDone ? 'View' : 'Generate'} ${selectedFormat.title}` : 'Select a format first'}
        accessibilityState={{ disabled: !isActive }}
      >
        <Text style={[styles.ctaText, { color: isActive ? colors.background : colors.textMuted }]}>
          {selectedFormat ? `${isDone ? 'View' : 'Generate'} · ${selectedFormat.title}` : 'Select a format'}
        </Text>
        {isActive && (
          <Ionicons name="arrow-forward" size={18} color={colors.background} style={{ marginLeft: 8 }} />
        )}
      </Pressable>
    </Animated.View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function FormatSelectionModal({
  visible,
  onClose,
  onSelectFormat,
  currentFormatId,
  completedFormatIds = [],
  slideCount = 5,
  onSlideCountChange,
  hookTypeId: externalHookTypeId,
  onHookTypeChange,
  threadTweetCount = 5,
  onThreadTweetCountChange,
}: FormatSelectionModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [selectedId, setSelectedId] = useState<string | null>(currentFormatId ?? null);
  const [localHookTypeId, setLocalHookTypeId] = useState<string>(externalHookTypeId ?? HOOK_TYPES[0].id);
  const [isRendered, setIsRendered] = useState(false);

  const slideX    = useSharedValue(SW);
  const bgOpacity = useSharedValue(0);

  const hasShown       = useRef(false);
  const onCloseRef     = useRef(onClose);
  onCloseRef.current   = onClose;
  const callOnClose    = useCallback(() => { onCloseRef.current(); }, []);
  const setNotRendered = useCallback(() => { setIsRendered(false); }, []);

  // Gate mount & reset
  useEffect(() => {
    if (visible) {
      hasShown.current = true;
      slideX.value     = SW;
      bgOpacity.value  = 0;
      setIsRendered(true);
    } else if (hasShown.current) {
      slideX.value    = withSpring(SW, SP.push);
      bgOpacity.value = withTiming(0, { duration: 220 }, (done?: boolean) => {
        if (done) runOnJS(setNotRendered)();
      });
    }
  }, [visible]);

  // Animate in after mount
  useEffect(() => {
    if (isRendered && visible) {
      slideX.value    = withSpring(0, SP.push);
      bgOpacity.value = withTiming(1, { duration: 260 });
    }
  }, [isRendered, visible]);

  useEffect(() => {
    if (visible) {
      setSelectedId(currentFormatId ?? null);
      setLocalHookTypeId(externalHookTypeId ?? HOOK_TYPES[0].id);
    }
    // Only sync when the modal opens — NOT on every prop change while visible.
    // Watching externalHookTypeId was resetting selectedId back to currentFormatId
    // ('carousel') every time the user changed hook type, because onHookTypeChange
    // updates the parent which immediately feeds back a new prop and re-fires this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    slideX.value    = withSpring(SW, SP.push);
    bgOpacity.value = withTiming(0, { duration: 200 }, (done?: boolean) => {
      if (done) { runOnJS(setNotRendered)(); runOnJS(callOnClose)(); }
    });
  }, [callOnClose, setNotRendered]);

  const handleCardPress = useCallback((id: string) => {
    Haptics.selectionAsync();
    setSelectedId(prev => (prev === id ? null : id));
  }, []);

  const handleHookTypeChange = useCallback((id: string) => {
    setLocalHookTypeId(id);
    onHookTypeChange?.(id);
  }, [onHookTypeChange]);

  const handleConfirm = useCallback(() => {
    if (!selectedId) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSelectFormat(selectedId, selectedId === 'hooks' ? localHookTypeId : undefined);
    handleBack();
  }, [selectedId, localHookTypeId, onSelectFormat, handleBack]);

  const screenStyle = useAnimatedStyle(() => {
    'worklet';
    return { transform: [{ translateX: slideX.value }] };
  });

  const scrimStyle = useAnimatedStyle(() => {
    'worklet';
    return { opacity: bgOpacity.value * 0.35 };
  });

  if (!isRendered) return null;

  const selectedFormat = FORMATS.find(f => f.id === selectedId);

  return (
    <Modal visible={isRendered} transparent animationType="none" onRequestClose={handleBack}>

      {/* Scrim behind the screen */}
      <Animated.View
        style={[StyleSheet.absoluteFillObject, styles.scrim, scrimStyle]}
        pointerEvents="none"
      />

      {/* Full-screen push panel */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: colors.background },
          screenStyle,
        ]}
      >
        {/* ── Header ────────────────────────────────────────────────────── */}
        <View style={[styles.header, { paddingTop: insets.top + 4, borderBottomColor: colors.border }]}>
          <Pressable
            onPress={handleBack}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
        </View>

        {/* ── Scrollable body ───────────────────────────────────────────── */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 108 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <View style={styles.titleBlock}>
            <Text style={[styles.pageTitle, { color: colors.text }]}>Choose a format</Text>
            <Text style={[styles.pageSub, { color: colors.textMuted }]}>
              Select how you'd like to share this idea
            </Text>
          </View>

          {/* 2-column grid */}
          <View style={styles.grid}>
            {FORMATS.map((f, i) => (
              <FormatCard
                key={f.id}
                format={f}
                isSelected={selectedId === f.id}
                isDone={completedFormatIds.includes(f.id)}
                enterIndex={i}
                onPress={() => handleCardPress(f.id)}
                colors={colors}
              />
            ))}
          </View>

          {/* Slide count (carousel only) */}
          <SlideCountSection
            visible={selectedId === 'carousel'}
            slideCount={slideCount}
            onSlideCountChange={onSlideCountChange}
            colors={colors}
          />

          {/* Hook type picker (hooks only) */}
          <HookTypeSection
            visible={selectedId === 'hooks'}
            hookTypeId={localHookTypeId}
            onHookTypeChange={handleHookTypeChange}
            colors={colors}
          />

          {/* Tweet count picker (threads only) */}
          <TweetCountSection
            visible={selectedId === 'threads'}
            threadTweetCount={threadTweetCount}
            onThreadTweetCountChange={onThreadTweetCountChange}
            colors={colors}
          />
        </ScrollView>

        {/* ── Sticky footer ─────────────────────────────────────────────── */}
        <View
          style={[
            styles.footer,
            {
              paddingBottom:   insets.bottom + 12,
              borderTopColor:  colors.border,
              backgroundColor: colors.background,
            },
          ]}
        >
          <CtaButton
            selectedFormat={selectedFormat}
            isDone={selectedId != null && completedFormatIds.includes(selectedId)}
            onPress={handleConfirm}
            colors={colors}
          />
        </View>
      </Animated.View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: '#000',
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    paddingHorizontal: SIDE_PAD,
    paddingBottom:     10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    alignSelf:      'flex-start',
    gap:            4,
    paddingVertical: 6,
  },

  // ── Body ────────────────────────────────────────────────────────────────────
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SIDE_PAD,
    paddingTop:        28,
  },

  titleBlock: {
    marginBottom: 24,
  },
  pageTitle: {
    fontSize:      26,
    fontWeight:    '700',
    letterSpacing: -0.5,
    marginBottom:  5,
  },
  pageSub: {
    fontSize:   15,
    lineHeight: 21,
  },

  // ── Grid ────────────────────────────────────────────────────────────────────
  grid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           CARD_GAP,
  },

  // ── Card ────────────────────────────────────────────────────────────────────
  card: {
    width:        CARD_W,
    borderRadius: 16,
    borderWidth:  1.5,
    overflow:     'hidden',
    position:     'relative',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius:  8,
    elevation:     3,
  },
  cardInner: {
    padding:   14,
    minHeight: 138,
  },
  cardInnerDisabled: {
    opacity: 0.78,
  },

  // ── Badges ──────────────────────────────────────────────────────────────────
  badge: {
    position:        'absolute',
    top:             10,
    right:           10,
    flexDirection:   'row',
    alignItems:      'center',
    gap:             4,
    paddingHorizontal: 8,
    paddingVertical:   4,
    borderRadius:    20,
    zIndex:          1,
  },
  doneBadge: {
    // backgroundColor set inline
  },
  soonBadge: {
    borderWidth: 1,
  },
  badgeText: {
    fontSize:      10,
    fontWeight:    '700',
    letterSpacing:  0.2,
  },
  soonBadgeText: {
    letterSpacing: 0.4,
  },

  // ── Icon ────────────────────────────────────────────────────────────────────
  iconWrap: {
    width:          44,
    height:         44,
    borderRadius:   12,
    justifyContent: 'center',
    alignItems:     'center',
    marginBottom:   10,
  },
  iconStack: {
    width:    22,
    height:   22,
    position: 'relative',
  },
  iconCenter: {
    justifyContent: 'center',
    alignItems:     'center',
  },

  // ── Card text ───────────────────────────────────────────────────────────────
  cardTitle: {
    fontSize:      14,
    fontWeight:    '700',
    letterSpacing: -0.2,
    marginBottom:   4,
  },
  cardDesc: {
    fontSize:   12,
    lineHeight: 17,
  },

  // ── Slide count ─────────────────────────────────────────────────────────────
  slideSection: {
    marginTop:      16,
    paddingTop:     18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  slideSectionTitle: {
    fontSize:      13,
    fontWeight:    '600',
    letterSpacing:  0.1,
    marginBottom:  12,
  },
  pillRow: {
    flexDirection: 'row',
    gap:           10,
  },
  pill: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius:   12,
    borderWidth:    1.5,
  },
  pillText: {
    fontSize:   15,
    fontWeight: '600',
  },

  // ── Hook type ────────────────────────────────────────────────────────────────
  hookSection: {
    marginTop:      16,
    paddingTop:     18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  hookSectionTitle: {
    fontSize:      13,
    fontWeight:    '600',
    letterSpacing:  0.1,
    marginBottom:  12,
  },
  hookPillWrap: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           8,
  },
  hookPill: {
    paddingHorizontal: 14,
    paddingVertical:    9,
    borderRadius:      20,
    borderWidth:       1.5,
  },
  hookPillText: {
    fontSize:   13,
    fontWeight: '600',
  },
  hookTypeDesc: {
    fontSize:   12,
    lineHeight: 17,
    marginTop:  10,
  },

  // ── Footer ──────────────────────────────────────────────────────────────────
  footer: {
    position:          'absolute',
    bottom:            0,
    left:              0,
    right:             0,
    paddingHorizontal: SIDE_PAD,
    paddingTop:        12,
    borderTopWidth:    StyleSheet.hairlineWidth,
  },
  ctaBtn: {
    borderRadius: 18,
    overflow:     'hidden',
  },
  ctaInner: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    paddingVertical: 17,
  },
  ctaText: {
    fontSize:      16,
    fontWeight:    '700',
    letterSpacing: -0.2,
  },
});
