# Thread Format Design

**Date:** 2026-03-28
**Status:** Approved

## Overview

Add a Twitter/X thread format to the post-app alongside the existing carousel, LinkedIn post, and hooks formats. Users input a topic, configure a tweet count and style, and receive a generated thread of editable tweet cards.

## Data Types (`services/aiService.ts`)

```typescript
export interface ThreadTweet {
  id: string;
  text: string;      // editable by user
  charCount: number; // derived from text.length
}

export interface ThreadStyle {
  id: string;
  name: string;
  description: string;
  stylePrompt: string;
}

export const THREAD_STYLES: ThreadStyle[] = [
  { id: 'educational',   name: 'Educational', description: 'Teach something step by step',  stylePrompt: '...' },
  { id: 'storytelling',  name: 'Story',        description: 'Narrative arc with a payoff',   stylePrompt: '...' },
  { id: 'controversial', name: 'Hot Take',     description: 'Bold opinion, build the case',  stylePrompt: '...' },
  { id: 'data-driven',   name: 'Data-Driven',  description: 'Stats and research backed',     stylePrompt: '...' },
  { id: 'how-to',        name: 'How-To',       description: 'Practical steps / listicle',    stylePrompt: '...' },
];
```

### Generation function

```typescript
generateThread(prompt: string, style: ThreadStyle, count: number, apiKey: string): Promise<ThreadTweet[]>
```

- Gemini prompt instructs: max 280 chars per tweet, tweets separated by `|||`
- First tweet is the hook; last tweet is a CTA or summary
- Returns parsed `ThreadTweet[]` with `id` (timestamp + index) and initial `charCount`

## Format Selection Modal (`components/FormatSelectionModal.tsx`)

- Flip the existing threads entry: `implemented: false` → `true`
- Add a `TweetCountSection` component (mirrors `SlideCountSection`) — visible only when `selectedId === 'threads'`
  - Stepper: 3–10 tweets, default 5
- Pass `threadTweetCount` as a new prop alongside the existing `slideCount`
- `onConfirm` signature extended to include `threadTweetCount`

## `ThreadsView` Component (`components/ThreadsView.tsx`)

### Props

```typescript
interface ThreadsViewProps {
  tweets: ThreadTweet[];
  style: ThreadStyle;
  topic: string;
  isRegenerating: boolean;
  onBack: () => void;
  onRegenerate: (style: ThreadStyle) => void;
  onTweetsChange: (tweets: ThreadTweet[]) => void;
}
```

### Layout

- **Header:** back button + "Thread" title + topic chip
- **ScrollView** of tweet cards:
  - Tweet number badge (1/, 2/, 3/…)
  - `TextInput` (multiline, editable) — updates `tweets` via `onTweetsChange`
  - Character count `{n}/280` — grey ≤ 280, red > 280
  - Per-card copy icon button
- **Footer (absolute bottom):** "Copy All" + "Share" (native Share sheet) + "Regenerate"
- **Regenerate sheet:** `useSheetAnimation` hook, lets user pick a different `ThreadStyle`

### Animations

- Entrance: fade + slide up, spring `{ damping: 22, stiffness: 200 }` (same as LinkedIn/Hooks)
- Skeleton shimmer on cards during `isRegenerating`

## Main Screen (`app/(main)/index.tsx`)

### New state

```typescript
const [tweets, setTweets] = useState<ThreadTweet[]>([]);
const [selectedThreadStyle, setSelectedThreadStyle] = useState<ThreadStyle>(THREAD_STYLES[0]);
const [threadTweetCount, setThreadTweetCount] = useState(5);
const [isRegeneratingThread, setIsRegeneratingThread] = useState(false);
```

`step` type gains `'threads'`.

### `handleFormatConfirm` new branch

```typescript
else if (formatId === 'threads') {
  if (completedFormats.includes('threads') && tweets.length > 0) {
    setStep('threads');
  } else {
    generateAndProcessThread(inputText.trim(), selectedThreadStyle, threadTweetCount);
  }
}
```

### `generateAndProcessThread`

Follows `generateAndProcessLinkedIn` pattern:
1. Set `isRegeneratingThread = true`, navigate to generating screen
2. Call `generateThread()`
3. Set `tweets`, add `'threads'` to `completedFormats`, set step to `'threads'`
4. On error: Alert + reset to `'input'`

### View rendering

```typescript
if (step === 'threads') {
  return <ThreadsView
    tweets={tweets}
    style={selectedThreadStyle}
    topic={inputText}
    isRegenerating={isRegeneratingThread}
    onBack={() => setStep('input')}
    onRegenerate={(style) => generateAndProcessThread(inputText, style, threadTweetCount)}
    onTweetsChange={setTweets}
  />;
}
```

## Files to Create / Modify

| Action | File |
|--------|------|
| Create | `components/ThreadsView.tsx` |
| Modify | `services/aiService.ts` — add `ThreadTweet`, `ThreadStyle`, `THREAD_STYLES`, `generateThread` |
| Modify | `components/FormatSelectionModal.tsx` — enable threads, add `TweetCountSection` |
| Modify | `app/(main)/index.tsx` — state, handler, rendering |

## Out of Scope

- Saving threads to history (can be added later following the `storageService` pattern)
- Thread scheduling or posting directly to Twitter/X
- Per-tweet image attachments
