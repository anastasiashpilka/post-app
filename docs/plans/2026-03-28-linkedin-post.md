# LinkedIn Post Feature Implementation Plan

**Goal:** Add a fully working LinkedIn post generation format — AI-generated single-post text with tone selection, inline editing, copy, share, and regenerate via bottom sheet.

**Architecture:** Mirror the existing `HooksView` pattern — a dedicated full-screen `LinkedInPostView` component rendered when `step === 'linkedin'` in `app/(main)/index.tsx`. Tone selection lives in a `LinkedInRegenerateSheet` bottom sheet triggered from the footer. AI generation is a new `generateLinkedInPost` function in `aiService.ts`.

**Tech Stack:** React Native (Animated API), Reanimated v3, RNGH GestureDetector, expo-clipboard, expo-haptics, `useSheetAnimation` hook, Gemini API via `callGemini`.

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `services/aiService.ts` | Modify | Add `LinkedInTone`, `LINKEDIN_TONES`, `generateLinkedInPost` |
| `services/storageService.ts` | Modify | Extend `TopicHistoryItem` with `'linkedin'` type and `postText?` |
| `components/LinkedInPostView.tsx` | Create | Full-screen result view + `LinkedInRegenerateSheet` sub-component |
| `app/(main)/index.tsx` | Modify | Add `'linkedin'` step, state, handlers, render block |
| `components/FormatSelectionModal.tsx` | Modify | Set `linkedin` → `implemented: true` |

---

## Task 1: Install expo-clipboard

**Files:**
- Modify: `package.json` (via expo install)

- [ ] **Step 1: Install the package**

```bash
npx expo install expo-clipboard
```

Expected output: package added, `package.json` updated with `"expo-clipboard": "~x.x.x"`.

- [ ] **Step 2: Verify install**

```bash
grep "expo-clipboard" package.json
```

Expected: line like `"expo-clipboard": "~7.0.0"` (version may differ).

---

## Task 2: Add LinkedIn AI types and function to aiService.ts

**Files:**
- Modify: `services/aiService.ts`

- [ ] **Step 1: Add `LinkedInTone` type and `LINKEDIN_TONES` constant**

Open `services/aiService.ts`. After the `HOOK_TYPES` array (around line 75), insert:

```typescript
// ─── LinkedIn Post Types ──────────────────────────────────────────────────────

export interface LinkedInTone {
  id: string;
  name: string;
  description: string;
  stylePrompt: string;
}

export const LINKEDIN_TONES: LinkedInTone[] = [
  {
    id: 'thought-leader',
    name: 'Thought Leader',
    description: 'Authoritative, confident professional insight',
    stylePrompt: 'Write with authority and confidence. Share a non-obvious professional insight that challenges conventional thinking. Speak from experience, not theory. No hedging.',
  },
  {
    id: 'personal-story',
    name: 'Personal Story',
    description: 'First-person narrative with before/after arc',
    stylePrompt: 'Open with a personal story. Use "I" voice throughout. Create a before/after contrast — struggle, turning point, outcome. Be vulnerable but purposeful.',
  },
  {
    id: 'educational',
    name: 'Educational',
    description: 'Clear, structured, teaches one concept',
    stylePrompt: 'Teach one concept clearly. Introduce the concept, explain why it matters, give practical steps or examples. Direct and actionable.',
  },
  {
    id: 'bold-take',
    name: 'Bold Take',
    description: 'Contrarian, challenges conventional wisdom',
    stylePrompt: 'Challenge a widely-held belief or common practice. Be direct and confident. No hedging. Make a strong declarative statement and defend it.',
  },
];
```

- [ ] **Step 2: Add `generateLinkedInPost` function**

At the bottom of `services/aiService.ts`, after `generateMoreSlides`, add:

```typescript
export const generateLinkedInPost = async (
  topic: string,
  tone: LinkedInTone,
  apiKey: string,
): Promise<string> => {
  if (!apiKey) throw new Error('API Key is missing');

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
ROLE: You are an expert LinkedIn content strategist.

INPUT TOPIC: "${topic}"
TONE: ${tone.name}
TONE INSTRUCTION: ${tone.stylePrompt}

OBJECTIVE: Write a single LinkedIn post about the topic using the specified tone.

REQUIREMENTS:
1. Length: 150–250 words exactly.
2. Structure:
   - Hook (1–2 sentences, scroll-stopper)
   - Context or problem (2–3 sentences)
   - Insight or value (2–3 sentences)
   - Actionable takeaway (2–3 sentences)
   - CTA (1 sentence, invites a comment or reaction)
   - 3–5 relevant hashtags on their own line
3. Separate each paragraph with a blank line.
4. Hashtags on the final line, separated by spaces.
5. NO markdown. NO asterisks. NO bullet points. Plain text only.
6. Follow the TONE INSTRUCTION precisely.
7. Write for LinkedIn — professional but human, not corporate jargon.

*** OUTPUT FORMAT (CRITICAL — DO NOT DEVIATE) ***
Output ONLY the post text. No intro, no commentary, no labels. Just the post.
          `,
        }],
      }],
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error('AI returned no content.');
    const result = data.candidates[0]?.content?.parts?.[0]?.text;
    if (!result) throw new Error('AI returned no content.');
    return stripMarkdown(result.trim());
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};
```

- [ ] **Step 3: Commit**

```bash
git add services/aiService.ts
git commit -m "feat: add LinkedInTone types and generateLinkedInPost AI function"
```

---

## Task 3: Extend TopicHistoryItem in storageService.ts

**Files:**
- Modify: `services/storageService.ts`

- [ ] **Step 1: Update the type union and add `postText` field**

In `services/storageService.ts`, find:

```typescript
export interface TopicHistoryItem {
    id: string;
    title: string;
    type: 'carousel' | 'script';
    slides?: SlideData[];
    createdAt: number;
    previewText?: string;
    language?: string;
}
```

Replace with:

```typescript
export interface TopicHistoryItem {
    id: string;
    title: string;
    type: 'carousel' | 'script' | 'linkedin';
    slides?: SlideData[];
    postText?: string;
    createdAt: number;
    previewText?: string;
    language?: string;
}
```

- [ ] **Step 2: Commit**

```bash
git add services/storageService.ts
git commit -m "feat: extend TopicHistoryItem with linkedin type and postText field"
```

---

## Task 4: Create LinkedInPostView.tsx

**Files:**
- Create: `components/LinkedInPostView.tsx`

- [ ] **Step 1: Create the file with the full component**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/LinkedInPostView.tsx
git commit -m "feat: add LinkedInPostView component with regenerate sheet"
```

---

## Task 5: Wire up LinkedIn in app/(main)/index.tsx

**Files:**
- Modify: `app/(main)/index.tsx`

- [ ] **Step 1: Add imports**

In the import block that reads:
```typescript
import {
    generateCarousel,
    generateHooks,
    transcribeAudio,
    HOOK_TYPES,
    HookItem,
    HookType,
} from '../../services/aiService';
```

Replace with:
```typescript
import {
    generateCarousel,
    generateHooks,
    generateLinkedInPost,
    transcribeAudio,
    HOOK_TYPES,
    LINKEDIN_TONES,
    HookItem,
    HookType,
    LinkedInTone,
} from '../../services/aiService';
```

Also add `LinkedInPostView` import after the `HooksView` import line:
```typescript
import LinkedInPostView from '../../components/LinkedInPostView';
```

- [ ] **Step 2: Add `'linkedin'` to the step type and add state**

Find:
```typescript
    const [step, setStep] = useState<'input' | 'result' | 'editor' | 'generating' | 'restoring' | 'hooks'>('input');
```

Replace with:
```typescript
    const [step, setStep] = useState<'input' | 'result' | 'editor' | 'generating' | 'restoring' | 'hooks' | 'linkedin'>('input');
```

After the existing hooks state lines:
```typescript
    const [isRegeneratingHooks, setIsRegeneratingHooks] = useState(false);
    const [completedFormats, setCompletedFormats] = useState<string[]>([]);
```

Add:
```typescript
    // LinkedIn state
    const [linkedInPost, setLinkedInPost] = useState('');
    const [linkedInTone, setLinkedInTone] = useState<LinkedInTone>(LINKEDIN_TONES[0]);
    const [isRegeneratingLinkedIn, setIsRegeneratingLinkedIn] = useState(false);
```

- [ ] **Step 3: Add `generateAndProcessLinkedIn` function**

After `generateAndProcessHooks` (around line 380), add:

```typescript
    const generateAndProcessLinkedIn = async (prompt: string, tone: LinkedInTone) => {
        if (!prompt.trim()) return;
        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });
        setStep('generating');
        try {
            const post = await generateLinkedInPost(prompt, tone, GOOGLE_API_KEY);
            setLinkedInPost(post);
            setLinkedInTone(tone);
            setCompletedFormats(prev => prev.includes('linkedin') ? prev : [...prev, 'linkedin']);
            await saveTopic({
                id: currentTopicId ?? Date.now().toString(),
                title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
                type: 'linkedin',
                postText: post,
                createdAt: Date.now(),
                previewText: post.substring(0, 100),
            });
            setStep('linkedin');
        } catch (e) {
            console.error(e);
            Alert.alert('Generation Failed', 'Failed to generate LinkedIn post. Please try again.');
            setStep('input');
        }
    };
```

- [ ] **Step 4: Add `handleRegenerateLinkedIn` function**

After `handleChangeHookType`, add:

```typescript
    const handleRegenerateLinkedIn = async (tone: LinkedInTone) => {
        if (!finalPrompt.trim() || isRegeneratingLinkedIn) return;
        setLinkedInTone(tone);
        setIsRegeneratingLinkedIn(true);
        try {
            const post = await generateLinkedInPost(finalPrompt, tone, GOOGLE_API_KEY);
            setLinkedInPost(post);
        } catch (e) {
            Alert.alert('Error', 'Failed to regenerate. Please try again.');
        } finally {
            setIsRegeneratingLinkedIn(false);
        }
    };
```

- [ ] **Step 5: Handle `'linkedin'` in `handleFormatConfirm`**

Find the `handleFormatConfirm` function. It currently has:
```typescript
    const handleFormatConfirm = (formatId: string, hookTypeId?: string) => {
        setSelectedFormat(formatId);
        setIsFormatModalVisible(false);

        if (formatId === 'hooks') {
            ...
        } else {
            // Restore cached result if carousel already generated
            if (completedFormats.includes('carousel') && slides.length > 0) {
                setStep('editor');
            } else {
                handleGenerateTopic();
            }
        }
    };
```

Replace the entire function with:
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
        } else {
            if (completedFormats.includes('carousel') && slides.length > 0) {
                setStep('editor');
            } else {
                handleGenerateTopic();
            }
        }
    };
```

- [ ] **Step 6: Add `'linkedin'` to `handleBack`**

Find:
```typescript
    const handleBack = () => {
        if (step === 'hooks') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'editor') {
            setStep('input');
        }
    };
```

Replace with:
```typescript
    const handleBack = () => {
        if (step === 'hooks') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'linkedin') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'editor') {
            setStep('input');
        }
    };
```

- [ ] **Step 7: Add the `'linkedin'` render block**

Find the `if (step === 'hooks')` block:
```typescript
    if (step === 'hooks') {
        return (
            <HooksView
                ...
            />
        );
    }
```

Immediately after it, add:
```typescript
    if (step === 'linkedin') {
        return (
            <LinkedInPostView
                post={linkedInPost}
                tone={linkedInTone}
                topic={finalPrompt}
                isRegenerating={isRegeneratingLinkedIn}
                onBack={handleBack}
                onRegenerate={handleRegenerateLinkedIn}
            />
        );
    }
```

- [ ] **Step 8: Commit**

```bash
git add "app/(main)/index.tsx"
git commit -m "feat: wire up LinkedIn post step in main screen"
```

---

## Task 6: Enable LinkedIn in FormatSelectionModal

**Files:**
- Modify: `components/FormatSelectionModal.tsx`

- [ ] **Step 1: Change `implemented` flag**

Find:
```typescript
  {
    id:          'linkedin',
    title:       'LinkedIn Post',
    description: 'Professional content',
    icon:        'business-outline'            as const,
    implemented: false,
  },
```

Replace with:
```typescript
  {
    id:          'linkedin',
    title:       'LinkedIn Post',
    description: 'Professional content',
    icon:        'business-outline'            as const,
    implemented: true,
  },
```

- [ ] **Step 2: Commit**

```bash
git add components/FormatSelectionModal.tsx
git commit -m "feat: enable LinkedIn Post format in format selection modal"
```

---

## Task 7: Smoke test

- [ ] **Step 1: Start the dev server**

```bash
npx expo start
```

- [ ] **Step 2: Verify the happy path**

1. Open app → tap the main action button to open FormatSelectionModal
2. Confirm "LinkedIn Post" tile is now tappable (not grayed out)
3. Select "LinkedIn Post" → confirm loading screen appears with spinner
4. Confirm `LinkedInPostView` renders with:
   - "LinkedIn Post" header title + back chevron
   - A tone pill showing "Thought Leader"
   - Post text card with the generated text
   - Character count bottom-right of card
   - Footer: Copy · Share · Regenerate buttons
5. Tap "Regenerate" → confirm bottom sheet slides up with 4 tone pills and a CTA button
6. Select a different tone (e.g. "Bold Take") → tap "Switch to Bold Take" → confirm loading state (skeleton shimmer) → new post appears with tone pill updated
7. Tap "Copy" → confirm "Copied!" state for 1.5s
8. Tap "Share" → confirm native share sheet opens
9. Tap back chevron → confirm returns to input screen and format modal reopens

- [ ] **Step 3: Verify cached result**

1. Without changing the topic, re-open FormatSelectionModal → select LinkedIn Post again
2. Confirm it jumps straight to the result screen (no re-generation)
