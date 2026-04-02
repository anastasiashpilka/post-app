# Expert Reels — Prompt Improvement & Story Reels Removal

**Date:** 2026-03-31
**Status:** Approved

## Problem

The `generateExpertReel` prompt produces output that is too short and dry:
- `50-70 word` total ceiling forces single-sentence scenes (~10-14 words each)
- No guidance on tone, energy, or specificity
- The example in the prompt demonstrates the same terse style
- Result: 5 bullet points, not a speaking script

## Changes

### 1. Rewrite `generateExpertReel` prompt — `services/aiService.ts`

**Remove:** `Total word count across all 5 scenes: 50-70 words` and all per-scene word count targets.

**Replace with:** Sentence-count targets and quality-first guidance.

#### New per-scene targets

| Scene | Sentences | ~Words | ~Duration |
|-------|-----------|--------|-----------|
| Hook | 2 | 20-30 | ~10s |
| Setup | 2-3 | 25-40 | ~12s |
| Point 1 | 2-3 | 25-35 | ~12s |
| Point 2 | 2-3 | 25-35 | ~12s |
| CTA | 1-2 | 15-20 | ~7s |

Total: ~110-160 words, targeting 45-60 seconds when spoken.

#### New tone requirements (added to the prompt)

```
TONE:
- Speak as the most knowledgeable person in the room, genuinely excited to share this.
- Use specifics: numbers, concrete examples, real scenarios — not vague generalities.
- Natural spoken English. Short punchy sentences AND flowing connections between them.
- Every scene must earn its place — the viewer should feel they gained something real.
- Energy and conviction throughout. Never flat or academic.
```

#### New high-quality example (replaces the current one)

```
Hook^^^You don't have a time problem. You have a priority problem.|||Setup^^^Most people try to squeeze more into their day — more tasks, more meetings, more hustle. The creators who actually produce great work do the opposite.|||Point 1^^^They block two uninterrupted hours every morning before anything else. No email, no Slack, no calls. Just their most important work, done at peak mental energy.|||Point 2^^^Everything else — admin, messages, low-stakes decisions — gets batched into one afternoon block. You stop reacting all day and start making real progress on what actually matters.|||CTA^^^Try this for one week. Two hours in the morning, everything else after lunch. Then come back and tell me what changed.
```

#### Full updated OBJECTIVE + SCENE REQUIREMENTS section

```
OBJECTIVE: Write a 5-scene script for a 45-60 second Instagram/TikTok educational reel.

SCENE REQUIREMENTS:
1. Hook (2 sentences, ~20-30 words): Opens with a bold or surprising statement that stops the scroll. Creates instant curiosity or challenges a common assumption.
2. Setup (2-3 sentences, ~25-40 words): Frames the real problem or gap. Uses specifics. Creates "yes, exactly" recognition in the viewer.
3. Point 1 (2-3 sentences, ~25-35 words): First key insight. Concrete, actionable, uses an example or analogy if it helps land the idea.
4. Point 2 (2-3 sentences, ~25-35 words): Second key insight, builds on Point 1. Something the viewer can apply today.
5. CTA (1-2 sentences, ~15-20 words): Natural close. Invites engagement (save, follow, try it) without sounding forced.
```

### 2. Remove Story Reels — `components/FormatSelectionModal.tsx`

Delete the entire `storytelling-reels` entry from the `FORMATS` array:

```typescript
// DELETE this entire block:
{
    id:          'storytelling-reels',
    title:       'Story Reels',
    description: 'Narrative scripts',
    icon:        'book-outline'                as const,
    implemented: false,
},
```

Nothing else in the codebase references `'storytelling-reels'` — this is the only change needed.

## What is NOT changing

- `ReelScene` / `ReelStyle` types — unchanged
- `REEL_STYLES` constant — unchanged
- `ReelsView` component — unchanged
- All wiring in `app/(main)/index.tsx` — unchanged
- The output format (`|||` / `^^^` delimiters) — unchanged
- Parsing logic — unchanged
