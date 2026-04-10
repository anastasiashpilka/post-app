/* ─────────────────────────────────────────────────────────
 * CURTAIN ANIMATION STORYBOARD
 * hooks/useSheetAnimation.ts
 *
 * Shared animation engine for every bottom-sheet curtain.
 * Uses RNGH Gesture.Pan() + Reanimated shared values —
 * same approach as CarouselEditor reorder/text-edit sheets.
 *
 *   OPEN
 *      0ms   backdrop + sheet reset to initial state
 *      0ms   backdrop fades in  (0 → 1, 260ms timing)
 *      0ms   sheet springs up   (+SCREEN_HEIGHT → 0)
 *   ~200ms   sheet settles at rest (spring, no overshoot)
 *
 *   CLOSE (tap backdrop / Done button)
 *      0ms   backdrop fades out (1 → 0, 200ms)
 *      0ms   sheet slides down  (0 → +SCREEN_HEIGHT, 220ms)
 *    220ms   isRendered → false, Modal unmounts
 *
 *   SWIPE-TO-DISMISS (GestureDetector on handle zone)
 *      0ms   sheet follows finger 1:1
 *            backdrop fades proportionally
 *   release  dy > 80px or vy > 500px/s → exit at throw velocity
 *   release  below threshold → spring back to rest
 * ───────────────────────────────────────────────────────── */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export const SHEET_BACKDROP_COLOR = 'rgba(22, 20, 51, 0.58)';

const TIMING = { backdropIn: 260, backdropOut: 200, slideOut: 220 };
const SHEET_SPRING   = { damping: 40, stiffness: 350, mass: 0.9 };
const SNAPBACK_SPRING = { damping: 30, stiffness: 400 };
const SWIPE = { distanceThreshold: 80, velocityThreshold: 500 };

interface Options {
  visible: boolean;
  onClose: () => void;
}

export interface SheetAnimationResult {
  isRendered: boolean;
  backdropStyle: ReturnType<typeof useAnimatedStyle>;
  sheetStyle: ReturnType<typeof useAnimatedStyle>;
  dismissGesture: ReturnType<typeof Gesture.Pan>;
}

export function useSheetAnimation({ visible, onClose }: Options): SheetAnimationResult {
  const backdropO = useSharedValue(0);
  const sheetY    = useSharedValue(SCREEN_HEIGHT);
  const [isRendered, setIsRendered] = useState(false);
  const hasBeenShown = useRef(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const callOnClose        = useCallback(() => { onCloseRef.current(); }, []);
  const setIsRenderedFalse = useCallback(() => { setIsRendered(false); }, []);

  useEffect(() => {
    if (visible) {
      hasBeenShown.current = true;
      sheetY.value    = SCREEN_HEIGHT;
      backdropO.value = 0;
      setIsRendered(true);
    } else if (hasBeenShown.current) {
      backdropO.value = withTiming(0, { duration: TIMING.backdropOut });
      sheetY.value    = withTiming(SCREEN_HEIGHT, { duration: TIMING.slideOut, easing: Easing.ease },
        (finished?: boolean) => { if (finished) runOnJS(setIsRenderedFalse)(); });
    }
  }, [visible]);

  useEffect(() => {
    if (isRendered && visible) {
      backdropO.value = withTiming(1, { duration: TIMING.backdropIn });
      sheetY.value    = withSpring(0, SHEET_SPRING);
    }
  }, [isRendered, visible]);

  const dismissGesture = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetY(-8)
    .onUpdate((e) => {
      'worklet';
      sheetY.value    = Math.max(0, e.translationY);
      backdropO.value = interpolate(e.translationY, [0, 300], [1, 0], Extrapolation.CLAMP);
    })
    .onEnd((e) => {
      'worklet';
      const drag = Math.max(0, e.translationY);
      if (drag > SWIPE.distanceThreshold || e.velocityY > SWIPE.velocityThreshold) {
        const exitVelocity = Math.max(Math.abs(e.velocityY) / 1000, 0.5);
        const exitDuration = Math.max(80, Math.min(300, (SCREEN_HEIGHT - drag) / exitVelocity));
        backdropO.value = withTiming(0, { duration: exitDuration });
        sheetY.value    = withTiming(SCREEN_HEIGHT, { duration: exitDuration, easing: Easing.ease },
          (finished?: boolean) => {
            'worklet';
            if (finished) { runOnJS(setIsRenderedFalse)(); runOnJS(callOnClose)(); }
          });
      } else {
        sheetY.value    = withSpring(0, SNAPBACK_SPRING);
        backdropO.value = withTiming(1, { duration: 180 });
      }
    });

  const backdropStyle = useAnimatedStyle(() => { 'worklet'; return { opacity: backdropO.value }; });
  const sheetStyle    = useAnimatedStyle(() => { 'worklet'; return { transform: [{ translateY: sheetY.value }] }; });

  return { isRendered, backdropStyle, sheetStyle, dismissGesture };
}
