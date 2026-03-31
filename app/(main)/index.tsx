import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDrawerProgress } from '@react-navigation/drawer';
import { DrawerActions } from '@react-navigation/native';
import { Audio as ExpoAudio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Easing,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    Animated as RNAnimated,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    UIManager,
    View,
} from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import CarouselEditor from '../../components/CarouselEditor';
import FormatSelectionModal from '../../components/FormatSelectionModal';
import HooksView from '../../components/HooksView';
import LinkedInPostView from '../../components/LinkedInPostView';
import ThreadsView from '../../components/ThreadsView';
import ReelsView from '../../components/ReelsView';
import LoadingText from '../../components/LoadingText';
import { GOOGLE_API_KEY } from '../../Config';
import { useTheme } from '../../contexts/ThemeContext';
import {
    generateCarousel,
    generateHooks,
    generateLinkedInPost,
    generateThread,
    generateExpertReel,
    transcribeAudio,
    HOOK_TYPES,
    LINKEDIN_TONES,
    THREAD_STYLES,
    HookItem,
    HookType,
    LinkedInTone,
    ThreadTweet,
    ThreadStyle,
    ReelScene,
    ReelStyle,
    REEL_STYLES,
} from '../../services/aiService';
import { getTopicById, saveTopic } from '../../services/storageService';

const { width } = Dimensions.get('window');


// Animated scrim that darkens content as drawer slides in — synced with gesture.
// Uses negative top/bottom offsets to extend past SafeAreaView and cover the status bar.
function DrawerScrim() {
    const progress = useDrawerProgress();
    const insets = useSafeAreaInsets();

    const scrimStyle = useAnimatedStyle(() => {
        return {
            // Using interpolation for safety/robustness
            opacity: interpolate(progress.value, [0, 1], [0, 1]),
        };
    });

    return (
        <Animated.View
            pointerEvents="none"
            style={[
                {
                    position: 'absolute',
                    top: -insets.top,
                    bottom: -insets.bottom,
                    left: 0,
                    right: 0,
                    backgroundColor: 'rgba(0,0,0,0.48)',
                    zIndex: 999,
                },
                scrimStyle,
            ]}
        />
    );
}

export default function MainScreen() {
    const navigation = useNavigation();
    const params = useLocalSearchParams();
    const { topicId, newSession } = params;
    const { colors, resolved } = useTheme();
    const backgroundColor = colors.background;
    const textColor = colors.text;
    const colorScheme = resolved; // 'light' | 'dark'

    // --- STATE ---
    // Main navigation states
    const [step, setStep] = useState<'input' | 'result' | 'editor' | 'generating' | 'restoring' | 'hooks' | 'linkedin' | 'threads' | 'expert-reels'>('input');

    // Format & hooks state
    const [selectedFormat, setSelectedFormat] = useState<string>('carousel');
    const [selectedHookType, setSelectedHookType] = useState<HookType>(HOOK_TYPES[0]);
    const [hooks, setHooks] = useState<HookItem[]>([]);
    const [isRegeneratingHooks, setIsRegeneratingHooks] = useState(false);
    const [completedFormats, setCompletedFormats] = useState<string[]>([]);

    // LinkedIn state
    const [linkedInPost, setLinkedInPost] = useState('');
    const [linkedInTone, setLinkedInTone] = useState<LinkedInTone>(LINKEDIN_TONES[0]);
    const [isRegeneratingLinkedIn, setIsRegeneratingLinkedIn] = useState(false);

    // Thread state
    const [tweets, setTweets] = useState<ThreadTweet[]>([]);
    const [selectedThreadStyle, setSelectedThreadStyle] = useState<ThreadStyle>(THREAD_STYLES[0]);
    const [threadTweetCount, setThreadTweetCount] = useState(5);
    const [isRegeneratingThread, setIsRegeneratingThread] = useState(false);

    // Expert Reel state
    const [reelScenes, setReelScenes] = useState<ReelScene[]>([]);
    const [selectedReelStyle, setSelectedReelStyle] = useState<ReelStyle>(REEL_STYLES[0]);
    const [isRegeneratingReel, setIsRegeneratingReel] = useState(false);

    // Input State
    const [inputText, setInputText] = useState('');
    const [recording, setRecording] = useState<any | null>(null);
    const [audioUri, setAudioUri] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    // Data
    const [generatedTopic, setGeneratedTopic] = useState<{ title: string, description: string } | null>(null);
    const [slides, setSlides] = useState<any[]>([]);
    const [finalPrompt, setFinalPrompt] = useState('');
    const [currentTopicId, setCurrentTopicId] = useState<string | null>(null);

    // Audio Playback
    const isMountedRef = useRef(true);
    const [sound, setSound] = useState<any | null>(null);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);

    // Real-time audio metering (-160 dBFS to 0 dBFS)
    const [audioLevel, setAudioLevel] = useState<number>(-160);

    // Transcription state — true while auto-transcribing after recording stop
    const [isTranscribing, setIsTranscribing] = useState(false);

    // First-time onboarding
    const [showOnboarding, setShowOnboarding] = useState(false);

    // Ref for the idea text input — used to focus after onboarding dismissal
    const ideaInputRef = useRef<{ focus: () => void } | null>(null);


    // Generation Settings
    const [language, setLanguage] = useState('English');
    const [slideCount, setSlideCount] = useState(5);
    const [isFormatModalVisible, setIsFormatModalVisible] = useState(false);

    // Autosave Ref to avoid too frequent saves
    const timeoutRef = useRef<NodeJS.Timeout | number | null>(null);

    // Unload audio and mark unmounted on cleanup
    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            if (sound) sound.unloadAsync();
        };
    }, [sound]);

    // Show onboarding on first launch — dismiss keyboard so the overlay isn't obscured
    useEffect(() => {
        AsyncStorage.getItem('main_onboarding_shown').then((val: string | null) => {
            if (!val) {
                Keyboard.dismiss();
                setShowOnboarding(true);
            }
        });
    }, []);

    // Recording pulse animation
    const pulseAnim = useRef(new RNAnimated.Value(1)).current;
    useEffect(() => {
        if (recording) {
            const pulse = RNAnimated.loop(
                RNAnimated.sequence([
                    RNAnimated.timing(pulseAnim, { toValue: 1.4, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                    RNAnimated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        } else {
            pulseAnim.setValue(1);
        }
    }, [recording]);

    useEffect(() => {
        if (Platform.OS === 'android') {
            if (UIManager.setLayoutAnimationEnabledExperimental) {
                UIManager.setLayoutAnimationEnabledExperimental(true);
            }
        }
    }, []);

    // Generating animation
    const generatePulse = useRef(new RNAnimated.Value(0.8)).current;
    useEffect(() => {
        if (step === 'generating') {
            const pulse = RNAnimated.loop(
                RNAnimated.sequence([
                    RNAnimated.timing(generatePulse, { toValue: 1.2, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                    RNAnimated.timing(generatePulse, { toValue: 0.8, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        }
    }, [step]);

    // Editor entrance animation — plays each time step becomes 'editor'
    // Opacity stays at 1 so the editor is always visible even if animation skips
    const editorEntranceOpacity = useRef(new RNAnimated.Value(1)).current;
    const editorEntranceTranslate = useRef(new RNAnimated.Value(0)).current;
    useEffect(() => {
        if (step === 'editor') {
            editorEntranceTranslate.setValue(18);
            RNAnimated.spring(editorEntranceTranslate, { toValue: 0, damping: 22, stiffness: 180, useNativeDriver: true }).start();
        }
    }, [step]);

    // --- AUDIO LOGIC ---
    const [permissionResponse, requestPermission] = ExpoAudio.usePermissions();

    async function startRecording() {
        try {
            if (permissionResponse?.status !== 'granted') {
                const resp = await requestPermission();
                if (resp.status !== 'granted') return;
            }
            await ExpoAudio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
            const { recording: rec } = await ExpoAudio.Recording.createAsync({
                ...ExpoAudio.RecordingOptionsPresets.HIGH_QUALITY,
                isMeteringEnabled: true,
            });
            rec.setProgressUpdateInterval(80);
            rec.setOnRecordingStatusUpdate((status: { isRecording: boolean; metering?: number;[key: string]: unknown }) => {
                if (status.isRecording && status.metering !== undefined && isMountedRef.current) {
                    setAudioLevel(status.metering);
                }
            });
            setRecording(rec);
        } catch (err) {
            console.error('Failed to start recording', err);
        }
    }

    async function stopRecording() {
        if (!recording) return;
        const rec = recording;
        setRecording(null);
        setAudioLevel(-160);
        await rec.stopAndUnloadAsync();
        const uri = rec.getURI();
        setAudioUri(uri);

        // Immediately transcribe so the user sees what was captured
        if (uri && GOOGLE_API_KEY) {
            setIsTranscribing(true);
            try {
                const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
                const transcription = await transcribeAudio(base64, GOOGLE_API_KEY);
                if (transcription?.trim()) {
                    setInputText(transcription.trim());
                }
            } catch (e) {
                console.warn('Auto-transcription failed:', e);
                Alert.alert('Transcription failed', 'Could not transcribe audio. You can type your idea manually.', [{ text: 'OK' }]);
            } finally {
                setIsTranscribing(false);
            }
        }
    }

    async function playAudio() {
        if (!audioUri) return;
        try {
            if (sound) await sound.unloadAsync();
            const { sound: newSound } = await ExpoAudio.Sound.createAsync(
                { uri: audioUri }, { shouldPlay: true }
            );
            newSound.setOnPlaybackStatusUpdate((status: any) => {
                if (status.isLoaded && status.didJustFinish && isMountedRef.current) {
                    setIsPlayingAudio(false);
                }
            });
            setSound(newSound);
            setIsPlayingAudio(true);
        } catch (e) { console.error('Error playing audio:', e); }
    }

    async function stopAudio() {
        if (sound) { await sound.stopAsync(); setIsPlayingAudio(false); }
    }

    const handleMicPress = () => {
        if (inputText.length > 0 || isTranscribing) return;
        if (recording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    // --- ACTIONS ---
    // Opens the format modal — transcribes audio first if needed
    const handleSendPress = async () => {
        let prompt = inputText;

        if (!inputText && audioUri) {
            setIsGenerating(true);
            try {
                const base64 = await FileSystem.readAsStringAsync(audioUri, { encoding: 'base64' });
                const transcription = await transcribeAudio(base64, GOOGLE_API_KEY);

                if (!transcription || transcription.trim().length === 0) {
                    Alert.alert("Couldn't hear speech", "Please try again in a quiet place or type your idea.");
                    return;
                }

                prompt = transcription.trim();
                setInputText(prompt);
            } catch (error) {
                console.error("Transcription error:", error);
                Alert.alert("Error", "Failed to process voice input. Please try again.");
                return;
            } finally {
                setIsGenerating(false);
            }
        }

        if (!prompt.trim()) return;
        setIsFormatModalVisible(true);
    };

    const handleFormatConfirm = (formatId: string, hookTypeId?: string) => {
        setSelectedFormat(formatId);
        setIsFormatModalVisible(false);

        if (formatId === 'hooks') {
            const hookType = HOOK_TYPES.find(t => t.id === (hookTypeId ?? selectedHookType.id)) ?? HOOK_TYPES[0];
            setSelectedHookType(hookType);
            if (completedFormats.includes('hooks') && hooks.length > 0 && hookType.id === selectedHookType.id) {
                setStep('hooks');
            } else {
                generateAndProcessHooks(inputText.trim(), hookType);
            }
        } else if (formatId === 'linkedin') {
            if (completedFormats.includes('linkedin') && linkedInPost.length > 0) {
                setStep('linkedin');
            } else {
                generateAndProcessLinkedIn(inputText.trim(), LINKEDIN_TONES[0]);
            }
        } else if (formatId === 'threads') {
            if (completedFormats.includes('threads') && tweets.length > 0) {
                setStep('threads');
            } else {
                generateAndProcessThread(inputText.trim(), selectedThreadStyle, threadTweetCount);
            }
        } else if (formatId === 'expert-reels') {
            if (completedFormats.includes('expert-reels') && reelScenes.length > 0) {
                setStep('expert-reels');
            } else {
                generateAndProcessReel(inputText.trim(), selectedReelStyle);
            }
        } else {
            if (completedFormats.includes('carousel') && slides.length > 0) {
                setStep('editor');
            } else {
                handleGenerateTopic();
            }
        }
    };

    const handleGenerateTopic = async () => {
        let prompt = inputText;
        if (!prompt.trim()) return;

        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });

        setStep('generating');
        await generateAndProcessCarousel(prompt);
    };

    const generateAndProcessHooks = async (prompt: string, hookType: HookType) => {
        if (!prompt.trim()) return;
        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });
        setStep('generating');
        try {
            const generated = await generateHooks(prompt, hookType, GOOGLE_API_KEY, 6);
            setHooks(generated);
            setCompletedFormats(prev => prev.includes('hooks') ? prev : [...prev, 'hooks']);
            setStep('hooks');
        } catch (e) {
            console.error(e);
            Alert.alert('Generation Failed', 'Failed to generate hooks. Please try again.');
            setStep('input');
        }
    };

    const generateAndProcessLinkedIn = async (prompt: string, tone: LinkedInTone) => {
        if (!prompt.trim()) return;
        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });
        setStep('generating');
        try {
            const post = await generateLinkedInPost(prompt, tone, GOOGLE_API_KEY);
            setLinkedInPost(post);
            setLinkedInTone(tone);
            setCompletedFormats(prev => prev.includes('linkedin') ? prev : [...prev, 'linkedin']);
            const idToSave = currentTopicId ?? Date.now().toString();
            await saveTopic({
                id: idToSave,
                title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
                type: 'linkedin',
                postText: post,
                createdAt: Date.now(),
                previewText: post.substring(0, 100),
            });
            setCurrentTopicId(idToSave);
            setStep('linkedin');
        } catch (e) {
            console.error(e);
            Alert.alert('Generation Failed', 'Failed to generate LinkedIn post. Please try again.');
            setStep('input');
        }
    };

    const generateAndProcessThread = async (prompt: string, style: ThreadStyle, count: number) => {
        if (!prompt.trim()) return;
        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });
        setStep('generating');
        try {
            const generated = await generateThread(prompt, style, count, GOOGLE_API_KEY);
            setTweets(generated);
            setSelectedThreadStyle(style);
            setCompletedFormats(prev => prev.includes('threads') ? prev : [...prev, 'threads']);
            setStep('threads');
        } catch (e) {
            console.error(e);
            Alert.alert('Generation Failed', 'Failed to generate thread. Please try again.');
            setStep('input');
        }
    };

    const generateAndProcessReel = async (prompt: string, style: ReelStyle) => {
        if (!prompt.trim()) return;
        setFinalPrompt(prompt);
        setGeneratedTopic({
            title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
            description: prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt,
        });
        setStep('generating');
        try {
            const generated = await generateExpertReel(prompt, style, GOOGLE_API_KEY);
            setReelScenes(generated);
            setSelectedReelStyle(style);
            setCompletedFormats(prev => prev.includes('expert-reels') ? prev : [...prev, 'expert-reels']);
            const idToSave = currentTopicId ?? Date.now().toString();
            await saveTopic({
                id: idToSave,
                title: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
                type: 'expert-reel',
                previewText: generated[0]?.text ?? '',
                createdAt: Date.now(),
            });
            setCurrentTopicId(idToSave);
            setStep('expert-reels');
        } catch (e) {
            console.error(e);
            Alert.alert('Generation Failed', 'Failed to generate reel script. Please try again.');
            setStep('input');
        }
    };

    const handleRegenerateHooks = async () => {
        if (!finalPrompt.trim() || isRegeneratingHooks) return;
        setIsRegeneratingHooks(true);
        try {
            const generated = await generateHooks(finalPrompt, selectedHookType, GOOGLE_API_KEY, 6);
            setHooks(generated);
        } catch (e) {
            Alert.alert('Error', 'Failed to regenerate. Please try again.');
        } finally {
            setIsRegeneratingHooks(false);
        }
    };

    const handleChangeHookType = async (hookType: HookType) => {
        if (!finalPrompt.trim() || isRegeneratingHooks) return;
        setSelectedHookType(hookType);
        setIsRegeneratingHooks(true);
        try {
            const generated = await generateHooks(finalPrompt, hookType, GOOGLE_API_KEY, 6);
            setHooks(generated);
        } catch (e) {
            Alert.alert('Error', 'Failed to generate hooks. Please try again.');
        } finally {
            setIsRegeneratingHooks(false);
        }
    };

    const handleRegenerateLinkedIn = async (tone: LinkedInTone) => {
        if (!finalPrompt.trim() || isRegeneratingLinkedIn) return;
        setLinkedInTone(tone);
        setIsRegeneratingLinkedIn(true);
        try {
            const post = await generateLinkedInPost(finalPrompt, tone, GOOGLE_API_KEY);
            setLinkedInPost(post);
        } catch (e) {
            Alert.alert('Error', 'Failed to regenerate. Please try again.');
        } finally {
            setIsRegeneratingLinkedIn(false);
        }
    };

    const handleRegenerateThread = async (style: ThreadStyle) => {
        if (!finalPrompt.trim() || isRegeneratingThread) return;
        setSelectedThreadStyle(style);
        setIsRegeneratingThread(true);
        try {
            const generated = await generateThread(finalPrompt, style, threadTweetCount, GOOGLE_API_KEY);
            setTweets(generated);
        } catch (e) {
            Alert.alert('Error', 'Failed to regenerate. Please try again.');
        } finally {
            setIsRegeneratingThread(false);
        }
    };

    const handleRegenerateReel = async (style: ReelStyle) => {
        if (!finalPrompt.trim() || isRegeneratingReel) return;
        setSelectedReelStyle(style);
        setIsRegeneratingReel(true);
        try {
            const generated = await generateExpertReel(finalPrompt, style, GOOGLE_API_KEY);
            setReelScenes(generated);
        } catch (e) {
            Alert.alert('Error', 'Failed to regenerate. Please try again.');
        } finally {
            setIsRegeneratingReel(false);
        }
    };

    // Load topic if ID provided
    useEffect(() => {
        if (topicId) {
            loadTopic(topicId as string);
        }
    }, [topicId]);

    // New session: reset all state when + button is pressed in sidebar
    useEffect(() => {
        if (newSession && !topicId) {
            setStep('input');
            setInputText('');
            setAudioUri(null);
            setSlides([]);
            setGeneratedTopic(null);
            setSelectedFormat('carousel');
            setHooks([]);
            setCompletedFormats([]);
            setLinkedInPost('');
            setLinkedInTone(LINKEDIN_TONES[0]);
            setIsRegeneratingLinkedIn(false);
            setTweets([]);
            setSelectedThreadStyle(THREAD_STYLES[0]);
            setThreadTweetCount(5);
            setIsRegeneratingThread(false);
            setReelScenes([]);
            setSelectedReelStyle(REEL_STYLES[0]);
            setIsRegeneratingReel(false);
            setCurrentTopicId(null);
            setFinalPrompt('');
            setLanguage('English');
            setSlideCount(6);
            setIsGenerating(false);
            setIsPlayingAudio(false);
            if (sound) sound.unloadAsync();
            setSound(null);
        }
    }, [newSession]);

    // Autosave Effect
    useEffect(() => {
        if (currentTopicId && slides.length > 0) {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(() => {
                saveTopic({
                    id: currentTopicId,
                    title: generatedTopic?.title || 'Untitled',
                    type: 'carousel',
                    slides: slides,
                    createdAt: Date.now(),
                    previewText: generatedTopic?.description,
                    language: language
                }).catch(err => console.error("Autosave error:", err));
            }, 1000); // Debounce 1s
        }
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [slides, currentTopicId, language]);

    const loadTopic = async (id: string) => {
        setStep('restoring');
        try {
            const topic = await getTopicById(id);
            if (topic) {
                setCurrentTopicId(topic.id);
                setFinalPrompt(topic.title);
                setInputText(topic.title || topic.previewText || '');
                setLanguage(topic.language || 'English');
                setGeneratedTopic({
                    title: topic.title,
                    description: topic.previewText || topic.title,
                });

                if (topic.type === 'linkedin' && topic.postText) {
                    setLinkedInPost(topic.postText);
                    setLinkedInTone(LINKEDIN_TONES[0]);
                    setCompletedFormats(['linkedin']);
                    setStep('linkedin');
                } else if (topic.type === 'expert-reel') {
                    await generateAndProcessReel(topic.title || topic.previewText || '', REEL_STYLES[0]);
                } else if (topic.slides && topic.slides.length > 0) {
                    setSlides(topic.slides);
                    setStep('editor');
                } else {
                    // Topic exists but has no slides yet — generate them
                    setStep('generating');
                    await generateAndProcessCarousel(topic.title || topic.previewText || '');
                }
            } else {
                setStep('input');
            }
        } catch (e) {
            console.error(e);
            setStep('input');
        }
    };

    // Helper for generation
    const generateAndProcessCarousel = async (prompt: string) => {
        setIsGenerating(true);
        try {
            // Pass language for AI generation
            const rawResponse = await generateCarousel(prompt, GOOGLE_API_KEY, language, slideCount);

            // Helper to strip markdown
            const stripMd = (t: string) => t
                .replace(/```[\s\S]*?\n/g, '') // remove ```language
                .replace(/```/g, '')           // remove trailing ```
                .replace(/\*\*(.*?)\*\*/g, '$1')
                .replace(/\*(.*?)\*/g, '$1')
                .replace(/__(.*?)__/g, '$1')
                .replace(/_(.*?)_/g, '$1')
                .replace(/`(.*?)`/g, '$1')
                .replace(/^#+\s*/gm, '')
                .replace(/^\s*[-*+]\s+/gm, '') // Also remove bullets
                .trim();

            let cleanedResponse = rawResponse.replace(/```(text|markdown|)\n([\s\S]*?)```/gi, '$2');
            const rawSlidesArr = cleanedResponse.split('|||');

            const parsedSlides = rawSlidesArr.map((slideStr: string, index: number) => {
                const parts = slideStr.split('^^^');
                const rawTitle = parts[0] || '';
                const rawBody = parts[1] || parts[0] || ''; // Fallback if no separator

                const title = stripMd(rawTitle);
                const body = stripMd(rawBody);

                return {
                    id: Date.now().toString() + Math.random(), // Unique ID
                    title: title || `Slide ${index + 1}`,
                    body: body,
                    rawText: slideStr,
                    words: body.split(/\s+/).filter((w: string) => w.length > 0)
                        .map((w: string, i: number) => ({ id: i.toString(), text: w, isHighlighted: false }))
                };
            });

            if (parsedSlides.length === 0) {
                throw new Error('No slides were generated. Please try again.');
            }

            setSlides(parsedSlides);
            setCompletedFormats(prev => prev.includes('carousel') ? prev : [...prev, 'carousel']);
            setStep('editor');

            // Save to history with DYNAMIC title (from refined logic)
            const idToSave = currentTopicId || Date.now().toString();
            setCurrentTopicId(idToSave);

            const topicTitle = generatedTopic?.title || finalPrompt || (parsedSlides.length > 0 ? parsedSlides[0].title : 'New Topic');

            await saveTopic({
                id: idToSave,
                title: topicTitle,
                type: 'carousel',
                slides: parsedSlides,
                createdAt: Date.now(),
                previewText: generatedTopic?.description || finalPrompt,
                language: language
            });

        } catch (e) {
            console.error(e);
            Alert.alert("Generation Failed", "Failed to generate carousel. Please try again.");
            setStep('input');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleRegenerate = async () => {
        // Regenerate with variation
        const variationPrompt = `Create a DIFFERENT variation of this topic: ${finalPrompt}. Do not repeat the exact same content.`;
        setStep('generating'); // Show loading
        await generateAndProcessCarousel(variationPrompt);
    };

    const handleBack = () => {
        if (step === 'hooks') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'linkedin') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'threads') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'expert-reels') {
            setStep('input');
            setIsFormatModalVisible(true);
        } else if (step === 'editor') {
            setStep('input');
        }
    };

    const handleSelectHook = (text: string) => {
        setInputText(text);
        setStep('input');
    };

    // --- RENDER HELPERS ---

    const renderHeader = () => (
        <View style={styles.header}>
            {step !== 'input' ? (
                <TouchableOpacity onPress={handleBack} style={{ padding: 4 }}>
                    <Ionicons name="chevron-back" size={28} color={textColor} />
                </TouchableOpacity>
            ) : (
                <TouchableOpacity onPress={() => navigation.dispatch(DrawerActions.openDrawer())} style={{ padding: 4 }}>
                    <Ionicons name="menu-outline" size={28} color={textColor} />
                </TouchableOpacity>
            )}
        </View>
    );

    // --- VIEWS ---

    if (step === 'hooks') {
        return (
            <HooksView
                hooks={hooks}
                hookType={selectedHookType}
                topic={finalPrompt}
                isRegenerating={isRegeneratingHooks}
                onBack={handleBack}
                onRegenerate={handleRegenerateHooks}
                onChangeHookType={handleChangeHookType}
                onSelectHook={handleSelectHook}
            />
        );
    }

    if (step === 'linkedin') {
        return (
            <LinkedInPostView
                post={linkedInPost}
                tone={linkedInTone}
                topic={finalPrompt}
                isRegenerating={isRegeneratingLinkedIn}
                onBack={handleBack}
                onRegenerate={handleRegenerateLinkedIn}
            />
        );
    }

    if (step === 'threads') {
        return (
            <ThreadsView
                tweets={tweets}
                style={selectedThreadStyle}
                topic={finalPrompt}
                isRegenerating={isRegeneratingThread}
                onBack={handleBack}
                onRegenerate={handleRegenerateThread}
                onTweetsChange={setTweets}
            />
        );
    }

    if (step === 'expert-reels') {
        return (
            <ReelsView
                scenes={reelScenes}
                style={selectedReelStyle}
                isRegenerating={isRegeneratingReel}
                onBack={handleBack}
                onRegenerate={handleRegenerateReel}
                onScenesChange={setReelScenes}
            />
        );
    }

    if (step === 'editor') {
        return (
            <RNAnimated.View style={{
                flex: 1,
                opacity: editorEntranceOpacity,
                transform: [{ translateY: editorEntranceTranslate }],
            }}>
                <CarouselEditor
                    slides={slides}
                    onUpdateSlides={setSlides}
                    onBack={handleBack}
                    onExport={() => alert('Exporting...')}
                    onRegenerate={handleRegenerate}
                />
            </RNAnimated.View>
        );
    }

    if (step === 'generating') {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center', backgroundColor }]}>
                <DrawerScrim />
                <StatusBar barStyle={colorScheme === 'dark' ? "light-content" : "dark-content"} />
                <View style={styles.generatingContainer}>
                    <RNAnimated.View style={[styles.generatingRingOuter, {
                        backgroundColor: colors.action,
                        transform: [{ scale: generatePulse }],
                        opacity: generatePulse.interpolate({ inputRange: [0.8, 1.2], outputRange: [0.15, 0.05] })
                    }]} />
                    <RNAnimated.View style={[styles.generatingRingInner, {
                        backgroundColor: colors.action,
                        transform: [{ scale: generatePulse.interpolate({ inputRange: [0.8, 1.2], outputRange: [1.1, 0.85] }) }],
                        opacity: generatePulse.interpolate({ inputRange: [0.8, 1.2], outputRange: [0.1, 0.25] })
                    }]} />
                    <RNAnimated.View style={{ transform: [{ scale: generatePulse }] }}>
                        <Ionicons name="sparkles" size={40} color={colors.action} />
                    </RNAnimated.View>
                </View>
                <Text style={[styles.generatingTitle, { color: textColor }]}>
                    {selectedFormat === 'hooks'
                        ? `Writing ${selectedHookType.name} hooks...`
                        : selectedFormat === 'linkedin'
                        ? 'Drafting your LinkedIn post...'
                        : selectedFormat === 'threads'
                        ? 'Writing your thread...'
                        : selectedFormat === 'expert-reels'
                        ? 'Writing your reel script...'
                        : 'Crafting your carousel...'}
                </Text>
                {(finalPrompt || generatedTopic?.title) ? (
                    <Text style={[styles.generatingTopic, { color: colors.textSecondary }]} numberOfLines={2}>
                        "{(generatedTopic?.title || finalPrompt).trim()}"
                    </Text>
                ) : null}
                <LoadingText style={[styles.generatingSubtitle, { color: colors.textMuted }]} />
            </SafeAreaView>
        );
    }

    if (step === 'restoring') {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center', backgroundColor }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </SafeAreaView>
        );
    }

    // Default View (Input Step)
    return (
        <SafeAreaView style={[styles.container, { backgroundColor }]}>
            <DrawerScrim />
            <StatusBar barStyle={colorScheme === 'dark' ? "light-content" : "dark-content"} backgroundColor={backgroundColor} />

            {renderHeader()}
            {/* Main Content */}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardAvoidingView}
            >
                <Pressable style={styles.centerContent} onPress={Keyboard.dismiss}>
                    <View style={styles.illustrationContainer}>
                        {/* Back-left slide */}
                        <View style={[styles.miniCard, styles.miniCardLeft, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                            <View style={[styles.miniCardLine, { backgroundColor: colors.border, width: '65%' }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.border, width: '85%' }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.border, width: '55%' }]} />
                        </View>
                        {/* Back-right slide */}
                        <View style={[styles.miniCard, styles.miniCardRight, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                            <View style={[styles.miniCardLine, { backgroundColor: colors.border, width: '70%' }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.border, width: '80%' }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.border, width: '45%' }]} />
                        </View>
                        {/* Front center slide — uses action/gold */}
                        <View style={[styles.miniCard, styles.miniCardCenter, { backgroundColor: colors.action }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
                                <Ionicons name="sparkles" size={12} color={colors.background} style={{ opacity: 0.7 }} />
                                <View style={{ height: 3, borderRadius: 2, width: 28, backgroundColor: colors.background, opacity: 0.5 }} />
                            </View>
                            <View style={[styles.miniCardLine, { backgroundColor: colors.background, opacity: 0.7, width: '80%', height: 5 }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.background, opacity: 0.4, width: '95%' }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.background, opacity: 0.4, width: '75%' }]} />
                            <View style={[styles.miniCardLine, { backgroundColor: colors.background, opacity: 0.3, width: '85%' }]} />
                        </View>
                    </View>
                    <Text style={[styles.mainTitle, { color: textColor }]}>
                        {'Bring your\nideas to life.'}
                    </Text>
                    <Text style={[styles.description, { color: colors.textMuted }]}>
                        {'Carousels, scripts, threads & more —\ngenerated from your voice or text'}
                    </Text>
                </Pressable>

                {/* Input Area */}
                <View style={[styles.inputContainer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
                    <View style={[styles.inputInner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        {recording ? (
                            <View style={styles.listeningRow}>
                                <Text style={[styles.listeningText, { color: colors.textMuted }]}>Listening...</Text>
                                <WaveformBars level={audioLevel} errorColor={colors.error} />
                            </View>
                        ) : isTranscribing ? (
                            <View style={styles.listeningRow}>
                                <Text style={[styles.listeningText, { color: colors.textMuted }]}>Transcribing...</Text>
                            </View>
                        ) : (
                            <TextInput
                                ref={ideaInputRef as React.RefObject<never>}
                                style={[styles.input, isGenerating && { opacity: 0.5 }, { color: textColor }]}
                                placeholder="Type your ideas or use voice"
                                placeholderTextColor={colors.textMuted}
                                value={inputText}
                                onChangeText={setInputText}
                                editable={!isGenerating}
                                multiline
                                autoFocus={!showOnboarding}
                                spellCheck={true}
                                autoCorrect={true}
                            />
                        )}
                        <View style={styles.inputActions}>
                            {isTranscribing && (
                                <ActivityIndicator size="small" color={colors.textMuted} />
                            )}
                            <TouchableOpacity
                                onPress={handleMicPress}
                                disabled={inputText.length > 0 || isTranscribing}
                                style={[styles.micButton, (inputText.length > 0 || isTranscribing) && { opacity: 0.25 }]}
                                accessibilityRole="button"
                                accessibilityLabel={recording ? "Stop recording" : "Start voice recording"}
                                accessibilityState={{ disabled: inputText.length > 0 || isTranscribing }}
                            >
                                {recording ? (
                                    <RNAnimated.View style={[styles.micPulse, { backgroundColor: colors.error, transform: [{ scale: pulseAnim }], opacity: pulseAnim.interpolate({ inputRange: [1, 1.4], outputRange: [0.3, 0] }) }]} />
                                ) : null}
                                <Ionicons
                                    name={recording ? "stop-circle" : "mic-outline"}
                                    size={24}
                                    color={recording ? colors.error : colors.textMuted}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.sendButton, {
                                    backgroundColor: (inputText || audioUri) && !isGenerating
                                        ? colors.primary
                                        : colors.buttonDisabled,
                                }]}
                                onPress={handleSendPress}
                                disabled={(!inputText && !audioUri) || isGenerating}
                                accessibilityState={{ disabled: (!inputText && !audioUri) || isGenerating }}
                            >
                                {isGenerating ? (
                                    <ActivityIndicator color={colors.textMuted} size="small" />
                                ) : (
                                    <Ionicons
                                        name="arrow-up"
                                        size={20}
                                        color={(inputText || audioUri) ? colors.background : colors.textMuted}
                                    />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* Format selection modal */}
            <FormatSelectionModal
                visible={isFormatModalVisible}
                onClose={() => setIsFormatModalVisible(false)}
                onSelectFormat={handleFormatConfirm}
                currentFormatId={selectedFormat}
                completedFormatIds={completedFormats}
                slideCount={slideCount}
                onSlideCountChange={setSlideCount}
                hookTypeId={selectedHookType.id}
                onHookTypeChange={(id) => {
                    const t = HOOK_TYPES.find(h => h.id === id);
                    if (t) setSelectedHookType(t);
                }}
                threadTweetCount={threadTweetCount}
                onThreadTweetCountChange={setThreadTweetCount}
            />

            {/* First-time onboarding overlay */}
            {showOnboarding && (
                <View style={styles.onboardingOverlay}>
                    <View style={[styles.onboardingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <View style={styles.onboardingIconRow}>
                            <Ionicons name="sparkles" size={28} color={colors.primary} />
                        </View>
                        <Text style={[styles.onboardingTitle, { color: textColor }]}>Welcome to Draft</Text>
                        <Text style={[styles.onboardingSubtitle, { color: colors.textMuted }]}>
                            Here's how to get started:
                        </Text>
                        <View style={styles.onboardingTips}>
                            <View style={styles.onboardingTip}>
                                <Ionicons name="mic-outline" size={20} color={colors.primary} style={styles.onboardingTipIcon} />
                                <Text style={[styles.onboardingTipText, { color: textColor }]}>Speak or type your idea below</Text>
                            </View>
                            <View style={styles.onboardingTip}>
                                <Ionicons name="images-outline" size={20} color={colors.primary} style={styles.onboardingTipIcon} />
                                <Text style={[styles.onboardingTipText, { color: textColor }]}>Choose a format — carousel, LinkedIn &amp; more</Text>
                            </View>
                            <View style={styles.onboardingTip}>
                                <Ionicons name="color-palette-outline" size={20} color={colors.primary} style={styles.onboardingTipIcon} />
                                <Text style={[styles.onboardingTipText, { color: textColor }]}>Style and export with one tap</Text>
                            </View>
                        </View>
                        <TouchableOpacity
                            style={[styles.onboardingButton, { backgroundColor: colors.primary }]}
                            onPress={async () => {
                                setShowOnboarding(false);
                                await AsyncStorage.setItem('main_onboarding_shown', '1');
                                // Small delay so the overlay unmounts before the keyboard slides up
                                setTimeout(() => ideaInputRef.current?.focus(), 150);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel="Got it, dismiss tips"
                        >
                            <Text style={styles.onboardingButtonText}>Got it!</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
}

// ─── Waveform bars component ─────────────────────────────────────────────────

function WaveformBars({ level, errorColor }: { level: number; errorColor: string }) {
    const normalized = Math.max(0, Math.min(1, (level + 50) / 50));
    // Heights pattern: short, tall, medium, tall, short — gives a musical feel
    const baseHeights = [6, 14, 9, 14, 6];
    return (
        <View style={waveStyles.container} accessibilityElementsHidden>
            {baseHeights.map((base, i) => {
                const barHeight = Math.max(4, base * (0.35 + normalized * 0.65));
                return (
                    <View
                        key={i}
                        style={[
                            waveStyles.bar,
                            {
                                height: barHeight,
                                backgroundColor: normalized > i / baseHeights.length
                                    ? errorColor
                                    : `${errorColor}38`,
                            },
                        ]}
                    />
                );
            })}
        </View>
    );
}

const waveStyles = StyleSheet.create({
    container: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    bar: { width: 3, borderRadius: 2, minHeight: 4 },
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937'
    },
    banner: {
        marginHorizontal: 20,
        marginTop: 10,
        backgroundColor: '#EEF2FF',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    bannerContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    bannerTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1F2937',
    },
    bannerSubtitle: {
        fontSize: 12,
        color: '#6B7280',
    },
    upgradeButton: {
        backgroundColor: '#0F766E',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    upgradeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    keyboardAvoidingView: {
        flex: 1,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
        paddingBottom: 40,
    },
    illustrationContainer: {
        width: 180,
        height: 130,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 32,
        position: 'relative',
    },
    miniCard: {
        position: 'absolute',
        width: 76,
        height: 104,
        borderRadius: 12,
        borderWidth: 1,
        padding: 10,
    },
    miniCardLeft: {
        left: 0,
        top: 12,
        transform: [{ rotate: '-7deg' }],
        zIndex: 1,
    },
    miniCardRight: {
        right: 0,
        top: 12,
        transform: [{ rotate: '7deg' }],
        zIndex: 1,
    },
    miniCardCenter: {
        zIndex: 2,
        borderWidth: 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.22,
        shadowRadius: 10,
        elevation: 8,
    },
    miniCardLine: {
        height: 4,
        borderRadius: 2,
        marginBottom: 5,
    },
    mainTitle: {
        fontSize: 34,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 42,
        letterSpacing: -0.5,
    },
    description: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 0,
    },
    inputContainer: {
        paddingHorizontal: 16,
        paddingTop: 6,
        paddingBottom: 10,
        marginBottom: 10,
    },
    inputInner: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 24,
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    input: {
        flex: 1,
        fontSize: 16,
        maxHeight: 100,
        paddingTop: 0,
        paddingBottom: 0,
    },
    inputActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    sendButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Topic Styles
    topicContent: {
        paddingHorizontal: 20,
        marginTop: 20,
    },
    label: {
        fontSize: 14,
        color: '#9CA3AF',
        marginBottom: 8,
    },
    topicTitle: {
        fontSize: 32,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        color: '#1F2937',
        marginBottom: 12,
    },
    topicDescription: {
        fontSize: 16,
        color: '#6B7280',
        lineHeight: 24,
    },
    footerContainer: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: 40,
        paddingHorizontal: 20,
    },
    emptyState: {
        alignItems: 'center',
        marginBottom: 40,
    },
    emptyTitle: {
        fontSize: 24,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        color: '#E5E7EB',
        marginTop: 16,
        marginBottom: 8,
    },
    emptySubtitle: {
        textAlign: 'center',
        color: '#D1D5DB',
        fontSize: 14,
        maxWidth: 250,
    },
    generateButton: {
        backgroundColor: '#0F766E',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        gap: 10,
    },
    generateButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    // Result screen
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    resultHeaderBack: {
        width: 44,
        height: 36,
        justifyContent: 'center',
    },
    resultHeaderTitle: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: -0.2,
        textAlign: 'center',
    },
    regenBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    regenBtnText: {
        fontSize: 12,
        fontWeight: '500',
    },
    resultBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 8,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    resultBarIconBtn: {
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        height: 56,
        borderRadius: 14,
        borderWidth: 1,
    },
    resultBarIconText: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: -0.1,
    },
    resultBarSaveBtn: {
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        height: 56,
        borderRadius: 14,
    },
    resultBarSaveText: {
        color: '#161433',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: -0.1,
    },
    listeningRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 6,
    },
    listeningText: {
        fontSize: 16,
        fontWeight: '400',
    },
    micButton: {
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    micPulse: {
        position: 'absolute',
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F87171',
    },
    // Topic Card (inline format selection)
    topicCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        marginTop: 16,
        padding: 16,
        borderRadius: 16,
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
        gap: 12,
    },
    topicCardIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    topicCardTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 2,
    },
    topicCardDesc: {
        fontSize: 13,
        color: '#6B7280',
    },
    // Topic summary card (shown at top of format selection)
    topicSummaryCard: {
        marginHorizontal: 20,
        marginTop: 16,
        marginBottom: 8,
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
    },
    topicSummaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    topicSummaryIcon: {
        width: 28,
        height: 28,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    topicSummaryLabel: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    topicSummaryText: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '500',
    },
    formatSectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginHorizontal: 20,
        marginTop: 24,
        marginBottom: 4,
    },
    formatSectionSub: {
        fontSize: 14,
        marginHorizontal: 20,
        marginBottom: 12,
    },
    generatedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#ECFDF5',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
    },
    generatedBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#10B981',
    },
    featuredFormatTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 4,
    },
    featuredFormatDesc: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 16,
    },
    featuredFormatAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    featuredFormatActionText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#0F766E',
    },
    formatGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 20,
        gap: 12,
        marginBottom: 20,
    },
    formatGridItem: {
        width: Math.floor((width - 52) / 2),
        padding: 16,
        borderRadius: 14,
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
        overflow: 'hidden',
    },
    formatGridIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    formatGridTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 2,
    },
    formatGridDesc: {
        fontSize: 12,
        color: '#6B7280',
        lineHeight: 16,
    },
    // Generating Animation
    generatingContainer: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    generatingRingOuter: {
        position: 'absolute',
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#0F766E',
    },
    generatingRingInner: {
        position: 'absolute',
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#0F766E',
    },
    generatingTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1F2937',
    },
    generatingTopic: {
        marginTop: 10,
        fontSize: 15,
        fontWeight: '500',
        textAlign: 'center',
        fontStyle: 'italic',
        paddingHorizontal: 32,
        lineHeight: 22,
    },
    generatingSubtitle: {
        marginTop: 8,
        fontSize: 14,
        color: '#6B7280',
    },
    // Voice chip
    voiceChipRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 8,
        gap: 10,
    },
    voiceChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#D1FAE5',
        flex: 1,
    },
    voiceChipPlayBtn: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#10B981',
        justifyContent: 'center',
        alignItems: 'center',
    },
    voiceChipText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#065F46',
    },
    // Onboarding overlay
    onboardingOverlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        zIndex: 100,
    },
    onboardingCard: {
        borderRadius: 24,
        padding: 28,
        width: '100%',
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
    },
    onboardingIconRow: {
        alignItems: 'center',
        marginBottom: 12,
    },
    onboardingTitle: {
        fontSize: 22,
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: 6,
    },
    onboardingSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 20,
    },
    onboardingTips: {
        gap: 14,
        marginBottom: 24,
    },
    onboardingTip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    onboardingTipIcon: {
        width: 24,
    },
    onboardingTipText: {
        fontSize: 15,
        flex: 1,
        lineHeight: 20,
    },
    onboardingButton: {
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
    },
    onboardingButtonText: {
        color: '#161433',
        fontSize: 16,
        fontWeight: '700',
    },
    formatGridIconRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    comingSoonBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 20,
        borderWidth: 1,
    },
    comingSoonBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    draftStateContainer: {
        width: '100%',
        borderRadius: 20,
        borderWidth: 1,
        padding: 20,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 14,
        elevation: 6,
    },
    draftCardTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 14,
    },
    draftStateIcon: {
        width: 34,
        height: 34,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    draftStateBadge: {
        borderRadius: 8,
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderWidth: 1,
    },
    draftStateLabel: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    draftStateTitle: {
        fontSize: 17,
        fontWeight: '500',
        lineHeight: 25,
        letterSpacing: -0.2,
    },
    draftCardActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 18,
    },
    draftActionBtn: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 5,
    },
    draftActionBtnSecondary: {
        borderWidth: 1,
    },
    draftActionBtnPrimary: {},
    draftActionBtnText: {
        fontSize: 14,
        fontWeight: '600',
    },
});