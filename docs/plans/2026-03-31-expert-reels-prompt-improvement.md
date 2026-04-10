# Expert Reels Prompt Improvement & Story Reels Removal

**Goal:** Replace the terse, dry Expert Reels AI prompt with a quality-first rewrite that produces 2-4 sentence scenes with energy and specificity, and remove the unimplemented Story Reels format card.

**Architecture:** Single prompt string replacement in `services/aiService.ts` inside `generateExpertReel`. Single object deletion in the `FORMATS` array in `components/FormatSelectionModal.tsx`. No type changes, no component changes, no wiring changes.

**Tech Stack:** TypeScript, Google Gemini API via `callGemini`

---

## File Map

| Action | File | Purpose |
|--------|------|---------|
| Modify | `services/aiService.ts` | Replace the prompt inside `generateExpertReel` |
| Modify | `components/FormatSelectionModal.tsx` | Delete `storytelling-reels` entry from FORMATS |

---

## Task 1: Rewrite the generateExpertReel prompt

**Files:**
- Modify: `services/aiService.ts`

- [ ] **Step 1: Replace the prompt inside generateExpertReel**

Open `services/aiService.ts`. Find the `generateExpertReel` function (around line 674). Inside it, find the template literal passed to `callGemini`. Replace the entire text string (from the opening backtick after `text:` to the closing backtick before `}]`) with the following:

```typescript
          text: `
ROLE: You are an expert short-form video scriptwriter for 45-60 second educational reels.

INPUT TOPIC: "${topic}"
STYLE: ${style.name}
STYLE INSTRUCTION: ${style.stylePrompt}

OBJECTIVE: Write a 5-scene script for a 45-60 second Instagram/TikTok educational reel.

SCENE REQUIREMENTS:
1. Hook (2 sentences, ~20-30 words): Opens with a bold or surprising statement that stops the scroll. Creates instant curiosity or challenges a common assumption.
2. Setup (2-3 sentences, ~25-40 words): Frames the real problem or gap with specifics. Creates "yes, exactly" recognition in the viewer.
3. Point 1 (2-3 sentences, ~25-35 words): First key insight. Concrete and actionable — uses an example or analogy if it helps land the idea.
4. Point 2 (2-3 sentences, ~25-35 words): Second key insight, builds on Point 1. Something the viewer can apply today.
5. CTA (1-2 sentences, ~15-20 words): Natural close. Invites engagement (save, follow, try it) without sounding forced.

TONE:
- Speak as the most knowledgeable person in the room, genuinely excited to share this.
- Use specifics: numbers, concrete examples, real scenarios — not vague generalities.
- Natural spoken English. Short punchy sentences AND flowing connections between them.
- Every scene must earn its place — the viewer should feel they gained something real.
- Energy and conviction throughout. Never flat or academic.

REQUIREMENTS:
- Write for someone speaking to camera — natural spoken English, not written prose.
- Zero markdown, zero emojis, zero hashtags.
- Follow the STYLE INSTRUCTION precisely.

*** OUTPUT FORMAT (CRITICAL — DO NOT DEVIATE) ***
Use exactly these 5 labels in this order, separated by |||:
Hook^^^[text]|||Setup^^^[text]|||Point 1^^^[text]|||Point 2^^^[text]|||CTA^^^[text]

Example (match this quality and length — not just the structure):
Hook^^^You don't have a time problem. You have a priority problem.|||Setup^^^Most people try to squeeze more into their day — more tasks, more meetings, more hustle. The creators who actually produce great work do the opposite.|||Point 1^^^They block two uninterrupted hours every morning before anything else. No email, no Slack, no calls. Just their most important work, done at peak mental energy.|||Point 2^^^Everything else — admin, messages, low-stakes decisions — gets batched into one afternoon block. You stop reacting all day and start making real progress on what actually matters.|||CTA^^^Try this for one week. Two hours in the morning, everything else after lunch. Then come back and tell me what changed.
          `,
```

- [ ] **Step 2: Verify the change looks correct**

```bash
grep -n "45-60 second\|TONE:\|earn its place" services/aiService.ts
```

Expected output: 3 matching lines inside the `generateExpertReel` function.

- [ ] **Step 3: Verify no other part of the function was accidentally changed**

```bash
grep -n "generateExpertReel\|split('|||')\|filter(s => s" services/aiService.ts
```

Expected: export declaration, the split/filter parsing chain — all still present.

- [ ] **Step 4: Commit**

```bash
git add services/aiService.ts
git commit -m "feat: rewrite generateExpertReel prompt for richer, more energetic output"
```

---

## Task 2: Remove Story Reels from the format modal

**Files:**
- Modify: `components/FormatSelectionModal.tsx`

- [ ] **Step 1: Delete the storytelling-reels entry**

Open `components/FormatSelectionModal.tsx`. Find and delete the following block (including the trailing comma if present):

```typescript
  {
    id:          'storytelling-reels',
    title:       'Story Reels',
    description: 'Narrative scripts',
    icon:        'book-outline'                as const,
    implemented: false,
  },
```

- [ ] **Step 2: Verify it is gone**

```bash
grep -n "storytelling-reels\|Story Reels\|book-outline" components/FormatSelectionModal.tsx
```

Expected: no output.

- [ ] **Step 3: Verify the FORMATS array is still valid (no trailing comma issues)**

```bash
grep -n "implemented:" components/FormatSelectionModal.tsx
```

Expected: exactly 4 lines (carousel, linkedin, expert-reels, hooks — all `implemented: true`).

- [ ] **Step 4: Commit**

```bash
git add components/FormatSelectionModal.tsx
git commit -m "feat: remove unimplemented Story Reels format from format modal"
```

---

## Manual Verification

- [ ] Start the dev server: `npx expo start`
- [ ] Open format picker — confirm only 4 cards: Carousel, LinkedIn Post, Threads, Expert Reels, Hooks (no Story Reels card)
- [ ] Generate an Expert Reel on any topic — confirm each scene is 2-4 sentences with energy and specifics
- [ ] Confirm the total duration badge in the header now shows ~45-60s range (not ~20s)
