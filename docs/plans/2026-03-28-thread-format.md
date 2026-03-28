# Thread Format Implementation Plan

**Goal:** Add a Twitter/X thread format — editable tweet cards with character counts, style picker, and copy/share actions.

**Architecture:** Four-file change set: types + generation in `aiService.ts`, tweet count picker added to `FormatSelectionModal`, new `ThreadsView` component, wired into `app/(main)/index.tsx`. Follows the identical pattern used for the LinkedIn post format.

**Tech Stack:** React Native (RN `Animated`, `TextInput`, `Share`), Reanimated v3, Gemini API via `callGemini`, `expo-clipboard`, `expo-haptics`, `useSheetAnimation` hook.

---

### Task 1: Add thread types and `generateThread` to `aiService.ts`

**Files:**
- Modify: `services/aiService.ts` (append after `generateLinkedInPost`)

- [ ] **Step 1: Add `ThreadTweet`, `ThreadStyle`, `THREAD_STYLES` types**

Open `services/aiService.ts`. After the `LINKEDIN_TONES` constant (line ~111), insert:

```typescript
// ─── Thread Types ─────────────────────────────────────────────────────────────

export interface ThreadTweet {
  id: string;
  text: string;
  charCount: number;
}

export interface ThreadStyle {
  id: string;
  name: string;
  description: string;
  stylePrompt: string;
}

export const THREAD_STYLES: ThreadStyle[] = [
  {
    id: 'educational',
    name: 'Educational',
    description: 'Teach something step by step',
    stylePrompt: 'Write as a knowledgeable teacher breaking down a complex idea into digestible steps. Each tweet should teach one clear concept, build on the previous one, and use concrete examples. First tweet: hook with a bold insight. Last tweet: a summary or key takeaway.',
  },
  {
    id: 'storytelling',
    name: 'Story',
    description: 'Narrative arc with a payoff',
    stylePrompt: 'Write as a compelling storyteller. Open with a scene-setting or tension-creating first tweet. Build narrative momentum through the middle tweets. End with a resolution or lesson. Use "I" voice where natural. Every tweet should make the reader want to see the next one.',
  },
  {
    id: 'controversial',
    name: 'Hot Take',
    description: 'Bold opinion, build the case',
    stylePrompt: 'Open with a bold, polarizing claim that challenges conventional wisdom. Each subsequent tweet adds evidence, counter-arguments, or examples that build your case. No hedging. Write to provoke thought and invite debate. Last tweet: a clear stance or call for engagement.',
  },
  {
    id: 'data-driven',
    name: 'Data-Driven',
    description: 'Stats and research backed',
    stylePrompt: 'Open with a surprising statistic or striking research finding. Each tweet presents one data point or factual insight with context explaining why it matters. Be specific — use exact numbers and real examples. Last tweet: a data-backed conclusion or call to action.',
  },
  {
    id: 'how-to',
    name: 'How-To',
    description: 'Practical steps / listicle',
    stylePrompt: 'Open with a promise of what the reader will learn. Each middle tweet is one numbered step, tip, or actionable tactic — concrete and immediately applicable. Last tweet: a recap or encouragement to take action now.',
  },
];
```

- [ ] **Step 2: Add `generateThread` function**

At the end of `services/aiService.ts` (after `generateLinkedInPost`), append:

```typescript
export const generateThread = async (
  topic: string,
  style: ThreadStyle,
  count: number,
  apiKey: string,
): Promise<ThreadTweet[]> => {
  if (!apiKey) throw new Error('API Key is missing');

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
ROLE: You are an expert Twitter/X content strategist.

INPUT TOPIC: "${topic}"
STYLE: ${style.name}
STYLE INSTRUCTION: ${style.stylePrompt}

OBJECTIVE: Write a Twitter/X thread of EXACTLY ${count} tweets about the topic.

REQUIREMENTS:
1. Each tweet MUST be under 280 characters (count carefully — this is critical).
2. First tweet is the hook — make it scroll-stopping.
3. Last tweet is a CTA or summary.
4. Follow the STYLE INSTRUCTION precisely.
5. Zero hashtags unless they directly add value. Zero emojis. Plain text only.
6. Each tweet must stand alone AND connect to the next.
7. Output EXACTLY ${count} tweets — no more, no fewer.

*** OUTPUT FORMAT (CRITICAL — DO NOT DEVIATE) ***
- Separate EVERY tweet with exactly "|||" (no quotes).
- No numbering. No labels. No extra text before or after.
- Just the tweet texts separated by |||

Example (structure only): First tweet text here.|||Second tweet text here.|||Third tweet text here.
          `,
        }],
      }],
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error('AI returned no content.');
    const result = data.candidates[0]?.content?.parts?.[0]?.text;
    if (!result) throw new Error('AI returned no content.');

    return result
      .split('|||')
      .map(t => t.trim())
      .filter(t => t.length > 0)
      .map((text, i) => ({
        id: `tweet-${Date.now()}-${i}`,
        text: stripMarkdown(text),
        charCount: stripMarkdown(text).length,
      }));
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};
```

- [ ] **Step 3: Commit**

```bash
git add services/aiService.ts
git commit -m "feat: add ThreadTweet/ThreadStyle types and generateThread to aiService"
```

---

### Task 2: Add `TweetCountSection` and threads support to `FormatSelectionModal`

**Files:**
- Modify: `components/FormatSelectionModal.tsx`

- [ ] **Step 1: Enable threads in the FORMATS catalog**

In `components/FormatSelectionModal.tsx`, change the threads entry from `implemented: false` to `implemented: true`:

```typescript
// Before:
  {
    id:          'threads',
    title:       'Threads / X',
    description: 'Short-form content',
    icon:        'chatbubble-ellipses-outline' as const,
    implemented: false,
  },

// After:
  {
    id:          'threads',
    title:       'Threads / X',
    description: 'Short-form content',
    icon:        'chatbubble-ellipses-outline' as const,
    implemented: true,
  },
```

- [ ] **Step 2: Add `threadTweetCount` props to the interface**

In `components/FormatSelectionModal.tsx`, update the `FormatSelectionModalProps` interface to add two new optional props:

```typescript
// Before:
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
}

// After:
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
```

- [ ] **Step 3: Add `TWEET_COUNT_OPTIONS` constant and `TweetCountSection` component**

Add the constant and component right after the closing `}` of `HookTypeSection` (before the `// ─── CTA Button` section):

```typescript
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
```

- [ ] **Step 4: Destructure new props in the main `FormatSelectionModal` function**

In the `export default function FormatSelectionModal(...)` signature, add the two new props with defaults:

```typescript
// Before:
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
}: FormatSelectionModalProps) {

// After:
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
```

- [ ] **Step 5: Render `TweetCountSection` in the ScrollView**

In the ScrollView body of `FormatSelectionModal`, add `<TweetCountSection>` after `<HookTypeSection>`:

```tsx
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
```

- [ ] **Step 6: Commit**

```bash
git add components/FormatSelectionModal.tsx
git commit -m "feat: add TweetCountSection and enable threads in FormatSelectionModal"
```

---

### Task 3: Create `ThreadsView.tsx`

**Files:**
- Create: `components/ThreadsView.tsx`

- [ ] **Step 1: Create the file**

Create `components/ThreadsView.tsx` with the complete implementation below:

```tsx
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
  }, []);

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
  const charCount = tweet.text.length;
  const isOverLimit = charCount > CHAR_LIMIT;
  const charColor = charCount > CHAR_WARN_THRESHOLD ? CHAR_WARN_COLOR : colors.textMuted;

  const handleCopy = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Clipboard.setStringAsync(tweet.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [tweet.text]);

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
        onChangeText={(text) => onTextChange(tweet.id, text)}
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const text = tweets.map((t, i) => `${i + 1}/ ${t.text}`).join('\n\n');
    await Clipboard.setStringAsync(text);
    setAllCopied(true);
    setTimeout(() => setAllCopied(false), 1500);
  }, [tweets]);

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
```

- [ ] **Step 2: Commit**

```bash
git add components/ThreadsView.tsx
git commit -m "feat: add ThreadsView component with editable tweet cards and regenerate sheet"
```

---

### Task 4: Wire thread format into the main screen

**Files:**
- Modify: `app/(main)/index.tsx`

- [ ] **Step 1: Add imports**

At the top of `app/(main)/index.tsx`, add `ThreadsView` to the component imports and thread types to the aiService imports:

```typescript
// Add after LinkedInPostView import:
import ThreadsView from '../../components/ThreadsView';

// Update the aiService import to include thread types:
import {
    generateCarousel,
    generateHooks,
    generateLinkedInPost,
    generateThread,
    transcribeAudio,
    HOOK_TYPES,
    LINKEDIN_TONES,
    THREAD_STYLES,
    HookItem,
    HookType,
    LinkedInTone,
    ThreadTweet,
    ThreadStyle,
} from '../../services/aiService';
```

- [ ] **Step 2: Update the `step` type and add thread state**

In `app/(main)/index.tsx`, update the `step` state and add four new thread state variables after the LinkedIn state block:

```typescript
// Update step type (line ~98) — add 'threads':
const [step, setStep] = useState<'input' | 'result' | 'editor' | 'generating' | 'restoring' | 'hooks' | 'linkedin' | 'threads'>('input');

// Add after the LinkedIn state block (after isRegeneratingLinkedIn):
// Thread state
const [tweets, setTweets] = useState<ThreadTweet[]>([]);
const [selectedThreadStyle, setSelectedThreadStyle] = useState<ThreadStyle>(THREAD_STYLES[0]);
const [threadTweetCount, setThreadTweetCount] = useState(5);
const [isRegeneratingThread, setIsRegeneratingThread] = useState(false);
```

- [ ] **Step 3: Add `generateAndProcessThread` function**

Add after the `generateAndProcessLinkedIn` function (around line ~424):

```typescript
const generateAndProcessThread = async (prompt: string, style: ThreadStyle, count: number) => {
    if (!prompt.trim()) return;
    setFinalPrompt(prompt);
    setGeneratedTopic({
        title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
        description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
    });
    setStep('generating');
    try {
        const generated = await generateThread(prompt, style, count, GOOGLE_API_KEY);
        setTweets(generated);
        setSelectedThreadStyle(style);
        setCompletedFormats(prev => prev.includes('threads') ? prev : [...prev, 'threads']);
        setStep('threads');
    } catch (e) {
        console.error(e);
        Alert.alert('Generation Failed', 'Failed to generate thread. Please try again.');
        setStep('input');
    }
};
```

- [ ] **Step 4: Add `handleRegenerateThread` function**

Add after `handleRegenerateLinkedIn`:

```typescript
const handleRegenerateThread = async (style: ThreadStyle) => {
    if (!finalPrompt.trim() || isRegeneratingThread) return;
    setSelectedThreadStyle(style);
    setIsRegeneratingThread(true);
    try {
        const generated = await generateThread(finalPrompt, style, threadTweetCount, GOOGLE_API_KEY);
        setTweets(generated);
    } catch (e) {
        Alert.alert('Error', 'Failed to regenerate. Please try again.');
    } finally {
        setIsRegeneratingThread(false);
    }
};
```

- [ ] **Step 5: Update `handleFormatConfirm` to handle threads**

In `handleFormatConfirm`, add a threads branch before the final `else`:

```typescript
const handleFormatConfirm = (formatId: string, hookTypeId?: string) => {
    setSelectedFormat(formatId);
    setIsFormatModalVisible(false);

    if (formatId === 'hooks') {
        const hookType = HOOK_TYPES.find(t => t.id === (hookTypeId ?? selectedHookType.id)) ?? HOOK_TYPES[0];
        setSelectedHookType(hookType);
        if (completedFormats.includes('hooks') && hooks.length > 0 && hookType.id === selectedHookType.id) {
            setStep('hooks');
        } else {
            generateAndProcessHooks(inputText.trim(), hookType);
        }
    } else if (formatId === 'linkedin') {
        if (completedFormats.includes('linkedin') && linkedInPost.length > 0) {
            setStep('linkedin');
        } else {
            generateAndProcessLinkedIn(inputText.trim(), LINKEDIN_TONES[0]);
        }
    } else if (formatId === 'threads') {
        if (completedFormats.includes('threads') && tweets.length > 0) {
            setStep('threads');
        } else {
            generateAndProcessThread(inputText.trim(), selectedThreadStyle, threadTweetCount);
        }
    } else {
        if (completedFormats.includes('carousel') && slides.length > 0) {
            setStep('editor');
        } else {
            handleGenerateTopic();
        }
    }
};
```

- [ ] **Step 6: Update `handleBack` to handle threads step**

In the `handleBack` function, add a threads case:

```typescript
const handleBack = () => {
    if (step === 'hooks') {
        setStep('input');
        setIsFormatModalVisible(true);
    } else if (step === 'linkedin') {
        setStep('input');
        setIsFormatModalVisible(true);
    } else if (step === 'threads') {
        setStep('input');
        setIsFormatModalVisible(true);
    } else if (step === 'editor') {
        setStep('input');
    }
};
```

- [ ] **Step 7: Update new session reset to clear thread state**

In the `useEffect` that handles `newSession`, add thread state resets after the LinkedIn resets:

```typescript
    setTweets([]);
    setSelectedThreadStyle(THREAD_STYLES[0]);
    setThreadTweetCount(5);
    setIsRegeneratingThread(false);
```

- [ ] **Step 8: Add thread view rendering**

In the `// --- VIEWS ---` section, add after the `if (step === 'linkedin')` block:

```typescript
    if (step === 'threads') {
        return (
            <ThreadsView
                tweets={tweets}
                style={selectedThreadStyle}
                topic={finalPrompt}
                isRegenerating={isRegeneratingThread}
                onBack={handleBack}
                onRegenerate={handleRegenerateThread}
                onTweetsChange={setTweets}
            />
        );
    }
```

- [ ] **Step 9: Update generating screen title text**

In the generating screen, update the title text to handle threads:

```typescript
// Before:
                <Text style={[styles.generatingTitle, { color: textColor }]}>
                    {selectedFormat === 'hooks'
                        ? `Writing ${selectedHookType.name} hooks...`
                        : selectedFormat === 'linkedin'
                        ? 'Drafting your LinkedIn post...'
                        : 'Crafting your carousel...'}
                </Text>

// After:
                <Text style={[styles.generatingTitle, { color: textColor }]}>
                    {selectedFormat === 'hooks'
                        ? `Writing ${selectedHookType.name} hooks...`
                        : selectedFormat === 'linkedin'
                        ? 'Drafting your LinkedIn post...'
                        : selectedFormat === 'threads'
                        ? 'Writing your thread...'
                        : 'Crafting your carousel...'}
                </Text>
```

- [ ] **Step 10: Pass thread props to `FormatSelectionModal`**

Find the `<FormatSelectionModal>` render call and add the two new props:

```tsx
            <FormatSelectionModal
                visible={isFormatModalVisible}
                onClose={() => setIsFormatModalVisible(false)}
                onSelectFormat={handleFormatConfirm}
                currentFormatId={selectedFormat}
                completedFormatIds={completedFormats}
                slideCount={slideCount}
                onSlideCountChange={setSlideCount}
                hookTypeId={selectedHookType.id}
                onHookTypeChange={(id) => {
                    const type = HOOK_TYPES.find(t => t.id === id);
                    if (type) setSelectedHookType(type);
                }}
                threadTweetCount={threadTweetCount}
                onThreadTweetCountChange={setThreadTweetCount}
            />
```

- [ ] **Step 11: Commit**

```bash
git add app/\(main\)/index.tsx
git commit -m "feat: wire thread format into main screen — state, handlers, view rendering"
```

---

### Task 5: Smoke test

- [ ] **Step 1: Start the dev server**

```bash
npx expo start
```

- [ ] **Step 2: Test the happy path**

1. Open the app → main screen
2. Type a topic (e.g. "productivity habits")
3. Tap the format button → Format Selection modal opens
4. Tap "Threads / X" — it should be selectable (no "Soon" badge)
5. The "Number of tweets" picker should appear — select 5
6. Tap "Generate · Threads / X"
7. Generating screen should say "Writing your thread..."
8. ThreadsView should open with tweet cards
9. Each card shows tweet number badge, editable text, and `n/280` counter
10. Edit a tweet — counter should update live; red when > 280
11. Tap per-card copy icon — confirm it copies just that tweet
12. Tap "Copy all" — confirm clipboard has all tweets formatted as `1/ ... \n\n 2/ ...`
13. Tap "Regenerate" — sheet opens with style picker; select "Story" → thread regenerates
14. Tap back arrow → returns to input screen with format modal open

- [ ] **Step 3: Verify TypeScript has no errors**

```bash
npx tsc --noEmit
```

Expected: no errors.
