# LinkedIn Post Feature — Design Spec

**Date:** 2026-03-28
**Status:** Approved

---

## Overview

Add LinkedIn post generation as a fully implemented format in the app. When the user selects "LinkedIn Post" in `FormatSelectionModal`, the app generates a single professional post (~150–250 words) from their topic and shows a dedicated full-screen result view — `LinkedInPostView` — following the same pattern as `HooksView`.

---

## Generated Post Structure

A single text block, ~150–250 words (~900–1500 characters). No markdown. Paragraphs separated by blank lines:

```
[Hook — 1–2 sentences, scroll-stopper]

[Context / problem — 2–3 sentences]

[Insight / value — 2–3 sentences]

[Actionable takeaway — 2–3 sentences]

[CTA — 1 sentence, invites a comment or reaction]

#hashtag1 #hashtag2 #hashtag3
```

---

## AI Prompt

New function `generateLinkedInPost(topic, tone, apiKey)` in `services/aiService.ts`.

Uses `callGemini` with a prompt instructing:
- Role: LinkedIn content strategist
- Tone: one of `thought-leader | personal-story | educational | bold-take`
- Output: plain text, no markdown, paragraphs separated by `\n\n`, hashtags on last line separated by `\n\n`
- Length: 150–250 words
- No explicit output format delimiter (single post, not multi-part)

Returns `string` (the raw post text). Throws on failure.

---

## Tone Types

Defined as `LINKEDIN_TONES` constant exported from `aiService.ts`, same shape as `HOOK_TYPES`:

| id | name | stylePrompt |
|----|------|-------------|
| `thought-leader` | Thought Leader | Authoritative, confident, shares a non-obvious professional insight |
| `personal-story` | Personal Story | First-person narrative arc, before/after contrast, vulnerable but purposeful |
| `educational` | Educational | Clear, structured, teaches one concept with practical takeaways |
| `bold-take` | Bold Take | Contrarian, challenges conventional wisdom, no hedging |

---

## Navigation / Step

In `app/(main)/index.tsx`:

- Add `'linkedin'` to the `step` union type
- In `handleFormatConfirm`: when `formatId === 'linkedin'`, call `generateLinkedInPost`, set step to `'linkedin'`
- Render `<LinkedInPostView />` when `step === 'linkedin'` (same full-screen swap pattern as hooks)
- Save to history with `type: 'linkedin'` (extend `TopicHistoryItem` type)

---

## LinkedInPostView Component

**File:** `components/LinkedInPostView.tsx`

**Props:**
```ts
interface LinkedInPostViewProps {
  post: string;
  tone: LinkedInTone;
  topic: string;
  isRegenerating: boolean;
  onBack: () => void;
  onRegenerate: (tone: LinkedInTone) => void; // called from regenerate sheet on confirm
}
```

**Layout (same structure as HooksView):**

```
<root Animated.View flex:1>
  <SafeAreaView>           ← header
    <back chevron> · "LinkedIn Post" · (no header button)
  </SafeAreaView>

  <KeyboardAvoidingView flex:1>   ← content
    <ScrollView>
      <tone label row>             ← read-only, shows current tone name (small pill, non-interactive)
      <post card>                  ← colors.surface, borderRadius 16, padding 20
        <TextInput multiline>      ← inline editing, no mode toggle
        <char count badge>         ← bottom-right, "847 / 3000", red when > 2700
      </post card>
    </ScrollView>
  </KeyboardAvoidingView>

  <footer>                         ← borderTop, paddingBottom safe area
    <Copy btn (secondary)>  <Share btn (gold primary)>  <Regenerate btn (gold)>
  </footer>
</root>
```

**Tone display:** A single non-interactive pill above the card showing the current tone name (e.g. "Thought Leader"). `colors.primarySubtle` background, `colors.action` text. Display only — not tappable.

**Regenerate button:** In the footer (same as `HooksView`'s default footer state). Tapping opens a `RegenerateSheet`-style bottom sheet (`LinkedInRegenerateSheet`) with:
- Warning row: "Replaces the current post"
- Tone picker: 4 pills (same `LINKEDIN_TONES`), pre-selected to current tone
- CTA button: "Regenerate" (same tone) or "Switch to {tone name}" (different tone selected)
- Calls `onRegenerate(selectedTone)` on confirm

**Post card:**
- `TextInput` with `multiline`, `scrollEnabled={false}` (scroll handled by parent `ScrollView`)
- Font: 16px, lineHeight 26, `colors.text`
- `textAlignVertical: 'top'`
- No border on input itself — the card provides the container

**Character count:** `colors.textMuted` normally, `#EF4444` when > 2700 (no `colors.error` token exists). Shown as `{count} / 3000`.

**Copy button:** `Clipboard.setStringAsync(post)`, brief "Copied!" state for 1.5s (icon switches to checkmark).

**Share button:** `Share.share({ message: post })`.

**Regenerating state:** Post card shows a shimmer skeleton (same pattern as `SkeletonCard` in `HooksView`) while `isRegenerating` is true. TextInput and tone pills are non-interactive during regeneration.

**Entrance animation:** Same as `HooksView` — `fadeIn` + `slideUp` spring on mount.

---

## Storage

Extend `TopicHistoryItem` in `storageService.ts`:
- Add `type: 'carousel' | 'script' | 'linkedin'`
- Add `postText?: string` — stores the raw post string

Save on generation (same pattern as carousel history save in `index.tsx`).

---

## FormatSelectionModal

Change `linkedin` entry from `implemented: false` to `implemented: true`. No other changes needed — the modal already handles the format selection flow.

---

## Files Changed

| File | Change |
|------|--------|
| `services/aiService.ts` | Add `generateLinkedInPost`, `LINKEDIN_TONES`, `LinkedInTone` type |
| `src/types/index.ts` | No changes needed |
| `services/storageService.ts` | Extend `TopicHistoryItem` with `type: 'linkedin'` and `postText?` |
| `app/(main)/index.tsx` | Add `'linkedin'` step, wire up generation + render `LinkedInPostView` |
| `components/LinkedInPostView.tsx` | New component |
| `components/FormatSelectionModal.tsx` | Set `linkedin` → `implemented: true` |
