import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Modal, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../contexts/ThemeContext';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';
import { PatternType } from '../src/types/index';

function hueToHex(hue: number): string {
    const s = 100, l = 50;
    const a = s * Math.min(l, 100 - l) / 100;
    const f = (n: number) => {
        const k = (n + hue / 30) % 12;
        const v = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * v / 100).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

const { width } = Dimensions.get('window');

interface TemplateSelectionModalProps {
    visible: boolean;
    onClose: () => void;
    currentTemplate: string | undefined;
    onSelectTemplate: (templateId: string | undefined, applyToAll: boolean) => void;
    currentPattern?: PatternType | null;
    onSelectPattern?: (pattern: PatternType | null, applyToAll: boolean) => void;
    patternOpacity?: number;
    patternScale?: number;
    patternColor?: string | null;
    onPatternConfigChange?: (config: { opacity?: number; scale?: number; color?: string | null }, applyToAll: boolean) => void;
}

const PATTERN_OPTS: { id: PatternType | null; label: string }[] = [
    { id: null,        label: 'None'     },
    { id: 'dots',      label: 'Dots'     },
    { id: 'dots2',     label: 'Dots 2'   },
    { id: 'cells',     label: 'Circles'  },
    { id: 'lines',     label: 'Lines'    },
    { id: 'grid',      label: 'Grid'     },
    { id: 'diamond',   label: 'Diamond'  },
    { id: 'plus',      label: 'Cross'    },
    { id: 'brick',     label: 'Brick'    },
    { id: 'wave',      label: 'Wave'     },
    { id: 'chevron',   label: 'Chevron'  },
    { id: 'confetti',  label: 'Confetti' },
];

const CUSTOMIZABLE_TEMPLATES = [
    { id: undefined, name: 'Default', color: '#0C6058' },
    { id: 'minimal', name: 'Minimal', color: '#1F2937' },
    { id: 'bold', name: 'Bold', color: '#7C3AED' },
    { id: 'classic', name: 'Classic', color: '#E5E7EB' },
    { id: 'frame', name: 'Frame', color: '#FFFBF0' },
    { id: 'editorial', name: 'Editorial', color: '#F8F5F2' },
    { id: 'noir', name: 'Noir', color: '#222' },
    { id: 'content', name: 'Content', color: '#F3F4F6' },
    { id: 'lux', name: 'Lux', color: '#0F0F0F' },
    { id: 'aura', name: 'Aura', color: '#FECDD3' },
    { id: 'pastel', name: 'Pastel', color: '#F9A8D4' },
    { id: 'sage', name: 'Sage', color: '#3D5A47' },
    { id: 'darkromance', name: 'Dark Romance', color: '#1C0A12' },
    { id: 'quietlux', name: 'Quiet Lux', color: '#FAF8F3' },
    { id: 'vintage', name: 'Vintage', color: '#EFE6D4' },
    { id: 'sunrise', name: 'Sunrise', color: '#FF9A9E' },
    { id: 'modern', name: 'Modern', color: '#0C6058' },
    { id: 'brutal', name: 'Brutal', color: '#FFD700' },
    { id: 'y2k', name: 'Y2K', color: '#FF2D78' },
    { id: 'neon', name: 'Neon', color: '#111' },
    { id: 'chrome', name: 'Chrome', color: '#B8C0CC' },
    { id: 'geometric', name: 'Geometric', color: '#160A30' },
    { id: 'lines', name: 'Lines', color: '#0C2218' },
    { id: 'waves', name: 'Waves', color: '#BAE6FD' },
    { id: 'grid', name: 'Grid', color: '#F3F4F6' },
    { id: 'paper', name: 'Paper', color: '#FFF59D' },
    { id: 'tech', name: 'Tech', color: '#000' },
    { id: 'frosted', name: 'Frosted', color: '#0A1628' },
    { id: 'bento', name: 'Bento', color: '#EFEFEB' },
];

// Structured templates use custom UI-chrome layouts. Patterns and some style
// controls don't apply — users get colors and fonts only.
const STYLED_TEMPLATES = [
    { id: 'tweet', name: 'Tweet', color: '#FFFFFF' },
    { id: 'notification', name: 'Notif', color: '#FFDEE9' },
    { id: 'chat', name: 'Chat', color: '#FFFFFF' },
    { id: 'polaroid', name: 'Polaroid', color: '#222' },
    { id: 'reminder', name: 'Reminder', color: '#000' },
];

export default function TemplateSelectionModal({
    visible,
    onClose,
    currentTemplate,
    onSelectTemplate,
    currentPattern,
    onSelectPattern,
    patternOpacity,
    patternScale,
    patternColor,
    onPatternConfigChange,
}: TemplateSelectionModalProps) {
    const { colors } = useTheme();
    const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });
    const [selected, setSelected] = useState<string | undefined>(currentTemplate);
    const [selectedPattern, setSelectedPattern] = useState<PatternType | null>(currentPattern ?? null);
    const [localOpacity, setLocalOpacity] = useState(patternOpacity ?? 0.1);
    const [localScale, setLocalScale] = useState(patternScale ?? 1);
    const [localColor, setLocalColor] = useState<string | null>(patternColor ?? null);
    const [applyToAll, setApplyToAll] = useState(true);
    const [previousTemplate, setPreviousTemplate] = useState<string | undefined>(currentTemplate);
    const patternDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (patternDebounceRef.current) clearTimeout(patternDebounceRef.current);
    }, []);

    useEffect(() => {
        if (visible) {
            setPreviousTemplate(currentTemplate);
            setSelectedPattern(currentPattern ?? null);
            setLocalOpacity(patternOpacity ?? 0.1);
            setLocalScale(patternScale ?? 1);
            setLocalColor(patternColor ?? null);
        }
    }, [visible]);

    useEffect(() => {
        setSelected(currentTemplate);
    }, [currentTemplate]);

    const handleSave = () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onClose();
    };

    const handleRevert = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setSelected(previousTemplate);
        onSelectTemplate(previousTemplate, applyToAll);
    };

    const hasChanged = selected !== previousTemplate;

    const handleSelectOption = (id: string | undefined) => {
        Haptics.selectionAsync();
        setSelected(id);
        onSelectTemplate(id, applyToAll);
        // Clear pattern when switching away from Default
        if (id !== undefined && selectedPattern !== null) {
            setSelectedPattern(null);
            onSelectPattern?.(null, applyToAll);
        }
    };

    const handleSelectPattern = (pattern: PatternType | null) => {
        Haptics.selectionAsync();
        setSelectedPattern(pattern);
        // Debounce the slide update — chip highlight is instant, re-render is deferred
        if (patternDebounceRef.current) clearTimeout(patternDebounceRef.current);
        patternDebounceRef.current = setTimeout(() => {
            onSelectPattern?.(pattern, applyToAll);
        }, 220);
    };

    const handleToggleApplyToAll = (val: boolean) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setApplyToAll(val);
        // Re-apply current selection with new mode
        onSelectTemplate(selected, val);
    };

    const renderPreview = (item: any) => {
        // Custom visual for each template icon
        if (item.id === 'minimal') {
            return (
                <View style={{ flex: 1, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
                    <Text style={{ color: 'white', fontWeight: '900', fontSize: 10 }}>TITLE</Text>
                    <View style={{ width: 10, height: 2, backgroundColor: '#0C6058', marginVertical: 2 }} />
                </View>
            );
        } else if (item.id === 'bold') {
            return (
                <View style={{ flex: 1, backgroundColor: '#7C3AED', justifyContent: 'space-between', padding: 4, width: '100%' }}>
                    <Text style={{ color: 'rgba(255,255,255,0.2)', fontSize: 16, fontWeight: '900', textAlign: 'right' }}>01</Text>
                    <Text style={{ color: 'white', fontWeight: '900', fontSize: 10 }}>BOLD</Text>
                </View>
            );
        } else if (item.id === 'classic') {
            return (
                <View style={{ flex: 1, backgroundColor: '#F9FAFB', padding: 4, width: '100%', justifyContent: 'center' }}>
                    <View style={{ borderWidth: 1, borderColor: '#111', flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ fontFamily: 'Georgia', fontSize: 8 }}>Classic</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'frame') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFFBF0', padding: 2, width: '100%', justifyContent: 'center' }}>
                    <View style={{ borderWidth: 4, borderColor: '#000', flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ fontWeight: '900', fontSize: 6 }}>FRAME</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'modern') {
            return (
                <View style={{ flex: 1, backgroundColor: '#333399', width: '100%', padding: 4, justifyContent: 'center' }}>
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.1)' }} />
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 8, textShadowColor: 'black', textShadowRadius: 2 }}>MODERN</Text>
                </View>
            );
        } else if (item.id === 'vintage') {
            return (
                <View style={{ flex: 1, backgroundColor: '#EFE6D4', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontFamily: 'Times New Roman', fontStyle: 'italic', fontSize: 8, color: '#5C3A21' }}>Vintage</Text>
                </View>
            );
        } else if (item.id === 'neon') {
            return (
                <View style={{ flex: 1, backgroundColor: '#111', width: '100%', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#0FF' }}>
                    <Text style={{ color: '#FFF', textShadowColor: '#F0F', textShadowRadius: 4, fontWeight: '900', fontSize: 8 }}>NEON</Text>
                </View>
            );
        } else if (item.id === 'editorial') {
            return (
                <View style={{ flex: 1, backgroundColor: '#F8F5F2', width: '100%', padding: 4, justifyContent: 'center' }}>
                    <View style={{ width: 10, height: 1, backgroundColor: 'black', marginBottom: 2 }} />
                    <Text style={{ color: '#1A1A1A', fontFamily: 'Times New Roman', fontSize: 8 }}>Edit.</Text>
                </View>
            );
        } else if (item.id === 'paper') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFF59D', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: 20, height: 5, backgroundColor: 'rgba(255,255,255,0.5)', marginBottom: 2, transform: [{ rotate: '-5deg' }] }} />
                    <Text style={{ color: '#333', fontSize: 6, transform: [{ rotate: '-5deg' }] }}>Note</Text>
                </View>
            );
        } else if (item.id === 'lines') {
            return (
                <View style={{ flex: 1, backgroundColor: '#2C3E50', width: '100%', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', right: -10, top: -10, width: 30, height: 30, borderRadius: 15, borderWidth: 3, borderColor: 'rgba(255,255,255,0.1)' }} />
                    <View style={{ borderLeftWidth: 2, borderLeftColor: '#E74C3C', height: '60%', paddingLeft: 4 }}>
                        <Text style={{ color: '#FFF', fontSize: 8, fontWeight: 'bold' }}>LINES</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'waves') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFF', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, backgroundColor: '#4facfe', borderBottomRightRadius: 10, borderBottomLeftRadius: 10 }} />
                    <Text style={{ color: '#333', fontSize: 8, marginTop: 10 }}>Wave</Text>
                </View>
            );
        } else if (item.id === 'geometric') {
            return (
                <View style={{ flex: 1, backgroundColor: '#000', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: 20, height: 20, borderWidth: 1, borderColor: '#FFF', transform: [{ rotate: '45deg' }] }} />
                </View>
            );
        } else if (item.id === 'brutal') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFD700', width: '100%', padding: 4 }}>
                    <View style={{ flex: 1, borderWidth: 2, borderColor: '#000', backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ fontWeight: '900', fontSize: 6 }}>B!</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'lux') {
            return (
                <View style={{ flex: 1, backgroundColor: '#0F0F0F', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ borderWidth: 1, borderColor: '#D4AF37', width: '80%', height: '80%', justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ color: '#D4AF37', fontFamily: 'Didot', fontSize: 8 }}>Lux</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'tech') {
            return (
                <View style={{ flex: 1, backgroundColor: '#000', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#0F0', fontFamily: 'Courier', fontSize: 8 }}>{`{...}`}</Text>
                </View>
            );
        } else if (item.id === 'sunrise') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FF512F', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 8 }}>SUN</Text>
                </View>
            );
        } else if (item.id === 'grid') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFF', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ borderWidth: 1, borderColor: '#EEE', width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ fontSize: 8, color: '#333' }}>#</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'noir') {
            return (
                <View style={{ flex: 1, backgroundColor: '#222', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#FFF', fontFamily: 'Georgia', fontSize: 8, fontStyle: 'italic' }}>Noir</Text>
                </View>
            );
        } else if (item.id === 'content') {
            return (
                <View style={{ flex: 1, backgroundColor: '#F3F4F6', width: '100%', padding: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: 20, height: 10, backgroundColor: '#FFF', borderRadius: 4 }} />
                </View>
            );
        } else if (item.id === 'aura') {
            return (
                <View style={{ flex: 1, width: '100%', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', top: -10, left: -10, width: 40, height: 40, borderRadius: 20, backgroundColor: '#FECDD3', opacity: 0.9 }} />
                    <View style={{ position: 'absolute', bottom: -10, right: -10, width: 40, height: 40, borderRadius: 20, backgroundColor: '#DDD6FE', opacity: 0.9 }} />
                    <View style={{ position: 'absolute', top: '30%', right: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: '#BAE6FD', opacity: 0.7 }} />
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ color: 'rgba(255,255,255,0.9)', fontWeight: '300', fontSize: 8 }}>Aura</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'bento') {
            return (
                <View style={{ flex: 1, backgroundColor: '#EFEFEB', width: '100%', padding: 3, gap: 2 }}>
                    <View style={{ flex: 0.45, backgroundColor: '#1C1C1E', borderRadius: 4, justifyContent: 'flex-end', padding: 3 }}>
                        <Text style={{ color: '#FFF', fontSize: 5, fontWeight: '700' }}>Title</Text>
                    </View>
                    <View style={{ flex: 0.55, flexDirection: 'row', gap: 2 }}>
                        <View style={{ flex: 1, backgroundColor: '#FFF', borderRadius: 4 }} />
                        <View style={{ flex: 0.5, backgroundColor: '#E0E0DC', borderRadius: 4 }} />
                    </View>
                </View>
            );
        } else if (item.id === 'quietlux') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FAF8F3', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ position: 'absolute', top: 3, left: 3, right: 3, height: 0.5, backgroundColor: 'rgba(44,36,32,0.2)' }} />
                    <View style={{ position: 'absolute', bottom: 3, left: 3, right: 3, height: 0.5, backgroundColor: 'rgba(44,36,32,0.2)' }} />
                    <Text style={{ fontFamily: 'Georgia', fontSize: 6, color: '#2C2420', fontStyle: 'italic' }}>Quiet Lux</Text>
                </View>
            );
        } else if (item.id === 'darkromance') {
            return (
                <View style={{ flex: 1, backgroundColor: '#1C0A12', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 0.5, borderColor: 'rgba(200,165,106,0.4)', borderRadius: 2 }} />
                    <Text style={{ fontSize: 7, color: 'rgba(200,165,106,0.9)', letterSpacing: 2 }}>— ✦ —</Text>
                </View>
            );
        } else if (item.id === 'chrome') {
            return (
                <View style={{ flex: 1, backgroundColor: '#B8C0CC', width: '100%', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', top: '35%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.6)' }} />
                    <Text style={{ color: '#1A2035', fontWeight: '900', fontSize: 7, letterSpacing: -0.5 }}>✦ CHROME</Text>
                </View>
            );
        } else if (item.id === 'tweet') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFF', width: '100%', padding: 5, justifyContent: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#1DA1F2', marginRight: 3 }} />
                        <Text style={{ fontSize: 5, fontWeight: '700', color: '#14171A' }}>@user</Text>
                    </View>
                    <Text style={{ fontSize: 5, color: '#14171A', lineHeight: 8 }}>Your message here...</Text>
                </View>
            );
        } else if (item.id === 'notification') {
            return (
                <View style={{ flex: 1, width: '100%', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFDEE9', opacity: 0.6 }} />
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#B5FFFC', opacity: 0.4 }} />
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 4 }}>
                        <View style={{ backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 5, padding: 4, width: '100%' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
                                <View style={{ width: 5, height: 5, borderRadius: 1, backgroundColor: '#34C759', marginRight: 2 }} />
                                <Text style={{ fontSize: 4, fontWeight: '600', color: '#333' }}>MESSAGES</Text>
                            </View>
                            <Text style={{ fontSize: 4, color: '#333' }}>Notification text</Text>
                        </View>
                    </View>
                </View>
            );
        } else if (item.id === 'chat') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FFF', width: '100%', padding: 4, justifyContent: 'center', gap: 3 }}>
                    <View style={{ backgroundColor: '#007AFF', borderRadius: 5, borderBottomRightRadius: 1, padding: 3, alignSelf: 'flex-end', maxWidth: '80%' }}>
                        <Text style={{ color: '#FFF', fontSize: 4 }}>Hi there!</Text>
                    </View>
                    <View style={{ backgroundColor: '#E5E5EA', borderRadius: 5, borderBottomLeftRadius: 1, padding: 3, alignSelf: 'flex-start', maxWidth: '80%' }}>
                        <Text style={{ color: '#000', fontSize: 4 }}>Hey! 👋</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'polaroid') {
            return (
                <View style={{ flex: 1, backgroundColor: '#222', width: '100%', justifyContent: 'center', alignItems: 'center', padding: 4 }}>
                    <View style={{ backgroundColor: '#FFF', padding: 3, paddingBottom: 8, transform: [{ rotate: '-3deg' }], shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4 }}>
                        <View style={{ width: 20, height: 14, backgroundColor: '#DDD', justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ fontSize: 6 }}>📷</Text>
                        </View>
                    </View>
                </View>
            );
        } else if (item.id === 'reminder') {
            return (
                <View style={{ flex: 1, backgroundColor: '#000', width: '100%', padding: 4, justifyContent: 'center' }}>
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 6, marginBottom: 4 }}>Today</Text>
                    <View style={{ backgroundColor: '#1C1C1E', borderRadius: 4, padding: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: '#666', marginRight: 3 }} />
                            <Text style={{ color: '#FFF', fontSize: 4 }}>Task...</Text>
                        </View>
                    </View>
                </View>
            );
        } else if (item.id === 'pastel') {
            return (
                <View style={{ flex: 1, width: '100%', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#F9A8D4' }} />
                    <View style={{ position: 'absolute', bottom: 0, right: 0, width: '60%', height: '60%', borderRadius: 40, backgroundColor: '#C4B5FD', opacity: 0.7 }} />
                    <View style={{ position: 'absolute', top: -5, right: -5, width: 30, height: 30, borderRadius: 15, backgroundColor: '#93C5FD', opacity: 0.6 }} />
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ color: 'rgba(74,4,78,0.85)', fontWeight: '300', fontSize: 7 }}>Pastel</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'sage') {
            return (
                <View style={{ flex: 1, backgroundColor: '#3D5A47', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#A8C5A0', fontSize: 5, letterSpacing: 2 }}>✦ SAGE ✦</Text>
                    <View style={{ width: 14, height: 0.5, backgroundColor: '#A8C5A0', marginTop: 3, opacity: 0.7 }} />
                </View>
            );
        } else if (item.id === 'frosted') {
            return (
                <View style={{ flex: 1, backgroundColor: '#0A1628', width: '100%', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', top: -5, right: -5, width: 25, height: 25, borderRadius: 12, backgroundColor: '#818CF8', opacity: 0.3 }} />
                    <View style={{ position: 'absolute', bottom: -5, left: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#818CF8', opacity: 0.2 }} />
                    <View style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.15)' }} />
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#818CF8', marginRight: 2 }} />
                        <Text style={{ color: '#818CF8', fontSize: 5, letterSpacing: 1 }}>GLASS</Text>
                    </View>
                </View>
            );
        } else if (item.id === 'y2k') {
            return (
                <View style={{ flex: 1, backgroundColor: '#FF2D78', width: '100%', overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: '#000' }} />
                    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: '#000' }} />
                    <View style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 1.5, borderColor: '#000' }} />
                    <Text style={{ position: 'absolute', top: 5, right: 5, fontSize: 7, color: '#ADFF2F' }}>★</Text>
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ fontWeight: '900', fontSize: 7, color: '#000', letterSpacing: -0.5 }}>Y2K!</Text>
                    </View>
                </View>
            );
        }

        // Default
        return <Text style={[styles.previewText, { color: '#FFF' }]}>{item.name}</Text>;
    };

    if (!isRendered) return null;

    return (
        <Modal visible={isRendered} transparent animationType="none" onRequestClose={onClose}>
            {/* Backdrop */}
            <Animated.View
                style={[StyleSheet.absoluteFillObject, styles.backdrop, backdropStyle]}
                pointerEvents="none"
            />
            <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={onClose} />

            {/* Sheet */}
            <Animated.View
                style={[styles.sheet, { backgroundColor: colors.surface }, sheetStyle]}
            >
                {/* Handle zone — swipe here to dismiss */}
                <GestureDetector gesture={dismissGesture}>
                    <View style={styles.handleZone}>
                        <View style={[styles.handle, { backgroundColor: colors.handle }]} />
                    </View>
                </GestureDetector>

                {/* Header */}
                <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
                    {hasChanged ? (
                        <TouchableOpacity
                            onPress={handleRevert}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel="Revert to previous template"
                        >
                            <Text style={[styles.revertText, { color: colors.textSecondary }]}>Revert</Text>
                        </TouchableOpacity>
                    ) : (
                        <Text style={[styles.headerTitle, { color: colors.text }]}>Template</Text>
                    )}
                    {hasChanged && (
                        <Text style={[styles.headerTitle, { color: colors.text }]}>Template</Text>
                    )}
                    <TouchableOpacity
                        onPress={handleSave}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel="Apply template and close"
                    >
                        <Text style={[styles.doneText, { color: colors.primary }]}>Done</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.listContainer}
                    style={{ marginVertical: 16 }}
                >
                    {/* ── Customizable group ─────────────────────────────── */}
                    <View style={styles.groupColumn}>
                        <Text style={[styles.groupLabel, { color: colors.textMuted }]}>Customizable</Text>
                        <View style={styles.groupRow}>
                            {CUSTOMIZABLE_TEMPLATES.map((item) => {
                                const isSelected = selected === item.id;
                                return (
                                    <TouchableOpacity
                                        key={item.name}
                                        style={[
                                            styles.optionCard,
                                            { borderColor: isSelected ? colors.primary : 'transparent', backgroundColor: isSelected ? colors.primaryDim : 'transparent' },
                                        ]}
                                        onPress={() => handleSelectOption(item.id)}
                                    >
                                        <View style={[styles.previewBox, { backgroundColor: item.color, overflow: 'hidden' }]}>
                                            {renderPreview(item)}
                                        </View>
                                        <Text style={[styles.optionName, { color: colors.textSecondary }]}>
                                            {item.name}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {/* ── Group separator ────────────────────────────────── */}
                    <View style={[styles.groupSeparator, { backgroundColor: colors.border }]} />

                    {/* ── Styled group ───────────────────────────────────── */}
                    <View style={styles.groupColumn}>
                        <Text style={[styles.groupLabel, { color: colors.textMuted }]}>Styled</Text>
                        <View style={styles.groupRow}>
                            {STYLED_TEMPLATES.map((item) => {
                                const isSelected = selected === item.id;
                                return (
                                    <TouchableOpacity
                                        key={item.name}
                                        style={[
                                            styles.optionCard,
                                            { borderColor: isSelected ? colors.primary : 'transparent', backgroundColor: isSelected ? colors.primaryDim : 'transparent' },
                                        ]}
                                        onPress={() => handleSelectOption(item.id)}
                                    >
                                        <View style={[styles.previewBox, { backgroundColor: item.color, overflow: 'hidden' }]}>
                                            {renderPreview(item)}
                                        </View>
                                        <Text style={[styles.optionName, { color: colors.textSecondary }]}>
                                            {item.name}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>
                </ScrollView>

                {/* Pattern row + config — only for the Default template */}
                {selected === undefined && (
                    <View style={[styles.patternSection, { borderTopColor: colors.border }]}>
                        <Text style={[styles.patternLabel, { color: colors.textMuted }]}>PATTERN</Text>

                        {/* Chip row */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: selectedPattern !== null ? 10 : 0 }}>
                            <View style={styles.patternRow}>
                                {PATTERN_OPTS.map(p => {
                                    const active = selectedPattern === p.id;
                                    return (
                                        <TouchableOpacity
                                            key={String(p.id)}
                                            onPress={() => handleSelectPattern(p.id)}
                                            style={[
                                                styles.patternChip,
                                                {
                                                    backgroundColor: active ? colors.primarySubtle : colors.surface,
                                                    borderColor: active ? colors.primary : colors.border,
                                                },
                                            ]}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Pattern: ${p.label}`}
                                            accessibilityState={{ selected: active }}
                                        >
                                            <Text style={[
                                                styles.patternChipText,
                                                { color: active ? colors.primary : colors.textMuted, fontWeight: active ? '700' : '500' },
                                            ]}>
                                                {p.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </ScrollView>

                        {/* Config controls — only when a pattern is selected */}
                        {selectedPattern !== null && (
                            <View style={[styles.patternConfig, { backgroundColor: colors.surface, borderColor: colors.border }]}>

                                {/* Opacity */}
                                {(() => {
                                    const warn = localOpacity > 0.28;
                                    const accent = warn ? '#F59E0B' : colors.primary;
                                    return (
                                        <View style={styles.configRow}>
                                            <Text style={[styles.configLabel, { color: colors.textMuted }]}>Opacity</Text>
                                            <Text style={[styles.configValue, { color: accent }]}>
                                                {localOpacity.toFixed(2)}{warn ? ' !' : ''}
                                            </Text>
                                            <Slider
                                                style={styles.configSlider}
                                                minimumValue={0.03}
                                                maximumValue={0.35}
                                                step={0.01}
                                                value={localOpacity}
                                                onValueChange={setLocalOpacity}
                                                onSlidingComplete={v => onPatternConfigChange?.({ opacity: v }, applyToAll)}
                                                minimumTrackTintColor={accent}
                                                maximumTrackTintColor={colors.border}
                                                thumbTintColor={accent}
                                            />
                                        </View>
                                    );
                                })()}

                                {/* Scale */}
                                <View style={styles.configRow}>
                                    <Text style={[styles.configLabel, { color: colors.textMuted }]}>Scale</Text>
                                    <Text style={[styles.configValue, { color: colors.primary }]}>
                                        {localScale.toFixed(1)}
                                    </Text>
                                    <Slider
                                        style={styles.configSlider}
                                        minimumValue={0.5}
                                        maximumValue={3}
                                        step={0.1}
                                        value={localScale}
                                        onValueChange={setLocalScale}
                                        onSlidingComplete={v => onPatternConfigChange?.({ scale: v }, applyToAll)}
                                        minimumTrackTintColor={colors.primary}
                                        maximumTrackTintColor={colors.border}
                                        thumbTintColor={colors.primary}
                                    />
                                </View>

                                {/* Color */}
                                <View style={styles.configColorRow}>
                                    <Text style={[styles.configLabel, { color: colors.textMuted }]}>Color</Text>
                                    <View style={[styles.configSwatch, { backgroundColor: localColor ?? colors.textSecondary, borderColor: colors.border }]} />
                                    <View style={styles.configHueWrap}>
                                        <View style={styles.configHueTrack} pointerEvents="none">
                                            <LinearGradient
                                                colors={['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00']}
                                                start={{ x: 0, y: 0.5 }}
                                                end={{ x: 1, y: 0.5 }}
                                                style={StyleSheet.absoluteFillObject}
                                            />
                                        </View>
                                        <Slider
                                            style={StyleSheet.absoluteFillObject}
                                            minimumValue={0}
                                            maximumValue={360}
                                            onValueChange={v => setLocalColor(hueToHex(v))}
                                            onSlidingComplete={v => onPatternConfigChange?.({ color: hueToHex(v) }, applyToAll)}
                                            minimumTrackTintColor="transparent"
                                            maximumTrackTintColor="transparent"
                                            thumbTintColor={localColor ?? '#FFFFFF'}
                                        />
                                    </View>
                                    {localColor && (
                                        <TouchableOpacity
                                            onPress={() => {
                                                setLocalColor(null);
                                                onPatternConfigChange?.({ color: null }, applyToAll);
                                            }}
                                            style={[styles.autoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                                        >
                                            <Text style={[styles.autoBtnText, { color: colors.textMuted }]}>Auto</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>

                            </View>
                        )}
                    </View>
                )}

                {/* Apply to all — fix 8 */}
                <View style={[styles.applyRow, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
                    <View style={{ flex: 1, marginRight: 12 }}>
                        <Text style={[styles.applyLabel, { color: colors.textSecondary }]}>Apply to all slides</Text>
                        <Text style={[styles.applySubLabel, { color: colors.textMuted }]}>
                            {applyToAll
                                ? 'Every slide will use this template'
                                : 'Only the current slide will change'}
                        </Text>
                    </View>
                    <Switch
                        value={applyToAll}
                        onValueChange={handleToggleApplyToAll}
                        trackColor={{ false: colors.border, true: colors.primary }}
                        thumbColor="#FFFFFF"
                        accessibilityLabel="Apply template to all slides"
                        accessibilityRole="switch"
                        accessibilityState={{ checked: applyToAll }}
                    />
                </View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        backgroundColor: SHEET_BACKDROP_COLOR,
    },
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
    },
    handleZone: {
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 6,
    },
    handle: {
        width: 36,
        height: 4,
        borderRadius: 2,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    doneText: {
        fontSize: 16,
        fontWeight: '600',
    },
    revertText: {
        fontSize: 15,
        fontWeight: '500',
    },
    listContainer: {
        paddingHorizontal: 16,
        gap: 0,
        alignItems: 'flex-start',
    },
    groupColumn: {
        flexDirection: 'column',
    },
    groupLabel: {
        fontSize: 10,
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        marginBottom: 6,
        paddingHorizontal: 4,
    },
    groupRow: {
        flexDirection: 'row',
        gap: 8,
    },
    groupSeparator: {
        width: StyleSheet.hairlineWidth,
        alignSelf: 'stretch',
        marginHorizontal: 10,
        marginTop: 18,
        opacity: 0.5,
    },
    optionCard: {
        width: 76,
        alignItems: 'center',
        padding: 6,
        borderRadius: 12,
        borderWidth: 2,
    },
    previewBox: {
        width: 60,
        height: 60,
        borderRadius: 9,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    previewText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 11,
    },
    optionName: {
        fontSize: 11,
        textAlign: 'center',
    },
    patternSection: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 8,
    },
    patternLabel: {
        fontSize: 10,
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        marginBottom: 8,
    },
    patternRow: {
        flexDirection: 'row',
        gap: 7,
        paddingRight: 4,
    },
    patternChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1.5,
    },
    patternChipText: {
        fontSize: 12,
    },
    patternConfig: {
        borderRadius: 12,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 12,
        paddingTop: 8,
        paddingBottom: 4,
        gap: 2,
    },
    configRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 2,
    },
    configLabel: {
        fontSize: 11,
        fontWeight: '600',
        width: 52,
    },
    configValue: {
        fontSize: 11,
        fontWeight: '700',
        width: 30,
        textAlign: 'right',
    },
    configSlider: {
        flex: 1,
        height: 32,
        marginHorizontal: -8,
    },
    configColorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    configSwatch: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: StyleSheet.hairlineWidth,
    },
    configHueWrap: {
        flex: 1,
        height: 36,
        position: 'relative',
        justifyContent: 'center',
    },
    configHueTrack: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 14,
        bottom: 14,
        borderRadius: 3,
        overflow: 'hidden',
    },
    autoBtn: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: StyleSheet.hairlineWidth,
    },
    autoBtnText: {
        fontSize: 11,
        fontWeight: '600',
    },
    applyRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginHorizontal: 16,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderRadius: 12,
    },
    applyLabel: {
        fontSize: 14,
        fontWeight: '600',
    },
    applySubLabel: {
        fontSize: 12,
        marginTop: 2,
    },
});
