import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Keyboard, Modal, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SHEET_BACKDROP_COLOR } from '../hooks/useSheetAnimation';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, Extrapolation, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { useTheme } from '../contexts/ThemeContext';
import { PatternType, SlideData } from '../src/types';
import CarouselCard from './CarouselCard';
import { TEMPLATE_DEFAULTS } from './CarouselTemplates';
import ExportSheet from './ExportSheet';
import LayoutSettingsModal from './LayoutSettingsModal';
import SizeSettingsModal from './SizeSettingsModal';
import StyleSettingsModal from './StyleSettingsModal';
import TemplateSelectionModal from './TemplateSelectionModal';
import { ReorderRow } from './ReorderRow';

const { width, height: SCREEN_HEIGHT } = Dimensions.get('window');

const NATURAL_CARD_W = width * 0.85;
const DEFAULT_TYPOGRAPHY = { fontSize: 24, lineHeight: 34, fontFamily: 'System', textAlign: 'left' as const, letterSpacing: -0.3 };
const MAX_HISTORY = 50;

interface CarouselEditorProps {
    slides: SlideData[];
    onUpdateSlides: (slides: SlideData[]) => void;
    onBack: () => void;
    onExport: () => void;
    onRegenerate?: () => void;
}

export default function CarouselEditor({ slides, onUpdateSlides, onBack, onExport, onRegenerate }: CarouselEditorProps) {
    const { colors, resolved } = useTheme();
    const isDark = resolved === 'dark';
    const insets = useSafeAreaInsets();

    // Theme colors — mapped to same names for minimal churn
    const theme = {
        bg: colors.background,
        surface: colors.surface,
        text: colors.text,
        textSecondary: colors.textSecondary,
        border: colors.border,
    };

    // Modal animation for editor area
    const editorScale = useSharedValue(1);
    const editorTranslateY = useSharedValue(0);
    const toolbarOpacity = useSharedValue(1);

    const [activeTool, setActiveTool] = useState<string | null>(null);
    const [showStyleModal, setShowStyleModal] = useState(false);
    const [styleMode, setStyleMode] = useState<'background' | 'text' | 'all'>('all');
    const [showExportSheet, setShowExportSheet] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const captureRefs = useRef<{ [id: string]: any }>({});
    const hiddenCaptureRefs = useRef<{ [id: string]: any }>({});

    // State for current slide index
    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

    // Template State
    const [showTemplateModal, setShowTemplateModal] = useState(false);

    // Layout & Size State
    const [aspectRatio, setAspectRatio] = useState(0.8); // Default 4:5

    const handleAspectRatioChange = (newRatio: number) => {
        if (newRatio === aspectRatio) return;
        const cardW = width * 0.85;
        const oldH = cardW / aspectRatio;
        const newH = cardW / newRatio;
        // Use square root for gentle proportional scaling
        const scaleF = Math.sqrt(newH / oldH);
        const newSlides = slides.map(slide => {
            const typo = slide.typography;
            const titleTypo = slide.titleTypography;
            return {
                ...slide,
                typography: typo ? {
                    ...typo,
                    fontSize: Math.max(10, Math.round(typo.fontSize * scaleF)),
                    lineHeight: Math.max(14, Math.round(typo.lineHeight * scaleF)),
                } : typo,
                titleTypography: titleTypo ? {
                    ...titleTypo,
                    fontSize: titleTypo.fontSize
                        ? Math.max(12, Math.round(titleTypo.fontSize * scaleF))
                        : titleTypo.fontSize,
                } : titleTypo,
            };
        });
        handleUpdateSlides(newSlides);
        setAspectRatio(newRatio);
    };

    const cardDimensions = React.useMemo(() => {
        const maxCardH = SCREEN_HEIGHT * 0.52;
        const naturalCardH = NATURAL_CARD_W / aspectRatio;
        const cardH = Math.min(naturalCardH, maxCardH);
        const cardW = cardH === maxCardH ? cardH * aspectRatio : NATURAL_CARD_W;
        return { cardW, cardH };
    }, [aspectRatio]);

    const [showLayoutModal, setShowLayoutModal] = useState(false);
    const [showSizeModal, setShowSizeModal] = useState(false);
    const [padding, setPadding] = useState(24);
    const [horizontalAlign, setHorizontalAlign] = useState<'left' | 'center' | 'right'>('left');
    const [verticalAlign, setVerticalAlign] = useState<'top' | 'center' | 'bottom'>('center');
    const [applyToAll, setApplyToAll] = useState(true);

    // History
    const [history, setHistory] = useState<SlideData[][]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);


    // Scroll ref for slide list
    const slidesScrollRef = useRef<any>(null);

    // Reorder state
    const [showReorderModal, setShowReorderModal] = useState(false);
    const [reorderRendered, setReorderRendered] = useState(false);
    const reorderSheetY = useSharedValue(700);
    const reorderBackdropO = useSharedValue(0);
    // Drag-and-drop shared values
    const reorderDraggingIdx = useSharedValue(-1);
    const reorderDragY = useSharedValue(0);
    const reorderHasBeenShown = useRef(false);

    // Effect 1 — gate mounting, reset values (no animation started here).
    // Resets reorderSheetY to off-screen BEFORE setReorderRendered so there
    // is no flash when the Modal first appears.
    useEffect(() => {
        if (showReorderModal) {
            reorderHasBeenShown.current = true;
            reorderSheetY.value = 700;
            reorderBackdropO.value = 0;
            setReorderRendered(true);
        } else if (reorderHasBeenShown.current) {
            reorderBackdropO.value = withTiming(0, { duration: 200 });
            reorderSheetY.value = withTiming(700, { duration: 220, easing: Easing.ease }, (finished?: boolean) => {
                if (finished) runOnJS(setReorderRendered)(false);
            });
        }
    }, [showReorderModal]);

    // Effect 2 — start the open animation AFTER reorderRendered=true has committed.
    // Guarantees the Modal is on screen before the spring begins — same two-effect
    // pattern as useSheetAnimation.
    useEffect(() => {
        if (reorderRendered && showReorderModal) {
            reorderBackdropO.value = withTiming(1, { duration: 260 });
            reorderSheetY.value = withSpring(0, { damping: 40, stiffness: 350, mass: 0.9 });
        }
    }, [reorderRendered, showReorderModal]);

    // Swipe-to-dismiss for reorder sheet handle
    const reorderDragGesture = Gesture.Pan()
        .activeOffsetY(8)
        .failOffsetY(-8)
        .onUpdate((e: any) => {
            'worklet';
            const drag = Math.max(0, e.translationY);
            reorderSheetY.value = drag;
            reorderBackdropO.value = interpolate(drag, [0, 300], [1, 0]);
        })
        .onEnd((e: any) => {
            'worklet';
            const drag = Math.max(0, e.translationY);
            const shouldDismiss = drag > 80 || e.velocityY > 500;
            if (shouldDismiss) {
                // Velocity-proportional exit — sheet continues at finger speed (80–300ms).
                const exitVelocity = Math.max(Math.abs(e.velocityY) / 1000, 0.5);
                const exitDuration = Math.max(80, Math.min(300, (700 - drag) / exitVelocity));
                reorderBackdropO.value = withTiming(0, { duration: exitDuration });
                reorderSheetY.value = withTiming(700, { duration: exitDuration, easing: Easing.ease }, (finished?: boolean) => {
                    if (finished) runOnJS(setReorderRendered)(false);
                });
                runOnJS(setShowReorderModal)(false);
            } else {
                reorderSheetY.value = withSpring(0, { damping: 40, stiffness: 350, mass: 0.9 });
                reorderBackdropO.value = withTiming(1, { duration: 180 });
            }
        });

    const reorderSheetAnimStyle = useAnimatedStyle(() => {
        'worklet';
        return { transform: [{ translateY: reorderSheetY.value }] };
    });

    const reorderBackdropAnimStyle = useAnimatedStyle(() => {
        'worklet';
        return { opacity: reorderBackdropO.value };
    });

    const moveSlide = (fromIndex: number, toIndex: number) => {
        if (toIndex < 0 || toIndex >= slides.length) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const updated = [...slides];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        handleUpdateSlides(updated);
    };

    // Text editing state
    const [showTextEditModal, setShowTextEditModal] = useState(false);
    const [editingTextIndex, setEditingTextIndex] = useState<number | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editBody, setEditBody] = useState('');
    const [originalTitle, setOriginalTitle] = useState('');
    const [originalBody, setOriginalBody] = useState('');

    const [titleFocused, setTitleFocused] = useState(false);
    const [bodyFocused, setBodyFocused] = useState(false);

    const textSheetY = useSharedValue(SCREEN_HEIGHT);
    const textBackdropO = useSharedValue(0);

    const textSheetAnimStyle = useAnimatedStyle(() => {
        'worklet';
        return { transform: [{ translateY: textSheetY.value }] };
    });
    const textBackdropAnimStyle = useAnimatedStyle(() => {
        'worklet';
        return { opacity: textBackdropO.value };
    });


    // Animate editor when any modal opens
    const anyModalOpen = showStyleModal || showTemplateModal || showLayoutModal || showSizeModal || showTextEditModal || showReorderModal || showExportSheet;
    useEffect(() => {
        // Same easing curve for both directions — removes the spring/timing mismatch jank
        const cfg = { duration: 380, easing: Easing.bezier(0.36, 0.66, 0.04, 1) };
        if (anyModalOpen) {
            editorScale.value = withTiming(0.78, cfg);
            editorTranslateY.value = withTiming(-88, cfg);
            toolbarOpacity.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) });
        } else {
            editorScale.value = withTiming(1, cfg);
            editorTranslateY.value = withTiming(0, cfg);
            toolbarOpacity.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.quad) });
        }
    }, [anyModalOpen]);

    const editorAnimatedStyle = useAnimatedStyle(() => {
        'worklet';
        return { transform: [{ scale: editorScale.value }, { translateY: editorTranslateY.value }] };
    });

    const toolbarAnimatedStyle = useAnimatedStyle(() => {
        'worklet';
        return {
            opacity: toolbarOpacity.value,
            transform: [{ translateY: (1 - toolbarOpacity.value) * -10 }],
        };
    });



    // Initial load history
    useEffect(() => {
        if (history.length === 0 && slides.length > 0) {
            setHistory([slides]);
            setHistoryIndex(0);
        }
    }, [slides]);

    const pushHistory = (newSlides: SlideData[]) => {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newSlides);
        // Cap history to prevent unbounded memory growth
        const capped = newHistory.length > MAX_HISTORY ? newHistory.slice(newHistory.length - MAX_HISTORY) : newHistory;
        setHistory(capped);
        setHistoryIndex(capped.length - 1);
    };

    const handleUpdateSlides = (newSlides: SlideData[]) => {
        pushHistory(newSlides);
        onUpdateSlides(newSlides);
    };

    const handleUndo = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            onUpdateSlides(history[newIndex]);
        }
    };

    const handleRedo = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            onUpdateSlides(history[newIndex]);
        }
    };

    // --- STYLE HELPERS ---
    // Helpers to get current style or default
    const getCurrentSlide = () => slides[currentSlideIndex] || slides[0];

    const getSlideStyle = (slide: SlideData | undefined) => ({
        bgColor: slide?.bgColor || '#FFFFFF',
        textColor: slide?.textColor || '#000000',
        highlightColor: slide?.highlightColor || '#0F766E',
        bgType: slide?.bgType || 'solid',
        bgImage: slide?.bgImage || null,
        typography: slide?.typography || DEFAULT_TYPOGRAPHY,
        titleTypography: slide?.titleTypography,
        template: slide?.template,
        bgPatternEnabled: slide?.bgPatternEnabled ?? false,
        bgPattern: (slide?.bgPattern ?? 'dots') as PatternType,
        bgPatternOpacity: slide?.bgPatternOpacity ?? 0.15,
        bgPatternScale: slide?.bgPatternScale ?? 1,
        bgPatternColor: slide?.bgPatternColor ?? null,
    });

    // Derived values for the Modal or Editor view to consume
    const currentStyle = getSlideStyle(getCurrentSlide());

    // Generic updater for styles
    const updateStyle = (key: keyof SlideData, value: any, applyToAll: boolean = false) => {
        const newSlides = slides.map((slide, index) => {
            if (applyToAll || index === currentSlideIndex) {
                return { ...slide, [key]: value };
            }
            return slide;
        });
        handleUpdateSlides(newSlides);
        Haptics.selectionAsync();
    };

    // Helper for Typography specific updates since it is nested
    const updateTypography = (newTypo: any, applyToAll: boolean = false) => {
        const newSlides = slides.map((slide, index) => {
            const currentTypo = slide.typography || DEFAULT_TYPOGRAPHY;
            if (applyToAll || index === currentSlideIndex) {
                return { ...slide, typography: { ...currentTypo, ...newTypo } };
            }
            return slide;
        });
        handleUpdateSlides(newSlides);
    };

    const updateTitleTypography = (newTypo: any, applyToAll: boolean = false) => {
        const newSlides = slides.map((slide, index) => {
            const currentTypo = slide.titleTypography || {};
            if (applyToAll || index === currentSlideIndex) {
                return { ...slide, titleTypography: { ...currentTypo, ...newTypo } };
            }
            return slide;
        });
        handleUpdateSlides(newSlides);
    };

    // Apply pattern opacity / scale / color changes from the template picker
    const applyPatternConfig = (
        config: { opacity?: number; scale?: number; color?: string | null },
        applyToAll: boolean,
    ) => {
        const newSlides = slides.map((slide, index) => {
            if (!applyToAll && index !== currentSlideIndex) return slide;
            return {
                ...slide,
                ...(config.opacity !== undefined ? { bgPatternOpacity: config.opacity } : {}),
                ...(config.scale !== undefined ? { bgPatternScale: config.scale } : {}),
                ...('color' in config ? { bgPatternColor: config.color } : {}),
            };
        });
        handleUpdateSlides(newSlides);
    };

    // Apply a pattern (or null to clear) chosen from the template picker
    const applyPatternFromTemplate = (pattern: PatternType | null, applyToAll: boolean) => {
        const newSlides = slides.map((slide, index) => {
            if (!applyToAll && index !== currentSlideIndex) return slide;
            return {
                ...slide,
                bgPatternEnabled: pattern !== null,
                ...(pattern !== null ? { bgPattern: pattern } : {}),
            };
        });
        handleUpdateSlides(newSlides);
        Haptics.selectionAsync();
    };

    // Helper for Template application — applies template ID + its default colors/typography
    const applyTemplateToSlides = (templateId: string | undefined, applyToAll: boolean = false) => {
        const defaults = templateId ? TEMPLATE_DEFAULTS[templateId] : undefined;
        const newSlides = slides.map((slide, index) => {
            if (!applyToAll && index !== currentSlideIndex) return slide;
            return {
                ...slide,
                template: templateId,
                ...(defaults ? {
                    bgColor: defaults.bgColor,
                    textColor: defaults.textColor,
                    highlightColor: defaults.highlightColor,
                    typography: {
                        ...(slide.typography || DEFAULT_TYPOGRAPHY),
                        ...defaults.typography,
                    },
                    titleTypography: {
                        ...(slide.titleTypography || {}),
                        ...defaults.titleTypography,
                    },
                    // Apply pattern overlay from template (only when template defines one)
                    ...(defaults.bgPatternEnabled !== undefined ? {
                        bgPatternEnabled: defaults.bgPatternEnabled,
                        bgPattern: defaults.bgPattern,
                        bgPatternOpacity: defaults.bgPatternOpacity ?? 0.1,
                        bgPatternScale: defaults.bgPatternScale ?? 1,
                        bgPatternColor: defaults.bgPatternColor,
                    } : {}),
                } : {}),
            };
        });
        handleUpdateSlides(newSlides);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    const handlePolaroidImagePick = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission required', 'Please allow access to your photo library in Settings.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.85,
        });
        if (result.canceled || !result.assets[0]) return;
        const uri = result.assets[0].uri;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const newSlides = slides.map((slide, i) =>
            i === currentSlideIndex ? { ...slide, polaroidImage: uri } : slide
        );
        handleUpdateSlides(newSlides);
    };

    const updateLayout = (key: 'padding' | 'horizontalAlign' | 'verticalAlign', value: any, applyAll: boolean) => {
        // Update local state for UI consistency
        if (key === 'padding') setPadding(value);
        if (key === 'horizontalAlign') setHorizontalAlign(value);
        if (key === 'verticalAlign') setVerticalAlign(value);

        const updatedSlides = slides.map((slide, index) => {
            if (applyAll || index === currentSlideIndex) {
                return { ...slide, [key]: value } as SlideData;
            }
            return slide;
        });
        handleUpdateSlides(updatedSlides);
    };

    const scrollToSlide = (index: number) => {
        slidesScrollRef.current?.scrollTo({ x: index * width, animated: true });
    };

    const startTextEdit = (index: number, title: string, body: string) => {
        setEditTitle(title);
        setEditBody(body);
        setOriginalTitle(title);
        setOriginalBody(body);
        setEditingTextIndex(index);
        setShowTextEditModal(true);
    };

    const navigateSlide = (dir: -1 | 1) => {
        if (editingTextIndex === null) return;
        // Commit current edits inline before navigating
        const newSlides = [...slides];
        newSlides[editingTextIndex] = {
            ...newSlides[editingTextIndex],
            title: editTitle,
            body: editBody,
            rawText: `${editTitle}^^^${editBody}`,
            words: editBody.split(/\s+/).filter((w: string) => w.length > 0).map((w: string, i: number) => ({ id: i.toString(), text: w, isHighlighted: false }))
        };
        handleUpdateSlides(newSlides);
        const nextIndex = editingTextIndex + dir;
        const next = newSlides[nextIndex];
        setEditTitle(next.title || '');
        setEditBody(next.body || '');
        setOriginalTitle(next.title || '');
        setOriginalBody(next.body || '');
        setEditingTextIndex(nextIndex);
        Haptics.selectionAsync();
    };

    const closeTextEditModal = () => {
        Keyboard.dismiss();
        textBackdropO.value = withTiming(0, { duration: 200 });
        textSheetY.value = withTiming(SCREEN_HEIGHT, { duration: 220, easing: Easing.in(Easing.quad) }, () => {
            'worklet';
            runOnJS(setShowTextEditModal)(false);
            runOnJS(setEditingTextIndex)(null);
        });
    };

    const saveTextEdit = () => {
        if (editingTextIndex === null) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const newSlides = [...slides];
        newSlides[editingTextIndex] = {
            ...newSlides[editingTextIndex],
            title: editTitle,
            body: editBody,
            rawText: `${editTitle}^^^${editBody}`,
            words: editBody.split(/\s+/).filter((w: string) => w.length > 0).map((w: string, i: number) => ({ id: i.toString(), text: w, isHighlighted: false }))
        };
        handleUpdateSlides(newSlides);
        closeTextEditModal();
    };

    const cancelTextEdit = () => {
        Haptics.selectionAsync();
        closeTextEditModal();
    };

    // Swipe-to-dismiss for the text edit sheet (handle pill + header zone).
    const textDismissGesture = Gesture.Pan()
        .activeOffsetY(8)
        .failOffsetY(-8)
        .onUpdate((e: any) => {
            'worklet';
            textSheetY.value = Math.max(0, e.translationY);
            textBackdropO.value = interpolate(e.translationY, [0, 300], [1, 0], Extrapolation.CLAMP);
        })
        .onEnd((e: any) => {
            'worklet';
            const drag = Math.max(0, e.translationY);
            const shouldDismiss = drag > 80 || e.velocityY > 500;
            if (shouldDismiss) {
                const exitVelocity = Math.max(Math.abs(e.velocityY) / 1000, 0.5);
                const exitDuration = Math.max(80, Math.min(300, (SCREEN_HEIGHT - drag) / exitVelocity));
                textBackdropO.value = withTiming(0, { duration: exitDuration });
                textSheetY.value = withTiming(SCREEN_HEIGHT, { duration: exitDuration, easing: Easing.ease }, () => {
                    'worklet';
                    runOnJS(setShowTextEditModal)(false);
                    runOnJS(setEditingTextIndex)(null);
                });
            } else {
                textSheetY.value = withSpring(0, { damping: 40, stiffness: 400 });
                textBackdropO.value = withTiming(1, { duration: 180 });
            }
        });

    const handleAddSlide = (index: number) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const newSlide: SlideData = {
            id: Date.now().toString(),
            title: '',
            body: '',
            rawText: '',
            words: []
        };
        const newSlides = [...slides];
        newSlides.splice(index, 0, newSlide);
        handleUpdateSlides(newSlides);
        setCurrentSlideIndex(index);
        setTimeout(() => {
            scrollToSlide(index);
            startTextEdit(index, '', '');
        }, 150);
    };

    const handleDeleteSlide = (index: number) => {
        if (slides.length <= 1) {
            Alert.alert("Cannot delete", "You must have at least one slide.");
            return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert(
            "Delete slide?",
            `Slide ${index + 1} of ${slides.length} will be permanently removed.`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                        const newSlides = [...slides];
                        newSlides.splice(index, 1);
                        handleUpdateSlides(newSlides);
                    },
                },
            ],
        );
    };

    const handleCopySlide = (index: number) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const slideToCopy = slides[index];
        const newSlide = {
            ...slideToCopy,
            id: Date.now().toString(),
            words: slideToCopy.words.map(w => ({ ...w })),
        };
        const newSlides = [...slides];
        newSlides.splice(index + 1, 0, newSlide);
        handleUpdateSlides(newSlides);
        setCurrentSlideIndex(index + 1);
        setTimeout(() => scrollToSlide(index + 1), 150);
    };

    const handleToolPress = (tool: string) => {
        setActiveTool(tool);
        Haptics.selectionAsync();

        if (tool === 'Background') {
            setStyleMode('background');
            setShowStyleModal(true);
        } else if (tool === 'Text') {
            setStyleMode('text');
            setShowStyleModal(true);
        } else if (tool === 'Template') {
            setShowTemplateModal(true);
        } else if (tool === 'Layout') {
            setShowLayoutModal(true);
        } else if (tool === 'Size') {
            setShowSizeModal(true);
        }
    };

    const captureSlides = async (): Promise<string[]> => {
        const results = await Promise.all(
            slides.map(async (slide) => {
                const ref = hiddenCaptureRefs.current[slide.id];
                if (!ref) return null;
                try {
                    return await captureRef(ref, { format: 'png', quality: 1 });
                } catch (e) {
                    console.warn(`Failed to capture slide ${slide.id}:`, e);
                    return null;
                }
            })
        );
        return results.filter((uri): uri is string => uri !== null);
    };


    const handleExport = () => {
        setShowExportSheet(true);
    };

    const saveToPhotos = async () => {
        setIsExporting(true);
        try {
            const { status } = await MediaLibrary.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please allow photo library access in Settings to save slides.');
                return;
            }
            const uris = await captureSlides();
            if (uris.length === 0) {
                Alert.alert('Error', 'No slides to export.');
                return;
            }
            for (const uri of uris) {
                await MediaLibrary.saveToLibraryAsync(uri);
            }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Saved!', `${uris.length} slide${uris.length !== 1 ? 's' : ''} saved to your Photos.`);
        } catch (err: unknown) {
            console.error('Save error:', err);
            Alert.alert('Export Failed', 'Something went wrong while saving. Please try again.');
        } finally {
            setIsExporting(false);
        }
    };


    const handleSlideAction = (action: 'Text' | 'Copy' | 'Delete', index: number) => {
        if (action === 'Text') {
            startTextEdit(index, slides[index].title, slides[index].body);
        } else if (action === 'Copy') {
            handleCopySlide(index);
        } else if (action === 'Delete') {
            handleDeleteSlide(index);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={theme.bg} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 4 }}>
                    <Ionicons name="chevron-back" size={28} color={theme.text} />
                    <Text style={[styles.headerTitle, { color: theme.text }]}>Editor</Text>
                </TouchableOpacity>
                {onRegenerate && (
                    <TouchableOpacity
                        onPress={() => {
                            Alert.alert(
                                'Regenerate?',
                                `Replace ${slides.length} slide${slides.length !== 1 ? 's' : ''} with a new variation? This cannot be undone.`,
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    { text: 'Regenerate', style: 'destructive', onPress: onRegenerate },
                                ],
                            );
                        }}
                        style={[styles.regenBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
                        accessibilityRole="button"
                        accessibilityLabel="Regenerate carousel"
                        accessibilityHint="Discard current slides and generate new ones"
                    >
                        <Ionicons name="refresh-outline" size={16} color={theme.textSecondary} />
                        <Text style={[styles.regenBtnText, { color: theme.textSecondary }]}>Regenerate</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Editor Area */}
            <Animated.View style={[styles.editorArea, editorAnimatedStyle]}>
                <View style={{ flex: 1 }}>
                    <ScrollView
                        ref={slidesScrollRef}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        style={{ flex: 1 }}
                        contentContainerStyle={{
                            alignItems: 'center',
                            paddingBottom: 76,
                        }}
                        pagingEnabled={true}
                        decelerationRate="fast"
                        onMomentumScrollEnd={(e: any) => {
                            const index = Math.round(e.nativeEvent.contentOffset.x / width);
                            if (index >= 0 && index < slides.length) setCurrentSlideIndex(index);
                        }}
                    >
                        {(() => {
                            // Cap card height so it fits on screen. Shrink width too
                            // if capped so the aspect ratio is always preserved.
                            const maxCardH = SCREEN_HEIGHT * 0.52;
                            const naturalCardH = NATURAL_CARD_W / aspectRatio;
                            const cardH = Math.min(naturalCardH, maxCardH);
                            const cardW = cardH === maxCardH ? cardH * aspectRatio : NATURAL_CARD_W;
                            return slides.map((slide, index) => (
                                <View key={slide.id} style={styles.slideWrapper}>
                                    <View style={styles.cardContainer}>
                                        {/* Plus Left */}
                                        <TouchableOpacity
                                            style={[styles.addSlideBtn, styles.addSlideBtnLeft, { top: cardH / 2 - 16, backgroundColor: theme.surface, borderColor: theme.border }]}
                                            onPress={() => handleAddSlide(index)}
                                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                                        >
                                            <Ionicons name="add" size={18} color="#9CA3AF" />
                                        </TouchableOpacity>

                                        <View
                                            ref={(ref: any) => { captureRefs.current[slide.id] = ref; }}
                                            collapsable={false}
                                        >
                                            <CarouselCard
                                                slideIndex={index}
                                                totalSlides={slides.length}
                                                words={slide.words}
                                                title={slide.title}
                                                body={slide.body}
                                                template={slide.template}
                                                bgColor={slide.bgColor || '#FFFFFF'}
                                                highlightColor={slide.highlightColor || '#0F766E'}
                                                textColor={slide.textColor || '#000000'}
                                                typography={slide.typography || DEFAULT_TYPOGRAPHY}
                                                bgType={slide.bgType || 'solid'}
                                                bgImage={slide.bgImage || undefined}
                                                bgPatternEnabled={slide.bgPatternEnabled}
                                                bgPattern={slide.bgPattern}
                                                bgPatternOpacity={slide.bgPatternOpacity}
                                                bgPatternScale={slide.bgPatternScale}
                                                bgPatternColor={slide.bgPatternColor}
                                                polaroidImage={slide.polaroidImage}
                                                onPolaroidImageTap={slide.template === 'polaroid' ? handlePolaroidImagePick : undefined}
                                                titleTypography={slide.titleTypography}
                                                onWordPress={() => { }}
                                                padding={slide.padding ?? padding}
                                                horizontalAlign={slide.horizontalAlign ?? horizontalAlign}
                                                verticalAlign={slide.verticalAlign ?? verticalAlign}
                                                width={cardW}
                                                height={cardH}
                                            />
                                        </View>
                                        <Text style={styles.slideNumber}>{index + 1}/{slides.length}</Text>

                                        {/* Slide Actions — only visible on the active slide */}
                                        {index === currentSlideIndex && (
                                            <View style={styles.slideActions}>
                                                <TouchableOpacity style={[styles.slideActionBtn, { backgroundColor: colors.surfaceElevated }]} onPress={() => handleSlideAction('Text', index)}>
                                                    <Ionicons name="pencil-outline" size={20} color={theme.text} />
                                                </TouchableOpacity>
                                                <TouchableOpacity style={[styles.slideActionBtn, { backgroundColor: colors.surfaceElevated }]} onPress={() => handleSlideAction('Copy', index)}>
                                                    <Ionicons name="copy-outline" size={20} color={theme.text} />
                                                </TouchableOpacity>
                                                <TouchableOpacity style={[styles.slideActionBtn, { backgroundColor: colors.surfaceElevated }]} onPress={() => handleSlideAction('Delete', index)}>
                                                    <Ionicons name="trash-outline" size={20} color={theme.text} />
                                                </TouchableOpacity>
                                            </View>
                                        )}

                                        {/* Plus Right (every slide) */}
                                        <TouchableOpacity
                                            style={[styles.addSlideBtn, styles.addSlideBtnRight, { top: cardH / 2 - 16, backgroundColor: theme.surface, borderColor: theme.border }]}
                                            onPress={() => handleAddSlide(index + 1)}
                                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                                        >
                                            <Ionicons name="add" size={18} color="#9CA3AF" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ));
                        })()}
                    </ScrollView>

                    {/* Undo / Redo pill — absolute overlay, top-right of slide area */}
                    <Animated.View style={[styles.toolbarTop, toolbarAnimatedStyle]} pointerEvents="box-none">
                        <View style={[styles.toolbarGroup, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            <TouchableOpacity style={styles.toolbarIcon} onPress={handleUndo} disabled={historyIndex <= 0}>
                                <Ionicons name="arrow-undo-outline" size={18} color={historyIndex > 0 ? theme.text : (isDark ? '#4B5563' : '#CCC')} />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.toolbarIcon} onPress={handleRedo} disabled={historyIndex >= history.length - 1}>
                                <Ionicons name="arrow-redo-outline" size={18} color={historyIndex < history.length - 1 ? theme.text : (isDark ? '#4B5563' : '#CCC')} />
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </View>
            </Animated.View>

            {/* Bottom Toolkit */}
            <View style={[styles.bottomToolbar, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
                <View style={styles.toolbarRow}>
                    <ToolItem icon="share-outline" label="Export" onPress={() => { setActiveTool('Export'); handleExport(); }} color={activeTool === 'Export' ? colors.primary : theme.textSecondary} active={activeTool === 'Export'} />
                    <ToolItem icon="grid-outline" label="Template" onPress={() => handleToolPress('Template')} color={activeTool === 'Template' ? colors.primary : theme.textSecondary} active={activeTool === 'Template'} />
                    <ToolItem icon="color-fill-outline" label="Fill" onPress={() => handleToolPress('Background')} color={activeTool === 'Background' ? colors.primary : theme.textSecondary} active={activeTool === 'Background'} />
                    <ToolItem icon="text-outline" label="Text" onPress={() => handleToolPress('Text')} color={activeTool === 'Text' ? colors.primary : theme.textSecondary} active={activeTool === 'Text'} />
                    <ToolItem icon="layers-outline" label="Layout" onPress={() => handleToolPress('Layout')} color={activeTool === 'Layout' ? colors.primary : theme.textSecondary} active={activeTool === 'Layout'} />
                    <ToolItem icon="resize-outline" label="Size" onPress={() => handleToolPress('Size')} color={activeTool === 'Size' ? colors.primary : theme.textSecondary} active={activeTool === 'Size'} />
                    <ToolItem icon="swap-vertical-outline" label="Reorder" onPress={() => { setActiveTool('Reorder'); setShowReorderModal(true); }} color={activeTool === 'Reorder' ? colors.primary : theme.textSecondary} active={activeTool === 'Reorder'} />
                </View>
            </View>

            <TemplateSelectionModal
                visible={showTemplateModal}
                onClose={() => setShowTemplateModal(false)}
                currentTemplate={currentStyle.template}
                onSelectTemplate={(newTemplate, applyToAll) => applyTemplateToSlides(newTemplate, applyToAll)}
                currentPattern={currentStyle.bgPatternEnabled ? currentStyle.bgPattern : null}
                onSelectPattern={(pattern, applyToAll) => applyPatternFromTemplate(pattern, applyToAll)}
                patternOpacity={currentStyle.bgPatternOpacity}
                patternScale={currentStyle.bgPatternScale}
                patternColor={currentStyle.bgPatternColor}
                onPatternConfigChange={(config, applyToAll) => applyPatternConfig(config, applyToAll)}
            />

            <StyleSettingsModal
                visible={showStyleModal}
                onClose={() => setShowStyleModal(false)}
                // Pass Current Style Values
                bgColor={currentStyle.bgColor}
                setBgColor={(Val, all) => updateStyle('bgColor', Val, all)}

                highlightColor={currentStyle.highlightColor}
                setHighlightColor={(Val, all) => updateStyle('highlightColor', Val, all)}

                textColor={currentStyle.textColor}
                setTextColor={(Val, all) => updateStyle('textColor', Val, all)}

                typography={currentStyle.typography}
                setTypography={(Val, all) => updateTypography(Val, all)}

                bgType={currentStyle.bgType}
                setBgType={(Val, all) => updateStyle('bgType', Val, all)}

                bgImage={currentStyle.bgImage}
                setBgImage={(Val, all) => updateStyle('bgImage', Val, all)}

                titleTypography={currentStyle.titleTypography}
                setTitleTypography={(Val, all) => updateTitleTypography(Val, all)}

                mode={styleMode}
            />

            <LayoutSettingsModal
                visible={showLayoutModal}
                onClose={() => setShowLayoutModal(false)}
                padding={padding}
                setPadding={(val, applyAll) => updateLayout('padding', val, applyAll)}
                horizontalAlign={horizontalAlign}
                setHorizontalAlign={(val, applyAll) => updateLayout('horizontalAlign', val, applyAll)}
                verticalAlign={verticalAlign}
                setVerticalAlign={(val, applyAll) => updateLayout('verticalAlign', val, applyAll)}
                applyToAll={applyToAll}
                setApplyToAll={(val) => {
                    setApplyToAll(val);
                    if (val) {
                        const newSlides = slides.map((s, index) => {
                            if (index === currentSlideIndex) return s;
                            return { ...s, padding: s.padding ?? padding, horizontalAlign: s.horizontalAlign ?? horizontalAlign, verticalAlign: s.verticalAlign ?? verticalAlign };
                        });
                        handleUpdateSlides(newSlides);
                    }
                }}
            />

            <SizeSettingsModal
                visible={showSizeModal}
                onClose={() => setShowSizeModal(false)}
                aspectRatio={aspectRatio}
                setAspectRatio={handleAspectRatioChange}
            />

            {/* Hidden off-screen slides for export capture */}
            <View style={{ position: 'absolute', left: -9999, top: 0 }} pointerEvents="none" accessibilityElementsHidden>
                {slides.map((slide, index) => (
                    <View
                        key={`capture-${slide.id}`}
                        ref={(ref: any) => { hiddenCaptureRefs.current[slide.id] = ref; }}
                        collapsable={false}
                        style={{ width: cardDimensions.cardW, height: cardDimensions.cardH }}
                    >
                        <CarouselCard
                            slideIndex={index}
                            totalSlides={slides.length}
                            words={slide.words}
                            title={slide.title}
                            body={slide.body}
                            template={slide.template}
                            bgColor={slide.bgColor || '#FFFFFF'}
                            highlightColor={slide.highlightColor || '#0F766E'}
                            textColor={slide.textColor || '#000000'}
                            typography={slide.typography || DEFAULT_TYPOGRAPHY}
                            bgType={slide.bgType || 'solid'}
                            bgImage={slide.bgImage || undefined}
                            bgPatternEnabled={slide.bgPatternEnabled}
                            bgPattern={slide.bgPattern}
                            bgPatternOpacity={slide.bgPatternOpacity}
                            bgPatternScale={slide.bgPatternScale}
                            bgPatternColor={slide.bgPatternColor}
                            polaroidImage={slide.polaroidImage}
                            titleTypography={slide.titleTypography}
                            onWordPress={() => { }}
                            padding={slide.padding ?? padding}
                            horizontalAlign={slide.horizontalAlign ?? horizontalAlign}
                            verticalAlign={slide.verticalAlign ?? verticalAlign}
                            width={cardDimensions.cardW}
                            height={cardDimensions.cardH}
                        />
                    </View>
                ))}
            </View>

            <ExportSheet
                visible={showExportSheet}
                onClose={() => setShowExportSheet(false)}
                onSaveToPhotos={saveToPhotos}
                slideCount={slides.length}
            />

            {/* Export Loading Overlay */}
            {isExporting && (
                <View style={styles.exportOverlay}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.exportOverlayText}>Saving slides…</Text>
                </View>
            )}

            {/* Reorder Modal */}
            <Modal
                visible={reorderRendered}
                transparent
                animationType="none"
                onRequestClose={() => setShowReorderModal(false)}
            >
                <Animated.View
                    style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.50)' }, reorderBackdropAnimStyle]}
                    pointerEvents="none"
                />
                <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={() => setShowReorderModal(false)} />
                <Animated.View style={[reorderStyles.sheet, { backgroundColor: theme.surface }, reorderSheetAnimStyle]}>
                    <GestureDetector gesture={reorderDragGesture}>
                        <View>
                            <View style={reorderStyles.handleArea}>
                                <View style={[reorderStyles.handle, { backgroundColor: theme.border }]} />
                            </View>
                            <View style={[reorderStyles.header, { borderBottomColor: theme.border }]}>
                                <Text style={[reorderStyles.title, { color: theme.text }]}>Reorder Slides</Text>
                                <TouchableOpacity
                                    onPress={() => setShowReorderModal(false)}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Done reordering"
                                >
                                    <Text style={[reorderStyles.done, { color: colors.primary }]}>Done</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </GestureDetector>
                    <ScrollView style={reorderStyles.list} showsVerticalScrollIndicator={false}>
                        {slides.map((slide, index) => (
                            <ReorderRow
                                key={slide.id}
                                slide={slide}
                                index={index}
                                totalSlides={slides.length}
                                draggingIndex={reorderDraggingIdx}
                                dragY={reorderDragY}
                                onMoveSlide={moveSlide}
                                borderColor={theme.border}
                                textColor={theme.text}
                                textSecondary={theme.textSecondary}
                            />
                        ))}
                    </ScrollView>
                </Animated.View>
            </Modal>

            {/* Text Content Edit — bottom sheet */}
            <Modal
                visible={showTextEditModal}
                transparent
                animationType="none"
                statusBarTranslucent
                onRequestClose={cancelTextEdit}
                onShow={() => {
                    textSheetY.value = SCREEN_HEIGHT;
                    textBackdropO.value = 0;
                    textBackdropO.value = withTiming(1, { duration: 260 });
                    textSheetY.value = withSpring(0, { damping: 40, stiffness: 350, mass: 0.9 });
                }}
            >
                <View style={editorTextStyles.fullscreen}>
                    {/* Backdrop */}
                    <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: SHEET_BACKDROP_COLOR }, textBackdropAnimStyle]}>
                        <Pressable style={StyleSheet.absoluteFill} onPress={cancelTextEdit} />
                    </Animated.View>

                    {/* Sheet */}
                    <Animated.View style={[editorTextStyles.sheetOuter, textSheetAnimStyle]}>
                    <View style={[editorTextStyles.sheet, { backgroundColor: colors.surfaceElevated, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 20) }]}>

                        {/* Drag zone: handle pill + header — swipe down to dismiss */}
                        <GestureDetector gesture={textDismissGesture}>
                        <View>
                            <View style={[editorTextStyles.handle, { backgroundColor: colors.handle }]} />
                        {/* Header — title | ← counter → */}
                        <View style={editorTextStyles.header}>
                            <Text style={[editorTextStyles.title, { color: theme.text }]}>Edit slide</Text>
                            {editingTextIndex !== null && (
                                <View style={editorTextStyles.navRow}>
                                    <TouchableOpacity
                                        onPress={() => navigateSlide(-1)}
                                        disabled={editingTextIndex === 0}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
                                        accessibilityRole="button"
                                        accessibilityLabel="Previous slide"
                                    >
                                        <Ionicons name="chevron-back" size={18} color={editingTextIndex === 0 ? colors.textMuted : colors.textSecondary} />
                                    </TouchableOpacity>
                                    <Text style={[editorTextStyles.slidePillText, { color: colors.textSecondary }]}>
                                        {editingTextIndex + 1} / {slides.length}
                                    </Text>
                                    <TouchableOpacity
                                        onPress={() => navigateSlide(1)}
                                        disabled={editingTextIndex === slides.length - 1}
                                        hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}
                                        accessibilityRole="button"
                                        accessibilityLabel="Next slide"
                                    >
                                        <Ionicons name="chevron-forward" size={18} color={editingTextIndex === slides.length - 1 ? colors.textMuted : colors.textSecondary} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                        </View>
                        </GestureDetector>

                        {/* Hairline divider */}
                        <View style={[editorTextStyles.divider, { backgroundColor: colors.border }]} />

                        {/* Fields */}
                        <View style={editorTextStyles.body}>
                            <Text style={[editorTextStyles.label, { color: colors.textSecondary }]}>Headline</Text>
                            <View style={[editorTextStyles.inputWrap, { borderColor: titleFocused ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
                                <TextInput
                                    style={[editorTextStyles.input, { color: theme.text }]}
                                    value={editTitle}
                                    onChangeText={setEditTitle}
                                    placeholder="Slide headline"
                                    placeholderTextColor={colors.textMuted}
                                    returnKeyType="next"
                                    onFocus={() => setTitleFocused(true)}
                                    onBlur={() => setTitleFocused(false)}
                                />
                            </View>

                            <View style={editorTextStyles.bodyLabelRow}>
                                <Text style={[editorTextStyles.label, { color: colors.textSecondary }]}>Body</Text>
                                {(editTitle !== originalTitle || editBody !== originalBody) && (
                                    <TouchableOpacity
                                        onPress={() => { setEditTitle(originalTitle); setEditBody(originalBody); }}
                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                        accessibilityRole="button"
                                        accessibilityLabel="Restore original AI text"
                                    >
                                        <Text style={[editorTextStyles.restoreLink, { color: colors.textMuted }]}>↩ Restore original</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                            <View style={[editorTextStyles.inputWrap, { borderColor: bodyFocused ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
                                <TextInput
                                    style={[editorTextStyles.input, editorTextStyles.bodyInput, { color: theme.text }]}
                                    value={editBody}
                                    onChangeText={setEditBody}
                                    placeholder="Slide content"
                                    placeholderTextColor={colors.textMuted}
                                    multiline
                                    textAlignVertical="top"
                                    onFocus={() => setBodyFocused(true)}
                                    onBlur={() => setBodyFocused(false)}
                                    scrollEnabled
                                />
                            </View>
                            <Text style={[editorTextStyles.charCount, { color: editBody.length > 250 ? '#EF4444' : colors.textSecondary }]}>
                                {editBody.length} / 300
                            </Text>
                        </View>

                        {/* Actions */}
                        <View style={editorTextStyles.actions}>
                            <TouchableOpacity
                                style={[editorTextStyles.saveBtn, { backgroundColor: colors.action }]}
                                onPress={saveTextEdit}
                                activeOpacity={0.85}
                                accessibilityRole="button"
                                accessibilityLabel="Save slide changes"
                            >
                                <Text style={editorTextStyles.saveBtnText}>Save</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[editorTextStyles.cancelBtn, { borderColor: colors.border }]}
                                onPress={cancelTextEdit}
                                activeOpacity={0.6}
                                accessibilityRole="button"
                                accessibilityLabel="Cancel"
                            >
                                <Text style={[editorTextStyles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
                            </TouchableOpacity>
                        </View>

                    </View>
                    </Animated.View>
                </View>
            </Modal>

        </SafeAreaView>
    );
}

const ToolItem = ({ icon, label, onPress, color = '#374151', active = false }: { icon: any, label: string, onPress: () => void, color?: string, active?: boolean }) => (
    <TouchableOpacity style={[styles.toolItem, active && styles.toolItemActive]} onPress={onPress}>
        <Ionicons name={icon} size={22} color={color} />
        <Text style={[styles.toolLabel, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F6',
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
        color: '#000',
    },
    regenBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 7,
    },
    regenBtnText: {
        fontSize: 13,
        fontWeight: '500',
    },
    editorArea: {
        flex: 1,
        justifyContent: 'center',
    },
    toolbarTop: {
        position: 'absolute',
        top: 8,
        right: 16,
        zIndex: 10,
    },
    toolbarGroup: {
        flexDirection: 'row',
        borderRadius: 18,
        padding: 2,
        borderWidth: StyleSheet.hairlineWidth,
    },
    toolbarIcon: {
        width: 34,
        height: 34,
        justifyContent: 'center',
        alignItems: 'center',
    },
    slideWrapper: {
        width,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'visible',
    },
    cardContainer: {
        position: 'relative',
        overflow: 'visible',
    },
    slideNumber: {
        position: 'absolute',
        top: 14,
        right: 14,
        color: 'white',
        backgroundColor: 'rgba(0,0,0,0.3)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 20,
        fontSize: 10,
        fontWeight: '600',
        overflow: 'hidden',
    },
    slideActions: {
        position: 'absolute',
        bottom: -60,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 12,
    },
    slideActionBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    addSlideBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#D1D5DB',
        borderStyle: 'dashed',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
        zIndex: 20,
    },
    addSlideBtnLeft: {
        position: 'absolute',
        left: -26,
    },
    addSlideBtnRight: {
        position: 'absolute',
        right: -26,
    },
    bottomToolbar: {
        backgroundColor: '#FFF',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
        paddingBottom: 20,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
    },
    toolbarRow: {
        flexDirection: 'row',
        paddingHorizontal: 4,
    },
    toolItem: {
        flex: 1,
        alignItems: 'center',
        gap: 4,
        paddingVertical: 4,
        borderRadius: 10,
    },
    toolItemActive: {
        backgroundColor: 'rgba(148,163,184,0.14)',
    },
    toolLabel: {
        fontSize: 10,
        fontWeight: '500',
    },
    exportOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    exportOverlayText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 14,
    },
});

const editorTextStyles = StyleSheet.create({
    fullscreen: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    sheetOuter: {
        width: '100%',
    },
    sheetWrap: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    sheet: {
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        borderTopWidth: StyleSheet.hairlineWidth,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 24,
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 22,
        paddingTop: 18,
        paddingBottom: 16,
    },
    navRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    title: {
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    slidePillText: {
        fontSize: 13,
        fontWeight: '500',
        letterSpacing: 0.1,
        minWidth: 36,
        textAlign: 'center',
    },
    divider: {
        height: StyleSheet.hairlineWidth,
    },
    body: {
        paddingHorizontal: 22,
        paddingTop: 18,
    },
    label: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.1,
        textTransform: 'uppercase',
        marginBottom: 7,
    },
    bodyLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 14,
        marginBottom: 7,
    },
    restoreLink: {
        fontSize: 12,
        fontWeight: '500',
    },
    inputWrap: {
        borderWidth: 1.5,
        borderRadius: 12,
        overflow: 'hidden',
    },
    input: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        fontWeight: '500',
        lineHeight: 22,
    },
    bodyInput: {
        textAlignVertical: 'top',
        paddingTop: 12,
        height: 160,
    },
    charCount: {
        fontSize: 11,
        fontWeight: '500',
        textAlign: 'right',
        marginTop: 5,
    },
    actions: {
        paddingHorizontal: 22,
        paddingTop: 20,
    },
    saveBtn: {
        borderRadius: 14,
        paddingVertical: 15,
        alignItems: 'center',
    },
    saveBtnText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#161433',
        letterSpacing: 0.1,
    },
    cancelBtn: {
        alignItems: 'center',
        paddingVertical: 13,
        borderRadius: 14,
        borderWidth: 1.5,
        marginTop: 10,
    },
    cancelText: {
        fontSize: 15,
        fontWeight: '600',
    },
});

const reorderStyles = StyleSheet.create({
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 32,
        maxHeight: '70%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 8,
    },
    handleArea: {
        width: '100%',
        paddingTop: 10,
        paddingBottom: 6,
        alignItems: 'center',
    },
    handle: {
        width: 36,
        height: 4,
        borderRadius: 2,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    title: {
        fontSize: 17,
        fontWeight: '700',
    },
    done: {
        fontSize: 15,
        fontWeight: '600',
    },
    list: {
        flexGrow: 0,
    },
});
