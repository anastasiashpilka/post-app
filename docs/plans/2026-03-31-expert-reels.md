# Expert Reels Implementation Plan

**Goal:** Implement the Expert Reels format — AI-generated 5-scene educational video scripts for 30-45s reels, with live duration labels, hook card highlight, and a regenerate sheet.

**Architecture:** Add `ReelScene`/`ReelStyle` types and `generateExpertReel` to `aiService.ts`. Build a standalone `ReelsView` component modelled on `ThreadsView`. Wire state/handlers into `app/(main)/index.tsx` following the existing linkedin/threads pattern. Flip `implemented: true` in `FormatSelectionModal`.

**Tech Stack:** React Native + Expo Router, Reanimated v3, RNGH, `useSheetAnimation` hook, Gemini API via `callGemini`, `expo-clipboard`, `expo-haptics`

---

## File Map

| Action | File | Purpose |
|--------|------|---------|
| Modify | `services/aiService.ts` | Add types, `REEL_STYLES`, `generateExpertReel` |
| Modify | `services/storageService.ts` | Extend `TopicHistoryItem.type` union |
| Create | `components/ReelsView.tsx` | Scene cards UI, sheet, footer |
| Modify | `components/FormatSelectionModal.tsx` | Flip `implemented` flag |
| Modify | `app/(main)/index.tsx` | State, handlers, render branch |

---

## Task 1: Add Reel types and REEL_STYLES to aiService.ts

**Files:**
- Modify: `services/aiService.ts`

- [ ] **Step 1: Add ReelScene, ReelStyle interfaces and REEL_STYLES constant**

Find the line `// ─── Thread Types ─────────────────` in `services/aiService.ts` (around line 113). Insert the following block **after** the closing `];` of `THREAD_STYLES` (after line ~159):

```typescript
// ─── Reel Types ───────────────────────────────────────────────────────────────

export interface ReelScene {
  id: string;
  role: 'hook' | 'body' | 'cta';  // 'hook' → gold highlight; 'cta' → action label
  label: string;                    // "Hook", "Setup", "Point 1", "Point 2", "CTA"
  text: string;
}

export interface ReelStyle {
  id: string;
  name: string;
  description: string;
  stylePrompt: string;
}

export const REEL_STYLES: ReelStyle[] = [
  {
    id: 'authoritative',
    name: 'Authoritative',
    description: 'Confident expert voice, direct and credible',
    stylePrompt: 'Write with authority. Each line is a direct, declarative statement from someone who knows this deeply. No hedging, no "maybe", no "I think". State facts and insights as if they are obvious truths.',
  },
  {
    id: 'conversational',
    name: 'Conversational',
    description: 'Friendly and approachable, like talking to a friend',
    stylePrompt: 'Write as if talking directly to a friend over coffee. Use "you" throughout. Short, punchy sentences. Natural, warm tone — not corporate jargon.',
  },
  {
    id: 'step-by-step',
    name: 'Step-by-Step',
    description: 'Numbered walkthrough, easy to follow',
    stylePrompt: 'Structure the content as a clear numbered walkthrough. Hook should promise a transformation. Each point scene is one numbered step. Direct, immediately actionable.',
  },
  {
    id: 'myth-busting',
    name: 'Myth-Busting',
    description: 'Challenges common misconceptions on the topic',
    stylePrompt: 'Open by naming a widespread belief about this topic, then immediately contradict it with the truth. Each scene dismantles one misconception. Bold, confident, slightly provocative.',
  },
];
```

- [ ] **Step 2: Commit**

```bash
git add services/aiService.ts
git commit -m "feat: add ReelScene/ReelStyle types and REEL_STYLES to aiService"
```

---

## Task 2: Add generateExpertReel to aiService.ts

**Files:**
- Modify: `services/aiService.ts`

- [ ] **Step 1: Add generateExpertReel function**

Find the end of the `generateThread` function in `services/aiService.ts` (the closing `};` after the thread parsing logic, around line 640). Add the following function immediately after it:

```typescript
export const generateExpertReel = async (
  topic: string,
  style: ReelStyle,
  apiKey: string,
): Promise<ReelScene[]> => {
  if (!apiKey) throw new Error('API Key is missing');

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
ROLE: You are an expert short-form video scriptwriter for 30-45 second educational reels.

INPUT TOPIC: "${topic}"
STYLE: ${style.name}
STYLE INSTRUCTION: ${style.stylePrompt}

OBJECTIVE: Write a 5-scene script for a 30-45 second Instagram/TikTok educational reel.

SCENE REQUIREMENTS:
1. Hook (5-8 words): Scroll-stopping opening. Grabs attention instantly.
2. Setup (8-12 words): What problem or gap this reel addresses.
3. Point 1 (12-18 words): First key insight or step.
4. Point 2 (12-18 words): Second key insight or step.
5. CTA (8-12 words): Clear call to action — follow, save, or try something now.

REQUIREMENTS:
- Write for someone speaking to camera — natural spoken English, not written prose.
- Short punchy sentences. No filler words. No hedging.
- Zero markdown, zero emojis, zero hashtags.
- Follow the STYLE INSTRUCTION precisely.
- Total word count across all 5 scenes: 50-70 words.

*** OUTPUT FORMAT (CRITICAL — DO NOT DEVIATE) ***
Use exactly these 5 labels in this order, separated by |||:
Hook^^^[text]|||Setup^^^[text]|||Point 1^^^[text]|||Point 2^^^[text]|||CTA^^^[text]

Example (structure only):
Hook^^^Most people do this completely wrong.|||Setup^^^Here is what is actually happening and why it matters.|||Point 1^^^First, stop trying to do everything at once.|||Point 2^^^Instead, focus on just one thing per day.|||CTA^^^Save this for the next time you feel overwhelmed.
          `,
        }],
      }],
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error('AI returned no content.');
    const result = data.candidates[0]?.content?.parts?.[0]?.text;
    if (!result) throw new Error('AI returned no content.');

    return result
      .split('|||')
      .map(s => s.trim())
      .filter(s => s.includes('^^^'))
      .map(s => {
        const [rawLabel, rawText] = s.split('^^^').map((p: string) => p.trim());
        const label = stripMarkdown(rawLabel || '');
        const text = stripMarkdown(rawText || '');
        const lc = label.toLowerCase();
        const role: ReelScene['role'] =
          lc === 'hook' ? 'hook' :
          lc === 'cta'  ? 'cta'  : 'body';
        return {
          id: `scene-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          label,
          text,
        };
      });
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};
```

- [ ] **Step 2: Verify the function is exported**

Run a quick grep to confirm the export is present:

```bash
grep -n "generateExpertReel" services/aiService.ts
```

Expected output: two lines — the export declaration and the closing.

- [ ] **Step 3: Commit**

```bash
git add services/aiService.ts
git commit -m "feat: add generateExpertReel to aiService"
```

---

## Task 3: Extend TopicHistoryItem type in storageService.ts

**Files:**
- Modify: `services/storageService.ts`

- [ ] **Step 1: Add 'expert-reel' to the type union**

Find this line in `services/storageService.ts`:

```typescript
    type: 'carousel' | 'script' | 'linkedin';
```

Replace it with:

```typescript
    type: 'carousel' | 'script' | 'linkedin' | 'expert-reel';
```

- [ ] **Step 2: Commit**

```bash
git add services/storageService.ts
git commit -m "feat: extend TopicHistoryItem type with expert-reel"
```

---

## Task 4: Build ReelsView component

**Files:**
- Create: `components/ReelsView.tsx`

- [ ] **Step 1: Create the file with complete implementation**

Create `components/ReelsView.tsx` with the following content:

```typescript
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
        scrollEnabled={false}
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
```

- [ ] **Step 2: Verify the file was created**

```bash
grep -n "export default function ReelsView" components/ReelsView.tsx
```

Expected: one match on the export line.

- [ ] **Step 3: Commit**

```bash
git add components/ReelsView.tsx
git commit -m "feat: add ReelsView component with scene cards and regenerate sheet"
```

---

## Task 5: Wire main screen — imports, state, handlers

**Files:**
- Modify: `app/(main)/index.tsx`

- [ ] **Step 1: Add ReelsView import**

Find the import for `ThreadsView` in `app/(main)/index.tsx`:

```typescript
import ThreadsView from '../../components/ThreadsView';
```

Add the ReelsView import on the line directly after it:

```typescript
import ReelsView from '../../components/ReelsView';
```

- [ ] **Step 2: Add ReelScene/ReelStyle/REEL_STYLES to the aiService import**

Find the existing import block from `aiService` (it currently imports `generateThread`, `ThreadTweet`, `ThreadStyle`, `THREAD_STYLES` among others). Add `generateExpertReel`, `ReelScene`, `ReelStyle`, and `REEL_STYLES` to that same import.

The existing import line looks like:

```typescript
    generateThread,
```

After it, add:

```typescript
    generateExpertReel,
```

And in the types section of that same import (where `ThreadTweet`, `ThreadStyle`, `THREAD_STYLES` are imported), add:

```typescript
    ReelScene,
    ReelStyle,
    REEL_STYLES,
```

- [ ] **Step 3: Extend the step type union**

Find this line:

```typescript
    const [step, setStep] = useState<'input' | 'result' | 'editor' | 'generating' | 'restoring' | 'hooks' | 'linkedin' | 'threads'>('input');
```

Replace it with:

```typescript
    const [step, setStep] = useState<'input' | 'result' | 'editor' | 'generating' | 'restoring' | 'hooks' | 'linkedin' | 'threads' | 'expert-reels'>('input');
```

- [ ] **Step 4: Add reel state variables**

Find the Thread state block:

```typescript
    // Thread state
    const [tweets, setTweets] = useState<ThreadTweet[]>([]);
    const [selectedThreadStyle, setSelectedThreadStyle] = useState<ThreadStyle>(THREAD_STYLES[0]);
    const [threadTweetCount, setThreadTweetCount] = useState(5);
    const [isRegeneratingThread, setIsRegeneratingThread] = useState(false);
```

Add the following block directly after it:

```typescript
    // Expert Reel state
    const [reelScenes, setReelScenes] = useState<ReelScene[]>([]);
    const [selectedReelStyle, setSelectedReelStyle] = useState<ReelStyle>(REEL_STYLES[0]);
    const [isRegeneratingReel, setIsRegeneratingReel] = useState(false);
```

- [ ] **Step 5: Add generateAndProcessReel handler**

Find the `generateAndProcessThread` function (starts with `const generateAndProcessThread = async`). Add the following function directly after its closing `};`:

```typescript
    const generateAndProcessReel = async (prompt: string, style: ReelStyle) => {
        if (!prompt.trim()) return;
        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });
        setStep('generating');
        try {
            const generated = await generateExpertReel(prompt, style, GOOGLE_API_KEY);
            setReelScenes(generated);
            setSelectedReelStyle(style);
            setCompletedFormats(prev => prev.includes('expert-reels') ? prev : [...prev, 'expert-reels']);
            const idToSave = currentTopicId ?? Date.now().toString();
            await saveTopic({
                id: idToSave,
                title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
                type: 'expert-reel',
                previewText: generated[0]?.text ?? '',
                createdAt: Date.now(),
            });
            setCurrentTopicId(idToSave);
            setStep('expert-reels');
        } catch (e) {
            console.error(e);
            Alert.alert('Generation Failed', 'Failed to generate reel script. Please try again.');
            setStep('input');
        }
    };
```

- [ ] **Step 6: Add handleRegenerateReel handler**

Find the `handleRegenerateThread` function (starts with `const handleRegenerateThread = async`). Add the following function directly after its closing `};`:

```typescript
    const handleRegenerateReel = async (style: ReelStyle) => {
        if (!finalPrompt.trim() || isRegeneratingReel) return;
        setSelectedReelStyle(style);
        setIsRegeneratingReel(true);
        try {
            const generated = await generateExpertReel(finalPrompt, style, GOOGLE_API_KEY);
            setReelScenes(generated);
        } catch (e) {
            Alert.alert('Error', 'Failed to regenerate. Please try again.');
        } finally {
            setIsRegeneratingReel(false);
        }
    };
```

- [ ] **Step 7: Add expert-reels branch to handleFormatConfirm**

Find the `handleFormatConfirm` function. Inside it, find the `} else if (formatId === 'threads') {` block (which ends with `}`). Add the following branch directly after that block's closing `}`, before the final `else {` carousel branch:

```typescript
        } else if (formatId === 'expert-reels') {
            if (completedFormats.includes('expert-reels') && reelScenes.length > 0) {
                setStep('expert-reels');
            } else {
                generateAndProcessReel(inputText.trim(), selectedReelStyle);
            }
        }
```

The new block goes between the closing `}` of the `threads` branch and the final `} else {` (carousel) branch. After insertion the structure reads: `threads → expert-reels → else (carousel)`.

- [ ] **Step 8: Add expert-reels to session reset**

Find the new session reset `useEffect` block. It contains lines like:

```typescript
            setTweets([]);
            setSelectedThreadStyle(THREAD_STYLES[0]);
            setThreadTweetCount(5);
            setIsRegeneratingThread(false);
```

Add the following lines directly after those four lines:

```typescript
            setReelScenes([]);
            setSelectedReelStyle(REEL_STYLES[0]);
            setIsRegeneratingReel(false);
```

- [ ] **Step 9: Add expert-reels to handleBack**

Find the `handleBack` function. It contains:

```typescript
        } else if (step === 'threads') {
            setStep('input');
            setIsFormatModalVisible(true);
```

Add the following branch directly after:

```typescript
        } else if (step === 'expert-reels') {
            setStep('input');
            setIsFormatModalVisible(true);
```

- [ ] **Step 10: Commit**

```bash
git add app/\(main\)/index.tsx
git commit -m "feat: wire Expert Reels state and handlers into main screen"
```

---

## Task 6: Wire main screen — render branch and generating label

**Files:**
- Modify: `app/(main)/index.tsx`

- [ ] **Step 1: Add expert-reels render branch**

Find the `if (step === 'threads') {` render block:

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

Add the following block directly after the closing `}`:

```typescript
    if (step === 'expert-reels') {
        return (
            <ReelsView
                scenes={reelScenes}
                style={selectedReelStyle}
                isRegenerating={isRegeneratingReel}
                onBack={handleBack}
                onRegenerate={handleRegenerateReel}
                onScenesChange={setReelScenes}
            />
        );
    }
```

- [ ] **Step 2: Add generating label for expert-reels**

Find the generating label ternary. It currently looks something like:

```typescript
                        : selectedFormat === 'threads'
                        ? 'Writing your thread...'
```

Add the expert-reels case. Find the line with `'Writing your thread...'` and on the next line add:

```typescript
                        : selectedFormat === 'expert-reels'
                        ? 'Writing your reel script...'
```

- [ ] **Step 3: Commit**

```bash
git add app/\(main\)/index.tsx
git commit -m "feat: add Expert Reels render branch to main screen"
```

---

## Task 7: Enable Expert Reels in the format modal

**Files:**
- Modify: `components/FormatSelectionModal.tsx`

- [ ] **Step 1: Flip the implemented flag**

Find this block in `components/FormatSelectionModal.tsx`:

```typescript
    id:          'expert-reels',
    title:       'Expert Reels',
    description: 'Educational scripts',
    icon:        'play-circle-outline'         as const,
    implemented: false,
```

Replace `implemented: false` with `implemented: true`:

```typescript
    id:          'expert-reels',
    title:       'Expert Reels',
    description: 'Educational scripts',
    icon:        'play-circle-outline'         as const,
    implemented: true,
```

- [ ] **Step 2: Commit**

```bash
git add components/FormatSelectionModal.tsx
git commit -m "feat: enable Expert Reels format in format selection modal"
```

---

## Task 8: Manual verification

- [ ] **Step 1: Start the dev server**

```bash
npx expo start
```

Open on iOS simulator or device.

- [ ] **Step 2: Verify the format card is enabled**

1. Open the main screen, type any topic (e.g. "time management")
2. Tap the format picker
3. Confirm "Expert Reels" card is tappable (no "Soon" badge, not dimmed)

- [ ] **Step 3: Generate a reel**

1. Select Expert Reels and confirm
2. Confirm the generating screen shows "Writing your reel script..."
3. After generation, confirm the ReelsView screen opens
4. Confirm 5 scene cards appear: Hook (gold border/bg), Setup, Point 1, Point 2, CTA
5. Confirm each card shows a timing label (`~Ns`) in the top-right
6. Confirm the header shows a total duration badge (e.g. `~38s`)
7. Confirm the style label pill shows "Authoritative" (first style)

- [ ] **Step 4: Test editing**

1. Tap into the Hook text input — type a few words
2. Confirm the `~Ns` timing on the Hook card updates live
3. Confirm the header total duration badge updates live

- [ ] **Step 5: Test Copy all**

1. Tap "Copy all"
2. Paste into Notes — confirm format is:
   ```
   HOOK

   [hook text]

   SETUP

   [setup text]
   ...
   ```

- [ ] **Step 6: Test Share**

1. Tap "Share" — confirm native share sheet opens with the formatted script

- [ ] **Step 7: Test regenerate sheet**

1. Tap "Regenerate"
2. Confirm the sheet opens with 4 style pills: Authoritative, Conversational, Step-by-Step, Myth-Busting
3. Select "Myth-Busting" — confirm description updates below pills
4. Tap the CTA button — confirm reel regenerates with skeleton shimmer
5. After regeneration, confirm style label pill in header changed to "Myth-Busting"

- [ ] **Step 8: Test back navigation**

1. Tap back chevron from ReelsView — confirm returns to input screen with format modal open
2. Tap Expert Reels again — confirm it restores the previously generated reel (no re-generation)

- [ ] **Step 9: Test session reset**

1. Open the drawer and tap "+" (new session)
2. Confirm navigating back to input clears all reel state

- [ ] **Step 10: Final commit (if any fixes applied)**

```bash
git add -p
git commit -m "fix: [describe any fixes found during verification]"
```
