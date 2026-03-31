# Expert Reels — Design Spec

**Date:** 2026-03-31
**Status:** Approved

## Overview

Implement the Expert Reels format: AI-generated educational video reel scripts for 30-45s Instagram Reels / TikTok. Outputs a sequence of labeled scene cards the creator reads while filming, each with a live-updating duration estimate.

Story Reels (the other stubbed format) is deferred — it requires personal context the AI cannot reliably generate.

---

## Target Output

A 5-scene script totalling ~38s at punchy reel pacing (2.5 words/second):

| Scene  | Role  | ~Duration |
|--------|-------|-----------|
| Hook   | hook  | ~5s       |
| Setup  | body  | ~6s       |
| Point 1 | body | ~8s       |
| Point 2 | body | ~8s       |
| CTA    | cta   | ~5s       |

---

## Data Layer

### Types (added to `services/aiService.ts`)

```ts
interface ReelScene {
  id: string;
  role: 'hook' | 'body' | 'cta';  // drives visual treatment
  label: string;                    // "Hook", "Setup", "Point 1", "Point 2", "CTA"
  text: string;
}

interface ReelStyle {
  id: string;
  name: string;
  description: string;
}
```

Duration is not stored — computed live from text:
```ts
Math.round(text.trim().split(/\s+/).filter(Boolean).length / 2.5)
```

### REEL_STYLES constant

| id | name | description |
|----|------|-------------|
| `authoritative` | Authoritative | Confident expert voice, direct and credible |
| `conversational` | Conversational | Friendly and approachable, like talking to a friend |
| `step-by-step` | Step-by-Step | Numbered walkthrough, easy to follow |
| `myth-busting` | Myth-Busting | Challenges common misconceptions on the topic |

### AI Function

```ts
generateExpertReel(topic: string, style: ReelStyle, apiKey: string): Promise<ReelScene[]>
```

**AI output format** (same delimiters as threads):
```
Hook^^^text|||Setup^^^text|||Point 1^^^text|||Point 2^^^text|||CTA^^^text
```

**Parsing:** split on `|||`, then `^^^`. Assign role by label match:
- `"Hook"` → `'hook'`
- `"CTA"` → `'cta'`
- everything else → `'body'`

Generate a UUID (`Math.random` based) for each scene `id`.

---

## ReelsView Component (`components/ReelsView.tsx`)

Full-screen view. Same structural pattern as `ThreadsView`.

### Header
- Back chevron (left)
- "Expert Reel" title (center, `colors.textSecondary`)
- Total duration badge (right): `~Xs total` — live sum of all scene durations, updates as user edits

### Scene Cards

**Hook card** (visually distinct):
- `borderColor: colors.action`
- `backgroundColor: colors.primarySubtle`
- Label color: `colors.action`

**Body cards** (Setup, Point 1, Point 2):
- `borderColor: colors.border` (hairline)
- `backgroundColor: colors.surface`
- Label color: `colors.textSecondary`

**CTA card:**
- Same as body card
- Label color: `colors.action` (subtle distinction, no border change)

**Each card contains:**
- Top row: role label (left) + timing badge `~Ns` (right, `colors.textMuted`)
- Multiline `TextInput` (editable, `scrollEnabled={false}`)
- Timing updates live on every keystroke

### Skeleton
Same shimmer pattern as `SkeletonThread` — 3-4 placeholder cards while generating.

### Footer (3 buttons, same layout as ThreadsView)
- **Copy all** — copies labeled sections: `HOOK\n\n[text]\n\nSETUP\n\n[text]\n\n...`
- **Share** — native Share sheet with same formatted text
- **Regenerate** — opens `ReelRegenerateSheet`

---

## ReelRegenerateSheet

Bottom sheet, same pattern as `ThreadRegenerateSheet` (`useSheetAnimation`):

- Drag handle
- Title: "Regenerate reel"
- Warning row: "Replaces the current reel"
- Style pills: Authoritative / Conversational / Step-by-Step / Myth-Busting
- Style description text below pills
- CTA: "Regenerate" or "Switch to [style name]"

---

## Main Screen Wiring (`app/(main)/index.tsx`)

### New state
```ts
const [reelScenes, setReelScenes] = useState<ReelScene[]>([]);
const [selectedReelStyle, setSelectedReelStyle] = useState<ReelStyle>(REEL_STYLES[0]);
const [isRegeneratingReel, setIsRegeneratingReel] = useState(false);
```

### Step union
`'expert-reels'` added to the step type.

### handleFormatConfirm
New branch for `'expert-reels'`:
- If `completedFormats` includes `'expert-reels'` and `reelScenes.length > 0` → restore (set step to `'expert-reels'`)
- Otherwise → call `generateAndProcessReel`

### generateAndProcessReel
Async function following the same pattern as `generateAndProcessThread`:
1. Set step to `'generating'`
2. Call `generateExpertReel(inputText, selectedReelStyle, GOOGLE_API_KEY)`
3. On success: `setReelScenes`, add `'expert-reels'` to `completedFormats`, set step to `'expert-reels'`, save to history
4. On error: `Alert.alert('Generation Failed', ...)`

### handleRegenerateReel
Async function following the same pattern as `handleRegenerateThread`:
1. Set `isRegeneratingReel(true)`
2. Call `generateExpertReel(finalPrompt, style, GOOGLE_API_KEY)`
3. On success: `setReelScenes(generated)`, `setSelectedReelStyle(style)`
4. On error: Alert
5. Finally: `setIsRegeneratingReel(false)`

### Session reset
Clears `reelScenes`, `selectedReelStyle` (reset to `REEL_STYLES[0]`), `isRegeneratingReel`.

### Render
```tsx
if (step === 'expert-reels') {
  return (
    <ReelsView
      scenes={reelScenes}
      style={selectedReelStyle}
      isRegenerating={isRegeneratingReel}
      onBack={() => setStep('input')}
      onRegenerate={handleRegenerateReel}
      onScenesChange={setReelScenes}
    />
  );
}
```

### Generating label
```ts
selectedFormat === 'expert-reels' ? 'Writing your reel script...' : ...
```

---

## Format Modal (`components/FormatSelectionModal.tsx`)

Single change: flip `implemented: false` → `implemented: true` for the `'expert-reels'` entry.

---

## History

Save on successful generation via `storageService.saveTopic`:
```ts
{
  id: generateId(),
  title: inputText (truncated),
  type: 'expert-reel',
  previewText: reelScenes[0].text,  // hook scene — most descriptive
  createdAt: new Date().toISOString(),
}
```

Scenes are **not persisted** — regeneration is fast and cheap; restoring scenes adds storage complexity not worth it yet.

`TopicHistoryItem.type` union extended to include `'expert-reel'`.

---

## What is NOT in scope

- Story Reels — deferred
- Scene reordering
- Per-scene copy (only copy-all)
- Reel length selector (fixed at 30-45s / 5 scenes)
- Teleprompter / presentation mode
