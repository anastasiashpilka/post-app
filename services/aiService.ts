import { SlideData } from "../src/types";

// ─── Hook Types ───────────────────────────────────────────────────────────────

export interface HookItem {
  id: string;
  text: string;
}

export interface HookType {
  id: string;
  name: string;
  description: string;
  example: string;
  stylePrompt: string;
}

export const HOOK_TYPES: HookType[] = [
  {
    id: 'common-mistake',
    name: 'Common Mistake',
    description: 'Call out a mistake your audience makes',
    example: 'Stop wasting your budget on tactics from 5 years ago.',
    stylePrompt: 'Call out the most common mistake people make about this topic. Start by pointing out what most people get dangerously wrong, then hint at the real solution.',
  },
  {
    id: 'storytelling',
    name: 'Storytelling',
    description: 'Open with a compelling personal story',
    example: 'I used to fail at this until one thing changed everything.',
    stylePrompt: 'Open with a personal story arc. Use "I used to..." or "I almost gave up..." openings. Create narrative tension with a before/after contrast.',
  },
  {
    id: 'curiosity-gap',
    name: 'Curiosity Gap',
    description: 'Create irresistible intrigue',
    example: 'What if everything you knew about this was wrong?',
    stylePrompt: 'Create a gap between what the reader knows and what they desperately want to know. Use rhetorical questions and hint at a surprising reveal without giving it away.',
  },
  {
    id: 'bold-statement',
    name: 'Bold Statement',
    description: 'Open with a confident, polarizing claim',
    example: 'Most advice on this topic is completely backwards.',
    stylePrompt: 'Make a strong, declarative statement that challenges a widespread assumption. Be bold, confident, and slightly controversial. No hedging.',
  },
  {
    id: 'question-hook',
    name: 'Question Hook',
    description: 'Ask the question they\'re afraid to ask',
    example: 'Why does everyone else\'s strategy work except yours?',
    stylePrompt: 'Ask powerful questions the reader desperately wants answered. Make them feel seen and understood — like you\'re reading their mind.',
  },
  {
    id: 'hot-take',
    name: 'Hot Take',
    description: 'Share a contrarian opinion',
    example: 'The "best practice" everyone follows is actually hurting you.',
    stylePrompt: 'Challenge conventional wisdom with a strong contrarian opinion. Disagree with popular advice and defend it confidently.',
  },
  {
    id: 'secret-reveal',
    name: 'Secret Reveal',
    description: 'Hint at insider knowledge',
    example: 'There\'s a strategy most experts won\'t tell you about.',
    stylePrompt: 'Hint at revealing insider knowledge, a secret, or something "most people don\'t know." Build intrigue around exclusive or hidden information.',
  },
  {
    id: 'before-after',
    name: 'Before / After',
    description: 'Show a dramatic transformation',
    example: 'Six months ago I was struggling. Here\'s what changed.',
    stylePrompt: 'Show a dramatic transformation. Contrast the before state (struggle, failure, confusion) with an implied after state (success, clarity, results).',
  },
];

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
    stylePrompt: 'Write with authority. Share a non-obvious insight drawn from direct professional experience. Name a pattern you have personally observed. Reference a specific result or observation, not general theory. No hedging, no "I think", no "perhaps".',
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
    stylePrompt: 'Use short paragraphs, each carrying one idea. Introduce the concept, explain why it matters, then give 2–3 concrete examples or steps. End with what the reader should do today. Direct and actionable.',
  },
  {
    id: 'bold-take',
    name: 'Bold Take',
    description: 'Contrarian, challenges conventional wisdom',
    stylePrompt: 'Name a specific widely-held belief and directly contradict it. Open with the claim, then defend it with one concrete reason. No softening language. The reader should feel slightly uncomfortable agreeing with you.',
  },
];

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

// Free-tier models in priority order — on quota/unavailability we walk down the list.
const FREE_TIER_MODELS = [
  'gemini-2.5-flash',         // 5 RPM  · 250K TPM · best quality
  'gemini-2.5-flash-lite',    // 10 RPM · 250K TPM
  'gemini-3-flash',           // 5 RPM  · 250K TPM
  'gemini-3.1-flash-lite',    // 15 RPM · 250K TPM · highest RPM
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const stripMarkdown = (text: string): string => {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/_(.*?)_/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .trim();
};

const parseSlides = (text: string, startIndex: number = 0): SlideData[] => {
  return text.split('|||').map((slideStr: string, index: number) => {
    const [rawTitle, rawBody] = slideStr.split('^^^').map(s => s.trim());
    const title = stripMarkdown(rawTitle || '');
    const body = stripMarkdown(rawBody || '');
    const realIndex = startIndex + index;
    return {
      id: Date.now().toString() + Math.random(),
      title: title || `Slide ${realIndex + 1}`,
      body,
      rawText: slideStr,
      words: body.split(/\s+/).filter(w => w.length > 0).map((w, i) => ({ id: i.toString(), text: w, isHighlighted: false }))
    };
  });
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  return String(error);
};

/** Converts technical Google API errors into actionable messages for the user. */
const friendlyApiError = (message: string): string => {
  if (message.includes('has not been used') || message.includes('is disabled')) {
    return 'The Gemini API is not enabled for this project. Visit Google Cloud Console → APIs & Services → Enable "Generative Language API", then retry.';
  }
  if (message.includes('API key not valid') || message.includes('API_KEY_INVALID') || message.includes('invalid API key')) {
    return 'Your Gemini API key is invalid. Please check the key in your environment settings.';
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('quota')) {
    return 'Gemini API quota exceeded. Please wait a moment and try again.';
  }
  if (message.includes('PERMISSION_DENIED')) {
    return 'API access denied. Make sure the Gemini API is enabled and your key has the correct permissions.';
  }
  return message;
};

const shouldFallback = (message: string): boolean =>
  message.includes('RESOURCE_EXHAUSTED') ||
  message.includes('quota') ||
  message.includes('not found') ||
  message.includes('NOT_FOUND');

/**
 * Calls the Gemini generateContent API, automatically falling back through
 * FREE_TIER_MODELS when a model returns a quota/rate-limit error.
 */
const callGemini = async (apiKey: string, body: object): Promise<unknown> => {
  let lastError: Error = new Error('All Gemini free-tier models quota exceeded. Please try again later.');

  for (const model of FREE_TIER_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      );
      const data = await response.json() as { error?: { message?: string }; candidates?: unknown[] };

      if (data.error) {
        const msg = data.error.message ?? JSON.stringify(data.error);
        if (shouldFallback(msg)) {
          lastError = new Error(friendlyApiError(msg));
          continue;
        }
        throw new Error(friendlyApiError(msg));
      }

      return data;
    } catch (error: unknown) {
      const msg = getErrorMessage(error);
      if (shouldFallback(msg)) {
        lastError = new Error(friendlyApiError(msg));
        continue;
      }
      throw error;
    }
  }

  throw lastError;
};

// ─── Main Functions ────────────────────────────────────────────────────────────

export const transcribeAudio = async (base64Audio: string, apiKey: string): Promise<string> => {
  if (!apiKey) throw new Error("API Key is missing");

  const data = await callGemini(apiKey, {
    contents: [{
      parts: [
        { text: "You are an expert transcriber. The audio contains a user requesting a social media post topic. Transcribe the speech. If the audio is unclear, muffled, or has background noise, use your advanced reasoning to INFER the user's intent and reconstruct the most likely topic. Remove stuttering and filler words. Output specific, clear English text representing the user's request. If absolutely nothing is intelligible, return the text: 'General lifestyle tips'." },
        { inline_data: { mime_type: "audio/mp4", data: base64Audio } }
      ]
    }],
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
    ]
  }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Transcription returned empty result");
  return text;
};

export const generateCarousel = async (text: string, apiKey: string, language: string = 'English', slideCount: number = 6): Promise<string> => {
  if (!apiKey) throw new Error("API Key is missing");

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
          ROLE: You are an expert social media content strategist.

          INPUT TOPIC: "${text}"
          LANGUAGE: Respond strictly in ${language}

          OBJECTIVE: Create EXACTLY ${slideCount} slides for an Instagram carousel based STRICTLY on the input topic.

          CONTENT GUIDELINES:
          1. **Relevance**: The content must be 100% relevant to the INPUT TOPIC. Do not hallucinate unrelated themes.
          2. **Style**: Professional, engaging, and clear. Adjust tone to match the topic (e.g., professional for business, fun for lifestyle).
          3. **Structure**:
             - Slide 1: Hook/Title (Make it catchy).
             - Slide 2: Problem/Context.
             - Middle Slides: Value/Steps/Insights (scale to fill ${slideCount} slides).
             - Last Slide: Conclusion & Call to Action.
          4. **Length**: Keep body text concise (20-40 words per slide). No walls of text.
          5. **Slide count**: You MUST produce EXACTLY ${slideCount} slides — no more, no fewer.

          *** OUTPUT FORMAT (CRITICAL, DO NOT DEVIATE) ***
          - You MUST separate EVERY slide with exactly "|||" (no quotes).
          - You MUST separate the Header and Body inside a slide with exactly "^^^" (no quotes).
          - Do NOT number the slides. Do NOT add Markdown blocks like \`\`\` or any other text outside the slides.
          - Format: HEADER^^^BODY

          Example Format (Structure ONLY):
          Catchy Headline^^^Introductory text that hooks the reader.|||Key Point 1^^^Explanation of the first point.|||Key Point 2^^^Explanation of the second point.

          CRITICAL: DO NOT deviate from the topic "${text}". Ensure the language is entirely ${language}. Output EXACTLY ${slideCount} slides.
          `
        }]
      }]
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error("AI returned no content.");
    const result = data.candidates[0]?.content?.parts?.[0]?.text;
    if (!result) throw new Error("AI returned no content.");
    return result;
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};

export const updateCarouselWithAI = async (currentSlides: SlideData[], instruction: string, apiKey: string): Promise<string> => {
  if (!apiKey) throw new Error("API Key is missing");

  try {
    const slidesContext = currentSlides.map(s => `[Header]: ${s.title} [Body]: ${s.body}`).join('\n---\n');

    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
          Act as a Senior Content Editor.

          CURRENT SLIDES:
          ${slidesContext}

          USER INSTRUCTION: "${instruction}"

          TASK: Update the slides based on the user's instruction.
          - **Relevance**: Follow the instruction PRECISELY. Do not add unrelated content.
          - **Tone**: Maintain consistency with the existing slides.
          - **Length**: Keep it concise (20-40 words per body).

          OUTPUT FORMAT:
          - Separate slides with "|||"
          - Separate Header and Body with "^^^"
          - Return ALL slides.
          `
        }]
      }]
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    const result = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!result) throw new Error("AI returned empty result");
    return result;
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};

export const translateCarousel = async (slides: SlideData[], language: string, apiKey: string): Promise<SlideData[]> => {
  if (!apiKey) throw new Error("API Key missing");

  const slidesText = slides.map(s => `${s.title}^^^${s.body}`).join('|||');

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
          ROLE: Professional Translator.
          TASK: Translate the following Instagram Carousel slides into ${language}.

          INPUT FORMAT: Title^^^Body|||Title^^^Body
          INPUT:
          ${slidesText}

          REQUIREMENTS:
          1. Maintain the "premium educational" tone.
          2. Keep length similar (approx 20-35 words per slide).
          3. OUTPUT STRICTLY in the same format: Title^^^Body|||Title^^^Body
          `
        }]
      }]
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error("AI translation returned no content.");
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resultText) throw new Error("No translation returned");

    const translatedSlides = parseSlides(resultText);
    return translatedSlides.map((s, i) => ({
      ...s,
      id: slides[i]?.id || s.id,
      words: (s.body || '').split(' ').map((w, j) => ({ id: j.toString(), text: w, isHighlighted: false }))
    }));
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};

export const generateHooks = async (
  topic: string,
  hookType: HookType,
  apiKey: string,
  count: number = 6,
): Promise<HookItem[]> => {
  if (!apiKey) throw new Error('API Key is missing');

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
          ROLE: You are an elite social media copywriter specializing in high-converting hooks.

          INPUT TOPIC: "${topic}"
          HOOK STYLE: ${hookType.name}
          STYLE INSTRUCTION: ${hookType.stylePrompt}

          OBJECTIVE: Generate EXACTLY ${count} unique "${hookType.name}" hooks for this topic.

          REQUIREMENTS:
          1. Each hook must be 2-4 sentences (25-60 words). No more, no less.
          2. They must be instantly scroll-stopping and ultra-specific to the topic.
          3. Every hook must be a DISTINCT variation — different angle, opening, and phrasing.
          4. Zero hashtags, zero emojis, zero markdown formatting.
          5. Write for Instagram/LinkedIn — authentic, direct, no corporate jargon.
          6. Follow the STYLE INSTRUCTION precisely.
          7. Output EXACTLY ${count} hooks — no more, no fewer.

          *** OUTPUT FORMAT (CRITICAL — DO NOT DEVIATE) ***
          - Separate EVERY hook with exactly "|||" (no quotes)
          - No numbering. No labels. No extra text before or after.
          - Just the hook texts separated by |||

          Example (structure only): First hook text goes here.|||Second hook text goes here.|||Third hook text goes here.
          `
        }]
      }]
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error('AI returned no content.');
    const result = data.candidates[0]?.content?.parts?.[0]?.text;
    if (!result) throw new Error('AI returned no content.');

    return result
      .split('|||')
      .map(h => h.trim())
      .filter(h => h.length > 0)
      .map((text, i) => ({ id: `hook-${Date.now()}-${i}`, text: stripMarkdown(text) }));
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};

export const generateMoreSlides = async (currentSlides: SlideData[], countToAdd: number, topic: string, apiKey: string): Promise<SlideData[]> => {
  if (!apiKey) throw new Error("API Key missing");

  const context = currentSlides.map(s => `[${s.title}]: ${s.body}`).join('\n');

  try {
    const data = await callGemini(apiKey, {
      contents: [{
        parts: [{
          text: `
          ROLE: Expert Content Creator.
          TASK: Extend the Instagram Carousel by ${countToAdd} slides.

          TOPIC: ${topic}
          CURRENT SLIDES:
          ${context}

          INSTRUCTION: Write ${countToAdd} NEW slides that seamlessly continue the narrative.
          - **Relevance**: Strictly follow the TOPIC: ${topic}.
          - **Flow**: Ensure the transition from the last slide is smooth.
          - **Length**: 20-40 words per slide body. Concise.

          OUTPUT FORMAT:
          Title^^^Body|||Title^^^Body
          (Do not number them, just separations)
          `
        }]
      }]
    }) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };

    if (!data.candidates || data.candidates.length === 0) throw new Error("AI extension returned no content.");
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resultText) throw new Error("No extension returned");

    return parseSlides(resultText, currentSlides.length);
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};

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

    const rawTweets = result
      .split('|||')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    if (rawTweets.length === 0) {
      throw new Error('AI returned no tweets.');
    }
    // Truncate silently if the model returned more than requested
    const tweetTexts = rawTweets.length > count ? rawTweets.slice(0, count) : rawTweets;

    return tweetTexts.map((text, i) => {
      const clean = stripMarkdown(text);
      return { id: `tweet-${Date.now()}-${i}`, text: clean, charCount: clean.length };
    });
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};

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
      })
      .filter(s => s.text.trim().length > 0);
  } catch (error: unknown) {
    throw new Error(friendlyApiError(getErrorMessage(error)));
  }
};
