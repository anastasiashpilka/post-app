import 'react-native-url-polyfill/auto';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Dimensions, PanResponder, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import LandingPage from '../components/LandingPage';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { GuestModeContext } from '../contexts/GuestModeContext';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — Landing Page Curtain
 *
 * Same engine as bottom-sheet blinds (Animated + PanResponder).
 * Direction is inverted: curtain parks above screen and springs down.
 *
 *   ENTER
 *      0ms   curtain parked at translateY: -(SCREEN_H + 50)
 *            just above the visible area, never overshoots upward
 *      0ms   springs down to rest — same SHEET_SPRING as all blinds
 *   ~300ms   curtain settles at rest (translateY: 0, full screen coverage)
 *
 *   SWIPE-TO-COLLAPSE (full curtain surface, downward drag only)
 *      0ms   curtain tracks finger 1:1 downward (no resistance)
 *            gray handle bar sits at bottom of curtain — swipe toward it
 *   release  dy > 80px or vy > 0.5px/ms → exit at throw velocity
 *            timing proportional to remaining distance / vy (80–300ms)
 *   release  below threshold → spring snap-back  damping 30, stiffness 400
 * ───────────────────────────────────────────────────────────── */

const SCREEN_HEIGHT = Dimensions.get('window').height;

// Mirrors the blind constants from useSheetAnimation — one change applies everywhere.
const CURTAIN = {
  parkY:            -(SCREEN_HEIGHT + 50),  // just above screen, never visible before spring
  restY:            0,                      // fully covering screen
  dismissThreshold: 80,                     // px    — matches blind distanceThreshold
  dismissVelocity:  0.5,                    // px/ms — matches blind velocityThreshold
  minExitVelocity:  0.5,                    // px/ms — floor for exit-timing calculation
  entranceSpring: { damping: 40, stiffness: 350, mass: 0.9, useNativeDriver: true } as const,
  snapBack:       { damping: 30, stiffness: 400,             useNativeDriver: true } as const,
};

function CurtainWrapper({
  onDismiss,
  children,
}: {
  onDismiss: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();

  // Same two-value pattern as useSheetAnimation:
  //   curtainY  — driven by spring entrance and exit animation
  //   dragY     — live 1:1 finger offset, reset to 0 on release
  //   combined  — Animated.add so transform is always curtainY + dragY
  const curtainY   = useRef(new Animated.Value(CURTAIN.parkY)).current;
  const dragY      = useRef(new Animated.Value(0)).current;
  const combinedY  = useRef(Animated.add(curtainY, dragY)).current;
  const currentDragRef = useRef(0);

  // Spring the curtain into view after first paint — same SHEET_SPRING constants
  // as all bottom-sheet blinds. No jump: curtainY starts above screen (parkY)
  // so the initial render is invisible, then the spring fires after commit.
  useEffect(() => {
    Animated.spring(curtainY, { toValue: CURTAIN.restY, ...CURTAIN.entranceSpring }).start();
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      // Don't claim on initial touch — lets buttons and taps inside LandingPage work.
      onStartShouldSetPanResponder: () => false,
      // Claim on clearly downward moves anywhere on the curtain surface.
      onMoveShouldSetPanResponder: (_evt, g) =>
        g.dy > 3 && g.dy > Math.abs(g.dx) * 1.5,

      onPanResponderGrant: () => { dragY.stopAnimation(); },

      onPanResponderMove: (_evt, g) => {
        const drag = Math.max(0, g.dy);
        currentDragRef.current = drag;
        dragY.setValue(drag);
      },

      onPanResponderRelease: (_evt, g) => {
        const drag = currentDragRef.current;
        if (drag > CURTAIN.dismissThreshold || g.vy > CURTAIN.dismissVelocity) {
          // Merge drag offset into curtainY — same pattern as blinds.
          curtainY.setValue(drag);
          dragY.setValue(0);
          currentDragRef.current = 0;
          // Exit at throw velocity — curtain continues at finger speed, not fixed duration.
          const exitVelocity = Math.max(Math.abs(g.vy), CURTAIN.minExitVelocity);
          const exitDuration  = Math.max(80, Math.min(300, (SCREEN_HEIGHT - drag) / exitVelocity));
          Animated.timing(curtainY, {
            toValue:  SCREEN_HEIGHT,
            duration: exitDuration,
            useNativeDriver: true,
          }).start(({ finished }) => { if (finished) onDismiss(); });
        } else {
          currentDragRef.current = 0;
          Animated.spring(dragY, { toValue: 0, ...CURTAIN.snapBack }).start();
        }
      },

      onPanResponderTerminate: () => {
        currentDragRef.current = 0;
        Animated.spring(dragY, { toValue: 0, ...CURTAIN.snapBack }).start();
      },
    })
  ).current;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFillObject, { transform: [{ translateY: combinedY }] }]}
      {...panResponder.panHandlers}
    >
      <View style={curtainStyles.surface}>
        {children}
        <View style={[curtainStyles.handleZone, { backgroundColor: colors.background }]}>
          <View style={[curtainStyles.handlePill, { backgroundColor: colors.handle }]} />
        </View>
      </View>
    </Animated.View>
  );
}

function RootLayoutNav() {
  const { user, isInitialized } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const [guestMode, setGuestMode] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthGroup = segments[0] === '(main)';

    if (user && !inAuthGroup) {
      // Authenticated user: go to full app, clear guest mode
      setGuestMode(false);
      router.replace('/(main)');
    } else if (!user && inAuthGroup) {
      // Not logged in — fall through to show LandingPage below
    }
  }, [user, segments, isInitialized]);

  if (!isInitialized) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <GuestModeContext.Provider value={{ showLogin: () => setGuestMode(false) }}>
      <GestureHandlerRootView style={[styles.container, { backgroundColor: colors.background }]}>
        <Slot />
        {!user && !guestMode && (
          <CurtainWrapper onDismiss={() => setGuestMode(true)}>
            <LandingPage
              onGetStarted={() => {}}
              onLogin={() => {}}
              onContinueAsGuest={() => setGuestMode(true)}
            />
          </CurtainWrapper>
        )}
      </GestureHandlerRootView>
    </GuestModeContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

const curtainStyles = StyleSheet.create({
  // Full-surface wrapper — receives the pan gesture across the entire curtain
  surface: {
    flex: 1,
  },
  // Handle bar sits at the BOTTOM of the curtain.
  // User swipes top → bottom toward this bar to collapse the curtain.
  handleZone: {
    height: 36,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 8,  // breathing room above home indicator
  },
  handlePill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    opacity: 0.45,
  },
});
