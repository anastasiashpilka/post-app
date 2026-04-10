import React, { useCallback, useEffect, useRef, useState } from 'react';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const PHRASES = [
  'Reading your mind...',
  'Brewing digital coffee...',
  'Drafting the perfect hook...',
  'Sprinkling viral dust...',
  'Curating aesthetic vibes...',
  'Teaching pixels to behave...',
  'Polishing your ideas to a shine...',
  'Finding the right emojis...',
  'Optimizing for engagement...',
  'Whispering secrets to the algorithm...',
] as const;

const INTERVAL_MS = 2400;
const FADE_MS = 380;

interface LoadingTextProps {
  color?: string;
  fontSize?: number;
  style?: object;
}

export default function LoadingText({
  color = '#6B7280',
  fontSize = 14,
  style,
}: LoadingTextProps) {
  const indexRef = useRef(0);
  const [phrase, setPhrase] = useState<string>(PHRASES[0]);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  // Called on the JS thread after the fade-out completes.
  const advance = useCallback(() => {
    indexRef.current = (indexRef.current + 1) % PHRASES.length;
    setPhrase(PHRASES[indexRef.current]);
    // Fade back in with the new text already rendered.
    opacity.value = withTiming(1, { duration: FADE_MS });
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      // Fade out, then swap text and fade in.
      opacity.value = withTiming(0, { duration: FADE_MS }, () => {
        runOnJS(advance)();
      });
    }, INTERVAL_MS);

    return () => clearInterval(id);
  }, [advance]);

  return (
    <Animated.Text
      style={[
        {
          color,
          fontSize,
          fontWeight: '500',
          textAlign: 'center',
          letterSpacing: 0.1,
        },
        style,
        animatedStyle,
      ]}
    >
      {phrase}
    </Animated.Text>
  );
}
