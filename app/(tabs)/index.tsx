import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import CarouselEditor from '../../components/CarouselEditor';
import FormatSelectionModal from '../../components/FormatSelectionModal';
import { GOOGLE_API_KEY } from '../../Config';
import { useAuth } from '../../contexts/AuthContext';
import { useGuestMode } from '../../contexts/GuestModeContext';
import { useTheme } from '../../contexts/ThemeContext';
import { generateCarousel, transcribeAudio } from '../../services/aiService';
import { SlideData, WordItem } from '../../src/types';

const { width } = Dimensions.get('window');

type ScreenType = 'idea' | 'loading' | 'ready' | 'editor';
type InputMode  = 'voice' | 'text';

const SLIDE_COUNT_OPTIONS = [5, 6, 7, 8, 10];

/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — Ready screen entrance
 *
 *    0ms   screen mounts — checkmark hidden, content hidden
 *  100ms   checkmark springs in  (scale 0 → 1, opacity 0 → 1)
 *  460ms   content fades in      (opacity 0 → 1)
 * ───────────────────────────────────────────────────────────── */

const READY_TIMING = {
  check:   100,
  content: 460,
};

// ─── Step indicator ────────────────────────────────────────────────────────────

const STEPS = [
  { key: 'idea',     label: 'Idea'      },
  { key: 'generate', label: 'Generate'  },
  { key: 'design',   label: 'Customize' },
] as const;

type StepKey = typeof STEPS[number]['key'];

function stepFromScreen(screen: ScreenType): StepKey {
  if (screen === 'idea')    return 'idea';
  if (screen === 'loading') return 'generate';
  return 'design'; // ready + editor
}

function StepIndicator({ current, colors }: {
  current: StepKey;
  colors: { primary: string; border: string; text: string; textMuted: string };
}) {
  const currentIndex = STEPS.findIndex(s => s.key === current);
  return (
    <View style={stepStyles.row} accessibilityLabel={`Step ${currentIndex + 1} of ${STEPS.length}: ${current}`}>
      {STEPS.map((s, i) => {
        const done   = i < currentIndex;
        const active = i === currentIndex;
        return (
          <React.Fragment key={s.key}>
            <View style={stepStyles.stepCol}>
              <View style={[
                stepStyles.dot,
                done   && { backgroundColor: colors.primary },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
                !done && !active && { backgroundColor: 'transparent', borderColor: colors.border },
              ]}>
                {done && <Ionicons name="checkmark" size={10} color="#fff" />}
              </View>
              <Text style={[
                stepStyles.label,
                { color: active ? colors.primary : colors.textMuted },
                active && stepStyles.labelActive,
              ]}>
                {s.label}
              </Text>
            </View>
            {i < STEPS.length - 1 && (
              <View style={[
                stepStyles.line,
                { backgroundColor: i < currentIndex ? colors.primary : colors.border },
              ]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const stepStyles = StyleSheet.create({
  row:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 12, gap: 0 },
  stepCol:     { alignItems: 'center', gap: 4 },
  dot:         { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line:        { flex: 1, height: 2, marginHorizontal: 4, marginBottom: 14, borderRadius: 1 },
  label:       { fontSize: 11, fontWeight: '500' },
  labelActive: { fontWeight: '700' },
});

// ─── Slide dots loader ─────────────────────────────────────────────────────────

function SlideDotsLoader({ colors }: { colors: { primary: string } }) {
  const NUM  = 5;
  const anims = useRef(Array.from({ length: NUM }, () => new Animated.Value(0))).current;

  useEffect(() => {
    const STEP        = 260;
    const HOLD        = 280;
    const FADE        = 180;
    const TOTAL_CYCLE = NUM * STEP + HOLD + FADE + 300;

    const loops = anims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * STEP),
          Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }),
          Animated.delay(HOLD),
          Animated.timing(anim, { toValue: 0, duration: FADE, useNativeDriver: true }),
          Animated.delay(Math.max(0, TOTAL_CYCLE - i * STEP - 180 - HOLD - FADE)),
        ])
      )
    );

    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, []);

  return (
    <View style={dotsStyles.row}>
      {anims.map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            dotsStyles.dot,
            {
              backgroundColor: colors.primary,
              opacity:   anim.interpolate({ inputRange: [0, 1], outputRange: [0.18, 1] }),
              transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.35] }) }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const dotsStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
});

// ─── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showLogin } = useGuestMode();

  const [currentScreen, setCurrentScreen] = useState<ScreenType>('idea');
  const [isFormatModalVisible, setIsFormatModalVisible]   = useState(false);
  const [selectedFormat, setSelectedFormat]               = useState<string>('');

  // Input
  const [inputMode, setInputMode]     = useState<InputMode>('voice');
  const [textIdea, setTextIdea]       = useState('');
  const [slideCount, setSlideCount]   = useState(6);
  const [recording, setRecording]     = useState<Audio.Recording | null>(null);
  const [audioUri, setAudioUri]       = useState<string | null>(null);
  const [permissionResponse, requestPermission] = Audio.usePermissions();

  // Generation state
  const [step, setStep]                     = useState<string>('');
  const [slides, setSlides]                 = useState<SlideData[]>([]);
  const [generatedTopic, setGeneratedTopic] = useState('');
  const [generatedCount, setGeneratedCount] = useState(0);

  // Loading phase
  const [loadingPhase, setLoadingPhase]   = useState<0 | 1 | 2>(0);
  const loadingTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Animations
  const pulseAnim           = useRef(new Animated.Value(1)).current;
  const readyCheckScale     = useRef(new Animated.Value(0)).current;
  const readyCheckOpacity   = useRef(new Animated.Value(0)).current;
  const readyContentOpacity = useRef(new Animated.Value(0)).current;
  const editorFadeAnim      = useRef(new Animated.Value(0)).current;
  const editorSlideAnim     = useRef(new Animated.Value(20)).current;

  // Guest trial state
  const [guestUsed, setGuestUsed] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState('');
  const [undoAction, setUndoAction]     = useState<(() => void) | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;

  // ── Guest trial ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (user) return;
    AsyncStorage.getItem('guest_generation_used').then(val => {
      if (val === 'true') setGuestUsed(true);
    });
  }, [user]);

  const markGuestUsed = () => {
    setGuestUsed(true);
    AsyncStorage.setItem('guest_generation_used', 'true');
  };

  // ── Loading pulse + phase labels ──────────────────────────────────────────

  useEffect(() => {
    if (currentScreen === 'loading') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.18, duration: 750, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 750, useNativeDriver: true }),
        ])
      ).start();
      setLoadingPhase(0);
      loadingTimers.current = [
        setTimeout(() => setLoadingPhase(1), 2600),
        setTimeout(() => setLoadingPhase(2), 5200),
      ];
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      loadingTimers.current.forEach(clearTimeout);
      loadingTimers.current = [];
      setLoadingPhase(0);
    }
    return () => { loadingTimers.current.forEach(clearTimeout); };
  }, [currentScreen]);

  // ── Ready screen entrance ─────────────────────────────────────────────────

  useEffect(() => {
    if (currentScreen !== 'ready') return;
    readyCheckScale.setValue(0);
    readyCheckOpacity.setValue(0);
    readyContentOpacity.setValue(0);

    const t1 = setTimeout(() => {
      Animated.parallel([
        Animated.spring(readyCheckScale,   { toValue: 1, damping: 14, stiffness: 280, useNativeDriver: true }),
        Animated.timing(readyCheckOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    }, READY_TIMING.check);

    const t2 = setTimeout(() => {
      Animated.timing(readyContentOpacity, { toValue: 1, duration: 280, useNativeDriver: true }).start();
    }, READY_TIMING.content);

    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [currentScreen]);

  // ── Editor entrance ───────────────────────────────────────────────────────

  useEffect(() => {
    if (currentScreen !== 'editor') return;
    editorFadeAnim.setValue(0);
    editorSlideAnim.setValue(20);
    Animated.parallel([
      Animated.timing(editorFadeAnim,  { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.spring(editorSlideAnim, { toValue: 0, damping: 24, stiffness: 200, useNativeDriver: true }),
    ]).start();
  }, [currentScreen]);

  // ── Toast ─────────────────────────────────────────────────────────────────

  const showToast = (message: string, onUndo?: () => void) => {
    setToastMessage(message);
    setUndoAction(() => onUndo ?? null);
    toastOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(4000),
      Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setUndoAction(null));
  };

  // ── Helpers ───────────────────────────────────────────────────────────────

  const resetToIdea = () => {
    if (!user && guestUsed) {
      showLogin();
      return;
    }
    setSlides([]);
    setAudioUri(null);
    setTextIdea('');
    setStep('');
    setGeneratedTopic('');
    setGeneratedCount(0);
    setCurrentScreen('idea');
  };

  const handleSelectFormat = (formatId: string) => {
    setSelectedFormat(formatId);
    setIsFormatModalVisible(false);
  };

  const convertTextToWords = (text: string, slideIndex: number): WordItem[] =>
    text.split(/(\s+)/).map((str, i) => ({
      id: `s${slideIndex}-w${i}`, text: str, isHighlighted: false,
    }));

  const parseAndSetSlides = (rawText: string, topic: string) => {
    const rawSlides = rawText.split('|||').map(s => s.trim()).filter(s => s.length > 0);
    const newSlides: SlideData[] = rawSlides.map((rawSlide, index) => {
      const parts = rawSlide.split('^^^');
      const title = parts.length > 1 ? parts[0].trim() : 'Insight ✨';
      const body  = parts.length > 1 ? parts[1].trim() : parts[0].trim();
      return {
        id:      `slide-${Date.now()}-${index}`,
        title,
        body,
        rawText: rawSlide,
        words:   convertTextToWords(`${title}\n\n${body}`, index),
      };
    });
    if (newSlides.length === 0) {
      Alert.alert('Error', 'No slides were generated. Please try again.');
      setStep('');
      setCurrentScreen('idea');
      return;
    }
    setSlides(newSlides);
    setGeneratedTopic(topic.slice(0, 60));
    setGeneratedCount(newSlides.length);
    setStep('done');
    setCurrentScreen('ready');
  };

  // ── Recording ─────────────────────────────────────────────────────────────

  async function startRecording() {
    try {
      if (permissionResponse?.status !== 'granted') await requestPermission();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(rec);
    } catch {
      Alert.alert('Error', 'Failed to start recording');
    }
  }

  async function stopRecording() {
    if (!recording) return;
    setRecording(null);
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setAudioUri(uri);
  }

  async function processAudio(uri: string) {
    if (!uri) return;
    if (!user && guestUsed) { showLogin(); return; }
    try {
      setCurrentScreen('loading');
      setStep('transcribing');
      const base64Audio  = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
      const transcribed  = await transcribeAudio(base64Audio, GOOGLE_API_KEY);
      setStep('generating');
      const carouselRaw  = await generateCarousel(transcribed, GOOGLE_API_KEY, 'English', slideCount);
      parseAndSetSlides(carouselRaw, transcribed);
      if (!user) markGuestUsed();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred';
      Alert.alert('Error', message);
      setStep('');
      setCurrentScreen('idea');
    }
  }

  async function handleGenerateFromText() {
    if (!textIdea.trim()) return;
    if (!user && guestUsed) { showLogin(); return; }
    try {
      setCurrentScreen('loading');
      setStep('generating');
      const carouselRaw = await generateCarousel(textIdea.trim(), GOOGLE_API_KEY, 'English', slideCount);
      parseAndSetSlides(carouselRaw, textIdea.trim());
      if (!user) markGuestUsed();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred';
      Alert.alert('Error', message);
      setStep('');
      setCurrentScreen('idea');
    }
  }

  // ── Derived ───────────────────────────────────────────────────────────────

  const hasActiveInput = !!(recording || audioUri || textIdea.trim());
  const canGenerate    = inputMode === 'voice' ? !!audioUri && !recording : textIdea.trim().length > 0;

  // ── Header ────────────────────────────────────────────────────────────────

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <Text style={[styles.headerAppName, { color: colors.text }]}>Draft</Text>
        {!user && currentScreen === 'idea' && (
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={showLogin}
            accessibilityRole="button"
            accessibilityLabel="Log in or create account"
          >
            <Text style={[styles.loginBtnText, { color: colors.primary }]}>Log In</Text>
          </TouchableOpacity>
        )}
        {hasActiveInput && currentScreen === 'idea' && user && (
          <TouchableOpacity
            style={styles.headerResetBtn}
            onPress={resetToIdea}
            accessibilityRole="button"
            accessibilityLabel="Clear and start over"
          >
            <Ionicons name="close-circle-outline" size={22} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
      {currentScreen !== 'editor' && (
        <StepIndicator current={stepFromScreen(currentScreen)} colors={colors} />
      )}
    </View>
  );

  // ── Content ───────────────────────────────────────────────────────────────

  const renderContent = () => {
    switch (currentScreen) {

      // ── Idea screen ─────────────────────────────────────────────────────
      case 'idea':
        return (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            <ScrollView
              contentContainerStyle={styles.startScreen}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Hero */}
              <View style={styles.heroSection}>
                <View style={[styles.heroBadge, { backgroundColor: `${colors.primary}1A`, borderColor: `${colors.primary}38` }]}>
                  <Ionicons name="sparkles-outline" size={12} color={colors.primary} />
                  <Text style={[styles.heroBadgeText, { color: colors.primary }]}>AI Carousel Creator</Text>
                </View>
                <Text style={[styles.heroTitle, { color: colors.text }]}>
                  Turn any idea{'\n'}into a carousel
                </Text>
                <Text style={[styles.heroSubtitle, { color: colors.textMuted }]}>
                  Describe a topic — get Instagram-ready{'\n'}slides in seconds
                </Text>
              </View>

              {/* Preview slides */}
              <View style={styles.previewRow} accessibilityLabel="Example carousel slides preview">
                {[
                  { num: '01', text: 'Why 80% of creators burn out in year one' },
                  { num: '02', text: 'The 3-step formula that changes everything' },
                  { num: '03', text: 'Stop creating content from scratch' },
                ].map((s, i) => (
                  <View
                    key={i}
                    style={[
                      styles.previewSlide,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      {
                        transform: [{ rotate: i === 0 ? '-4deg' : i === 2 ? '4deg' : '0deg' }],
                        zIndex:    i === 1 ? 3 : 1,
                        marginTop: i === 1 ? -14 : 0,
                      },
                    ]}
                  >
                    <Text style={[styles.previewSlideNum,  { color: `${colors.text}40` }]}>{s.num}</Text>
                    <Text style={[styles.previewSlideText, { color: colors.text }]}>{s.text}</Text>
                    <View style={[styles.previewSlideBar, { backgroundColor: colors.primary }]} />
                  </View>
                ))}
              </View>

              {/* ── Input mode switcher ─────────────────────────────────── */}
              <View style={[styles.inputModeSwitcher, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {(['voice', 'text'] as InputMode[]).map(mode => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.inputModeTab,
                      inputMode === mode && { backgroundColor: colors.primary },
                    ]}
                    onPress={() => setInputMode(mode)}
                    accessibilityRole="button"
                    accessibilityLabel={mode === 'voice' ? 'Switch to voice input' : 'Switch to text input'}
                    accessibilityState={{ selected: inputMode === mode }}
                  >
                    <Ionicons
                      name={mode === 'voice' ? 'mic' : 'create-outline'}
                      size={15}
                      color={inputMode === mode ? colors.background : colors.textSecondary}
                    />
                    <Text style={[
                      styles.inputModeTabText,
                      { color: inputMode === mode ? colors.background : colors.textSecondary },
                    ]}>
                      {mode === 'voice' ? 'Voice' : 'Text'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* ── Voice panel ─────────────────────────────────────────── */}
              {inputMode === 'voice' && (
                <View style={styles.inputPanel}>
                  {!recording && !audioUri && (
                    <TouchableOpacity
                      style={styles.micButton}
                      onPress={startRecording}
                      accessibilityRole="button"
                      accessibilityLabel="Start voice recording"
                      accessibilityHint="Tap and describe your carousel idea by voice"
                    >
                      <View style={[styles.micRing, { backgroundColor: `${colors.primary}20`, borderColor: `${colors.primary}50` }]}>
                        <View style={[styles.micInner, { backgroundColor: colors.primary }]}>
                          <Ionicons name="mic" size={30} color={colors.background} />
                        </View>
                      </View>
                      <Text style={[styles.micLabel, { color: colors.text }]}>Tap to record your idea</Text>
                      <Text style={[styles.micHint, { color: colors.textMuted }]}>e.g. "5 habits of productive people"</Text>
                    </TouchableOpacity>
                  )}

                  {recording && (
                    <TouchableOpacity
                      style={styles.micButton}
                      onPress={stopRecording}
                      accessibilityRole="button"
                      accessibilityLabel="Stop recording"
                      accessibilityHint="Tap to stop and process your recording"
                    >
                      <View style={styles.micRingRecording}>
                        <View style={styles.micInnerRecording}>
                          <View style={styles.stopSquare} />
                        </View>
                      </View>
                      <Text style={[styles.micLabel, { color: colors.text }]}>Recording… tap to stop</Text>
                      <Text style={[styles.micHint, { color: colors.textMuted }]}>Speak your idea clearly</Text>
                    </TouchableOpacity>
                  )}

                  {audioUri && !recording && (
                    <View style={styles.audioReadyRow}>
                      <View style={[styles.audioReadyBox, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}40` }]}>
                        <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                        <Text style={[styles.audioReadyText, { color: colors.primary }]}>Voice recorded</Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.retakeBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                        onPress={() => setAudioUri(null)}
                        accessibilityRole="button"
                        accessibilityLabel="Re-record"
                      >
                        <Ionicons name="refresh-outline" size={15} color={colors.textSecondary} />
                        <Text style={[styles.retakeBtnText, { color: colors.textSecondary }]}>Retake</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {/* ── Text panel ──────────────────────────────────────────── */}
              {inputMode === 'text' && (
                <View style={styles.inputPanel}>
                  <TextInput
                    style={[
                      styles.ideaInput,
                      { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border },
                    ]}
                    value={textIdea}
                    onChangeText={setTextIdea}
                    placeholder={'e.g. "5 habits of productive people"\nor "Why morning routines matter"'}
                    placeholderTextColor={colors.textMuted}
                    multiline
                    autoFocus
                    maxLength={500}
                    accessibilityLabel="Carousel topic input"
                    accessibilityHint="Describe the topic for your carousel post"
                  />
                  {textIdea.length > 0 && (
                    <Text style={[
                      styles.charCounter,
                      { color: textIdea.length > 450 ? '#EF4444' : colors.textMuted },
                    ]}>
                      {textIdea.length} / 500
                    </Text>
                  )}
                </View>
              )}

              {/* ── Slide count selector ────────────────────────────────── */}
              <View style={styles.slideCountSection}>
                <Text style={[styles.slideCountLabel, { color: colors.textSecondary }]}>Number of slides</Text>
                <View style={styles.slideCountRow}>
                  {SLIDE_COUNT_OPTIONS.map(n => (
                    <TouchableOpacity
                      key={n}
                      style={[
                        styles.slideCountPill,
                        { borderColor: colors.border, backgroundColor: colors.surface },
                        slideCount === n && { backgroundColor: colors.primary, borderColor: colors.primary },
                      ]}
                      onPress={() => setSlideCount(n)}
                      accessibilityRole="button"
                      accessibilityLabel={`${n} slides`}
                      accessibilityState={{ selected: slideCount === n }}
                    >
                      <Text style={[
                        styles.slideCountPillText,
                        { color: slideCount === n ? colors.background : colors.textSecondary },
                        slideCount === n && { fontWeight: '700' },
                      ]}>
                        {n}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* ── Generate button ─────────────────────────────────────── */}
              <TouchableOpacity
                style={[
                  styles.generateBtn,
                  { backgroundColor: colors.primary },
                  !canGenerate && styles.generateBtnDisabled,
                ]}
                onPress={inputMode === 'voice'
                  ? () => { if (audioUri) processAudio(audioUri); }
                  : handleGenerateFromText}
                disabled={!canGenerate}
                accessibilityRole="button"
                accessibilityLabel={`Generate ${slideCount} slides`}
                accessibilityState={{ disabled: !canGenerate }}
              >
                <Ionicons name="sparkles" size={18} color={canGenerate ? colors.background : colors.textMuted} />
                <Text style={[
                  styles.generateBtnText,
                  { color: canGenerate ? colors.background : colors.textMuted },
                ]}>
                  Generate {slideCount} slides
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        );

      // ── Loading screen ───────────────────────────────────────────────────
      case 'loading': {
        const LOADING_STAGES = [
          {
            title:    step === 'transcribing' ? 'Understanding your idea…' : 'Crafting your carousel…',
            subtitle: step === 'transcribing' ? 'Transcribing your voice recording' : 'Building your slides',
          },
          { title: 'Structuring the story…',  subtitle: 'Organizing your ideas into a narrative' },
          { title: 'Almost ready…',            subtitle: 'Putting the finishing touches on' },
        ];
        const stage = step === 'transcribing' ? LOADING_STAGES[0] : LOADING_STAGES[loadingPhase];
        return (
          <View style={styles.loadingContainer}>
            <Animated.View style={[styles.loadingIconWrap, { transform: [{ scale: pulseAnim }] }]}>
              <View style={[styles.loadingIconBg, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}35` }]}>
                <Ionicons
                  name={step === 'transcribing' ? 'radio-outline' : 'images-outline'}
                  size={52}
                  color={colors.primary}
                />
              </View>
            </Animated.View>

            <Text style={[styles.loadingTitle,    { color: colors.text }]}>{stage.title}</Text>
            <Text style={[styles.loadingSubtitle, { color: colors.textMuted }]}>{stage.subtitle}</Text>

            <View style={styles.dotsSection}>
              <SlideDotsLoader colors={colors} />
              <Text style={[styles.dotsLabel, { color: colors.textMuted }]}>
                {step === 'transcribing' ? 'Listening…' : `Building ${slideCount} slides…`}
              </Text>
            </View>
          </View>
        );
      }

      // ── Ready screen ─────────────────────────────────────────────────────
      case 'ready':
        return (
          <View style={styles.readyContainer}>
            {/* Checkmark */}
            <Animated.View style={[
              styles.readyCheckWrap,
              { backgroundColor: `${colors.primary}1A`, borderColor: `${colors.primary}35` },
              { opacity: readyCheckOpacity, transform: [{ scale: readyCheckScale }] },
            ]}>
              <Ionicons name="checkmark" size={52} color={colors.primary} />
            </Animated.View>

            <Animated.View style={[styles.readyContent, { opacity: readyContentOpacity }]}>
              <Text style={[styles.readyTitle, { color: colors.text }]}>
                Your carousel is ready
              </Text>

              {/* Slide count badge */}
              <View style={[styles.readyBadge, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}38` }]}>
                <Ionicons name="images-outline" size={13} color={colors.primary} />
                <Text style={[styles.readyBadgeText, { color: colors.primary }]}>
                  {generatedCount} slides generated
                </Text>
              </View>

              {/* Topic snippet */}
              {generatedTopic.length > 0 && (
                <Text style={[styles.readyTopic, { color: colors.textMuted }]} numberOfLines={2}>
                  "{generatedTopic}{generatedTopic.length >= 60 ? '…' : ''}"
                </Text>
              )}

              <View style={[styles.readyDivider, { backgroundColor: colors.border }]} />

              {/* Open editor CTA */}
              <TouchableOpacity
                style={[styles.openEditorBtn, { backgroundColor: colors.primary }]}
                onPress={() => setCurrentScreen('editor')}
                accessibilityRole="button"
                accessibilityLabel="Open carousel editor"
              >
                <Text style={[styles.openEditorBtnText, { color: colors.background }]}>
                  Open Editor
                </Text>
                <Ionicons name="arrow-forward" size={18} color={colors.background} />
              </TouchableOpacity>

              {!user ? (
                <TouchableOpacity
                  style={[styles.guestCtaBanner, { backgroundColor: `${colors.action}18`, borderColor: `${colors.action}40` }]}
                  onPress={showLogin}
                  accessibilityRole="button"
                  accessibilityLabel="Sign up to create more carousels"
                >
                  <Ionicons name="lock-closed-outline" size={14} color={colors.action} />
                  <Text style={[styles.guestCtaText, { color: colors.action }]}>
                    Sign up to create more carousels
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.startOverBtn}
                  onPress={resetToIdea}
                  accessibilityRole="button"
                  accessibilityLabel="Start over with a new idea"
                >
                  <Text style={[styles.startOverText, { color: colors.textMuted }]}>Start over</Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          </View>
        );

      case 'editor':
        return null;

      default:
        return null;
    }
  };

  // ── Editor full-screen ────────────────────────────────────────────────────

  if (currentScreen === 'editor' && slides.length > 0) {
    return (
      <Animated.View style={{ flex: 1, opacity: editorFadeAnim, transform: [{ translateY: editorSlideAnim }] }}>
        <CarouselEditor
          slides={slides}
          onUpdateSlides={setSlides}
          onBack={() => {
            Alert.alert(
              'Go back?',
              'Your current carousel will be lost.',
              [
                { text: 'Keep Editing', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: resetToIdea },
              ],
            );
          }}
          onExport={() => {}}
          onRegenerate={resetToIdea}
        />
      </Animated.View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {renderHeader()}
      {renderContent()}

      <FormatSelectionModal
        visible={isFormatModalVisible}
        onClose={() => setIsFormatModalVisible(false)}
        onSelectFormat={handleSelectFormat}
      />

      {/* Toast */}
      <Animated.View style={[
        styles.toastContainer,
        { backgroundColor: colors.surfaceElevated, borderColor: colors.border, opacity: toastOpacity },
      ]}>
        <Text style={[styles.toastText, { color: colors.text }]}>{toastMessage}</Text>
        {undoAction && (
          <TouchableOpacity
            onPress={() => { undoAction(); toastOpacity.setValue(0); }}
            accessibilityRole="button"
            accessibilityLabel="Undo last action"
          >
            <Text style={[styles.undoText, { color: colors.primary }]}>Undo</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // ── Header ────────────────────────────────────────────────────────────────
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    minHeight: 32,
  },
  headerAppName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  headerResetBtn: {
    padding: 4,
  },
  loginBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  loginBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // ── Idea screen ───────────────────────────────────────────────────────────
  startScreen: {
    paddingHorizontal: 24,
    paddingBottom: 60,
    alignItems: 'center',
  },
  heroSection: {
    width: '100%',
    paddingTop: 4,
    paddingBottom: 28,
    alignItems: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    marginBottom: 20,
    gap: 6,
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  heroTitle: {
    fontSize: 34,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 40,
    marginBottom: 14,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 23,
  },

  // Preview slides
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    height: 150,
  },
  previewSlide: {
    width: 114,
    height: 132,
    borderRadius: 14,
    padding: 14,
    marginHorizontal: -10,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  previewSlideNum: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 9,
  },
  previewSlideText: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
  previewSlideBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
  },

  // ── Input mode switcher ───────────────────────────────────────────────────
  inputModeSwitcher: {
    flexDirection: 'row',
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  inputModeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 10,
  },
  inputModeTabText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // ── Input panels ──────────────────────────────────────────────────────────
  inputPanel: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 8,
  },
  // Voice
  micButton: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 8,
  },
  micRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  micRingRecording: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(239,68,68,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  micInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micInnerRecording: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopSquare: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  micLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 5,
  },
  micHint: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  audioReadyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 10,
    marginBottom: 8,
  },
  audioReadyBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  audioReadyText: {
    fontWeight: '600',
    fontSize: 14,
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  retakeBtnText: {
    fontSize: 14,
    fontWeight: '500',
  },
  // Text
  ideaInput: {
    width: '100%',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 16 : 18,
    paddingBottom: 18,
    fontSize: 16,
    lineHeight: 24,
    minHeight: 130,
    maxHeight: 200,
    textAlignVertical: 'top',
    borderWidth: 1,
    marginBottom: 4,
  },
  charCounter: {
    fontSize: 12,
    textAlign: 'right',
    width: '100%',
    marginBottom: 8,
    paddingRight: 4,
  },

  // ── Slide count selector ──────────────────────────────────────────────────
  slideCountSection: {
    width: '100%',
    marginTop: 12,
    marginBottom: 24,
  },
  slideCountLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  slideCountRow: {
    flexDirection: 'row',
    gap: 8,
  },
  slideCountPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  slideCountPillText: {
    fontSize: 15,
    fontWeight: '600',
  },

  // ── Generate button ───────────────────────────────────────────────────────
  generateBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingVertical: 17,
    paddingHorizontal: 28,
    borderRadius: 100,
  },
  generateBtnDisabled: {
    opacity: 0.35,
  },
  generateBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },

  // ── Loading screen ────────────────────────────────────────────────────────
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  loadingIconWrap: {
    marginBottom: 8,
  },
  loadingIconBg: {
    width: 110,
    height: 110,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  loadingSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  dotsSection: {
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  dotsLabel: {
    fontSize: 13,
    marginTop: 10,
    fontStyle: 'italic',
  },

  // ── Ready screen ──────────────────────────────────────────────────────────
  readyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 20,
  },
  readyCheckWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyContent: {
    alignItems: 'center',
    width: '100%',
    gap: 12,
  },
  readyTitle: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 100,
  },
  readyBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  readyTopic: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    fontStyle: 'italic',
    paddingHorizontal: 8,
  },
  readyDivider: {
    width: '40%',
    height: 1,
    marginVertical: 4,
  },
  openEditorBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 17,
    borderRadius: 100,
  },
  openEditorBtnText: {
    fontSize: 17,
    fontWeight: '700',
  },
  startOverBtn: {
    padding: 12,
  },
  startOverText: {
    fontSize: 14,
    fontWeight: '500',
  },
  guestCtaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  guestCtaText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // ── Toast ─────────────────────────────────────────────────────────────────
  toastContainer: {
    position: 'absolute',
    bottom: 90,
    left: 20,
    right: 20,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  toastText: {
    fontSize: 14,
    flex: 1,
  },
  undoText: {
    fontSize: 14,
    fontWeight: '600',
    paddingLeft: 12,
  },
});
