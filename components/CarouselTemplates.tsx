import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Dimensions, Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PatternType } from '../src/types/index';

const { width } = Dimensions.get('window');
const SLIDE_WIDTH = width * 0.85;
const SLIDE_HEIGHT = SLIDE_WIDTH * 1.35;

export interface TemplateConfig {
    bgColor?: string;
    textColor?: string;
    highlightColor?: string;
    fontFamily?: string;
    titleFontSize?: number;
    titleLineHeight?: number;
    bodyFontSize?: number;
    bodyLineHeight?: number;
    // Template-specific extras
    polaroidImage?: string; // Photo URI for the Polaroid template window
}

import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

export interface LayoutConfig {
    padding: number;
    horizontalAlign: 'left' | 'center' | 'right';
    verticalAlign: 'top' | 'center' | 'bottom';
}

export interface TemplateProps {
    data: {
        title: string;
        body: string;
    };
    index: number;
    total: number;
    config?: TemplateConfig;
    layout?: LayoutConfig;

    // Title Interaction
    titleGesture?: any;
    titleAnimatedStyle?: any;
    titlePosition?: { x: number; y: number };

    // Body Interaction
    bodyGesture?: any;
    bodyAnimatedStyle?: any;
    bodyPosition?: { x: number; y: number };

    // Template-specific callbacks (only provided in edit mode, not during export)
    onPolaroidImageTap?: () => void;
}

// Helper for alignment
const getAlignmentStyle = (layout?: LayoutConfig) => ({
    justifyContent: layout?.verticalAlign === 'top' ? 'flex-start' : layout?.verticalAlign === 'bottom' ? 'flex-end' : 'center',
    alignItems: layout?.horizontalAlign === 'left' ? 'flex-start' : layout?.horizontalAlign === 'right' ? 'flex-end' : 'center',
});

// Helper for Text Alignment
const getTextAlign = (layout?: LayoutConfig) => ({
    textAlign: layout?.horizontalAlign || 'left',
});

// Helper for Title text
const getTitleFontStyle = (config?: TemplateConfig) => ({
    ...(config?.fontFamily ? { fontFamily: config.fontFamily } : {}),
    ...(config?.titleFontSize ? { fontSize: config.titleFontSize } : {}),
    ...(config?.titleLineHeight ? { lineHeight: config.titleLineHeight } : {}),
});

// Helper for Body text
const getBodyFontStyle = (config?: TemplateConfig) => ({
    ...(config?.fontFamily ? { fontFamily: config.fontFamily } : {}),
    ...(config?.bodyFontSize ? { fontSize: config.bodyFontSize } : {}),
    ...(config?.bodyLineHeight ? { lineHeight: config.bodyLineHeight } : {}),
});

// ─── Template Defaults ───────────────────────────────────────────────────────
// Each entry provides the full style context that applyTemplateToSlides
// should push onto slides when a template is selected.

export interface TemplateDefaults {
    bgColor: string;
    textColor: string;
    highlightColor: string;
    typography: { fontSize: number; lineHeight: number; fontFamily: string; textAlign: 'left' | 'center' | 'right' };
    titleTypography: { fontSize: number; fontFamily: string; textAlign: 'left' | 'center' | 'right' };
    // Optional pattern overlay — applied when user selects the template
    bgPatternEnabled?: boolean;
    bgPattern?: PatternType;
    bgPatternOpacity?: number;
    bgPatternScale?: number;
    bgPatternColor?: string;
}

export const TEMPLATE_DEFAULTS: Record<string, TemplateDefaults> = {
    minimal: { bgColor: '#0F172A', textColor: '#F0F9FF', highlightColor: '#14B8A6', typography: { fontSize: 18, lineHeight: 28, fontFamily: 'Helvetica', textAlign: 'left' }, titleTypography: { fontSize: 30, fontFamily: 'Helvetica', textAlign: 'left' }, bgPatternEnabled: true, bgPattern: 'dots', bgPatternOpacity: 0.07 },
    bold: { bgColor: '#4C1D95', textColor: '#FFFFFF', highlightColor: '#E0E7FF', typography: { fontSize: 18, lineHeight: 26, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 38, fontFamily: 'System', textAlign: 'left' } },
    classic: { bgColor: '#F9FAFB', textColor: '#111827', highlightColor: '#111827', typography: { fontSize: 16, lineHeight: 24, fontFamily: 'Georgia', textAlign: 'center' }, titleTypography: { fontSize: 28, fontFamily: 'Georgia', textAlign: 'center' } },
    frame: { bgColor: '#FFFBF0', textColor: '#000000', highlightColor: '#000000', typography: { fontSize: 16, lineHeight: 24, fontFamily: 'Courier New', textAlign: 'center' }, titleTypography: { fontSize: 30, fontFamily: 'Courier New', textAlign: 'center' } },
    modern: { bgColor: '#0C6058', textColor: '#FFFFFF', highlightColor: '#00F0FF', typography: { fontSize: 18, lineHeight: 28, fontFamily: 'Helvetica', textAlign: 'left' }, titleTypography: { fontSize: 34, fontFamily: 'Helvetica', textAlign: 'left' } },
    vintage: { bgColor: '#FFF8E7', textColor: '#5C3A21', highlightColor: '#D97706', typography: { fontSize: 18, lineHeight: 28, fontFamily: 'Georgia', textAlign: 'center' }, titleTypography: { fontSize: 32, fontFamily: 'Georgia', textAlign: 'center' } },
    neon: { bgColor: '#000000', textColor: '#FFFFFF', highlightColor: '#00FFFF', typography: { fontSize: 18, lineHeight: 26, fontFamily: 'System', textAlign: 'center' }, titleTypography: { fontSize: 34, fontFamily: 'System', textAlign: 'center' }, bgPatternEnabled: true, bgPattern: 'dots2', bgPatternOpacity: 0.09, bgPatternColor: '#00FFFF' },
    editorial: { bgColor: '#F8F5F2', textColor: '#1A1A1A', highlightColor: '#1A1A1A', typography: { fontSize: 16, lineHeight: 28, fontFamily: 'Times New Roman', textAlign: 'left' }, titleTypography: { fontSize: 38, fontFamily: 'Times New Roman', textAlign: 'left' } },
    paper: { bgColor: '#FFF59D', textColor: '#333333', highlightColor: '#333333', typography: { fontSize: 20, lineHeight: 30, fontFamily: 'Chalkboard SE', textAlign: 'center' }, titleTypography: { fontSize: 28, fontFamily: 'Chalkboard SE', textAlign: 'center' } },
    lines: { bgColor: '#0C2218', textColor: '#FFFFFF', highlightColor: '#0F766E', typography: { fontSize: 18, lineHeight: 26, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 30, fontFamily: 'System', textAlign: 'left' }, bgPatternEnabled: true, bgPattern: 'lines', bgPatternOpacity: 0.07 },
    waves: { bgColor: '#BAE6FD', textColor: '#0C4A6E', highlightColor: '#38BDF8', typography: { fontSize: 16, lineHeight: 24, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 34, fontFamily: 'System', textAlign: 'left' } },
    geometric: { bgColor: '#160A30', textColor: '#FFFFFF', highlightColor: '#F472B6', typography: { fontSize: 16, lineHeight: 22, fontFamily: 'System', textAlign: 'center' }, titleTypography: { fontSize: 38, fontFamily: 'System', textAlign: 'center' }, bgPatternEnabled: true, bgPattern: 'diamond', bgPatternOpacity: 0.08, bgPatternColor: '#F472B6' },
    brutal: { bgColor: '#FCD34D', textColor: '#000000', highlightColor: '#000000', typography: { fontSize: 20, lineHeight: 28, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 36, fontFamily: 'System', textAlign: 'left' } },
    lux: { bgColor: '#0A0A0A', textColor: '#FFFFFF', highlightColor: '#D4AF37', typography: { fontSize: 16, lineHeight: 26, fontFamily: 'Palatino', textAlign: 'center' }, titleTypography: { fontSize: 28, fontFamily: 'Palatino', textAlign: 'center' } },
    tech: { bgColor: '#000000', textColor: '#00FF00', highlightColor: '#00FF00', typography: { fontSize: 16, lineHeight: 24, fontFamily: 'Courier New', textAlign: 'left' }, titleTypography: { fontSize: 30, fontFamily: 'Courier New', textAlign: 'left' }, bgPatternEnabled: true, bgPattern: 'grid', bgPatternOpacity: 0.1, bgPatternColor: '#00FF00' },
    sunrise: { bgColor: '#FF6B6B', textColor: '#FFFFFF', highlightColor: '#FECFEF', typography: { fontSize: 18, lineHeight: 28, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 38, fontFamily: 'System', textAlign: 'left' } },
    grid: { bgColor: '#F3F4F6', textColor: '#000000', highlightColor: '#111827', typography: { fontSize: 16, lineHeight: 24, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 34, fontFamily: 'System', textAlign: 'left' } },
    noir: { bgColor: '#0D0D0A', textColor: '#FFFFFF', highlightColor: '#888888', typography: { fontSize: 16, lineHeight: 26, fontFamily: 'Georgia', textAlign: 'right' }, titleTypography: { fontSize: 40, fontFamily: 'Georgia', textAlign: 'right' }, bgPatternEnabled: true, bgPattern: 'dots', bgPatternOpacity: 0.05 },
    content: { bgColor: '#F3F4F6', textColor: '#1F2937', highlightColor: '#F87171', typography: { fontSize: 16, lineHeight: 24, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 26, fontFamily: 'System', textAlign: 'left' } },
    tweet: { bgColor: '#FFFFFF', textColor: '#14171A', highlightColor: '#1DA1F2', typography: { fontSize: 18, lineHeight: 28, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 22, fontFamily: 'System', textAlign: 'left' } },
    notification: { bgColor: '#FFDEE9', textColor: '#1A1A1A', highlightColor: '#34C759', typography: { fontSize: 16, lineHeight: 22, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 16, fontFamily: 'System', textAlign: 'left' } },
    chat: { bgColor: '#FFFFFF', textColor: '#000000', highlightColor: '#007AFF', typography: { fontSize: 18, lineHeight: 24, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 18, fontFamily: 'System', textAlign: 'left' } },
    polaroid: { bgColor: '#EDE8E0', textColor: '#333333', highlightColor: '#8A7D6E', typography: { fontSize: 13, lineHeight: 19, fontFamily: 'Chalkboard SE', textAlign: 'left' }, titleTypography: { fontSize: 18, fontFamily: 'Chalkboard SE', textAlign: 'left' } },
    reminder: { bgColor: '#000000', textColor: '#FFFFFF', highlightColor: '#0A84FF', typography: { fontSize: 20, lineHeight: 28, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 20, fontFamily: 'System', textAlign: 'left' } },
    aura: { bgColor: '#FECDD3', textColor: '#FFFFFF', highlightColor: '#DDD6FE', typography: { fontSize: 16, lineHeight: 26, fontFamily: 'System', textAlign: 'center' }, titleTypography: { fontSize: 34, fontFamily: 'System', textAlign: 'center' } },
    bento: { bgColor: '#EFEFEB', textColor: '#FFFFFF', highlightColor: '#1C1C1E', typography: { fontSize: 15, lineHeight: 23, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 28, fontFamily: 'System', textAlign: 'left' } },
    quietlux: { bgColor: '#FAF8F3', textColor: '#2C2420', highlightColor: '#8C7B6E', typography: { fontSize: 15, lineHeight: 26, fontFamily: 'Georgia', textAlign: 'center' }, titleTypography: { fontSize: 30, fontFamily: 'Georgia', textAlign: 'center' } },
    darkromance: { bgColor: '#1C0A12', textColor: '#F5EFE6', highlightColor: '#C8A56A', typography: { fontSize: 16, lineHeight: 28, fontFamily: 'Georgia', textAlign: 'center' }, titleTypography: { fontSize: 34, fontFamily: 'Georgia', textAlign: 'center' } },
    chrome: { bgColor: '#B8C0CC', textColor: '#1A2035', highlightColor: '#FFFFFF', typography: { fontSize: 16, lineHeight: 26, fontFamily: 'System', textAlign: 'center' }, titleTypography: { fontSize: 38, fontFamily: 'System', textAlign: 'center' } },
    // ─── New popular Instagram templates ──────────────────────────────────────
    pastel: { bgColor: '#F9A8D4', textColor: '#4A044E', highlightColor: '#C4B5FD', typography: { fontSize: 17, lineHeight: 27, fontFamily: 'System', textAlign: 'center' }, titleTypography: { fontSize: 34, fontFamily: 'System', textAlign: 'center' } },
    sage: { bgColor: '#3D5A47', textColor: '#F5F0E8', highlightColor: '#A8C5A0', typography: { fontSize: 17, lineHeight: 28, fontFamily: 'Georgia', textAlign: 'center' }, titleTypography: { fontSize: 30, fontFamily: 'Georgia', textAlign: 'center' }, bgPatternEnabled: true, bgPattern: 'dots2', bgPatternOpacity: 0.07, bgPatternColor: '#A8C5A0' },
    frosted: { bgColor: '#0A1628', textColor: '#F1F5F9', highlightColor: '#818CF8', typography: { fontSize: 16, lineHeight: 26, fontFamily: 'System', textAlign: 'left' }, titleTypography: { fontSize: 32, fontFamily: 'System', textAlign: 'left' }, bgPatternEnabled: true, bgPattern: 'dots', bgPatternOpacity: 0.06, bgPatternColor: '#818CF8' },
    y2k: { bgColor: '#FF2D78', textColor: '#000000', highlightColor: '#ADFF2F', typography: { fontSize: 18, lineHeight: 26, fontFamily: 'System', textAlign: 'center' }, titleTypography: { fontSize: 38, fontFamily: 'System', textAlign: 'center' }, bgPatternEnabled: true, bgPattern: 'plus', bgPatternOpacity: 0.12, bgPatternColor: '#000000' },
};

// Templates that use custom UI-chrome layouts (chat bubbles, photo frames, iOS UI)
// where pattern overlays are incompatible with the structured rendering.
export const STRUCTURED_TEMPLATES = new Set([
    'polaroid', 'chat', 'tweet', 'notification', 'reminder',
]);

export const isStructuredTemplate = (templateId: string | undefined): boolean =>
    templateId !== undefined && STRUCTURED_TEMPLATES.has(templateId);

// --- 1. MINIMAL ---
const RenderStyledText = ({ text, style, ...props }: any) => {
    if (!text) return null;

    // 1. Replace List Bullets (* Item -> • Item)
    const cleanBullets = text.replace(/(^|\n)\s*\*\s+/g, "$1• ");

    // 2. Split by Bold Markers (**bold**)
    const parts = cleanBullets.split(/(\*\*.*?\*\*)/g);

    // Wrap in a flex-shrinking view so the body never overflows its template
    // container regardless of how much text there is. Font size stays consistent
    // across slides — no adjustsFontSizeToFit. Text truncates with "..." instead.
    return (
        <View style={{ flexShrink: 1, overflow: 'hidden' }}>
            <Text {...props} style={style} numberOfLines={10} ellipsizeMode="tail">
                {parts.map((part: string, index: number) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                        const content = part.substring(2, part.length - 2);
                        return (
                            <Text key={index} style={{ fontWeight: '800' }}>
                                {content}
                            </Text>
                        );
                    }
                    return <Text key={index}>{part}</Text>;
                })}
            </Text>
        </View>
    );
};

// --- 1. MINIMAL ---
const AnimatedView = Animated.createAnimatedComponent(View);

const styles = StyleSheet.create({
    card: {
        width: '100%',
        height: '100%',
        borderRadius: 20,
        padding: 24,
        overflow: 'hidden',
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'center',
        overflow: 'hidden',
    },

    // Minimal Styles
    minimalBg: { backgroundColor: '#1F2937' },
    minimalTitle: { fontSize: 32, fontWeight: '800', color: '#FFF', marginBottom: 16 },
    minimalBody: { fontSize: 18, color: '#D1D5DB', lineHeight: 26 },
    minimalIndex: { position: 'absolute', top: 20, right: 20, color: '#4B5563', fontWeight: 'bold' },
    divider: { width: 40, height: 4, backgroundColor: '#0C6058', marginBottom: 16 },

    // Bold Styles
    boldHeader: { alignItems: 'flex-end', paddingTop: 10, paddingRight: 10 },
    boldIndex: { position: 'absolute', top: 8, right: 16, fontSize: 120, fontWeight: '900', color: 'rgba(255,255,255,0.07)', lineHeight: 120 },
    boldTitle: { fontSize: 40, fontWeight: '900', color: '#FFF', marginBottom: 12, lineHeight: 40 },
    boldBody: { fontSize: 18, fontWeight: '500', color: '#E0E7FF' },
    boldFooter: { alignItems: 'flex-end' },

    // Classic Styles
    classicBg: { backgroundColor: '#F9FAFB' },
    classicBorder: {
        flex: 1,
        borderColor: '#111827',
        borderWidth: 1,
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center'
    },
    classicTitle: {
        fontSize: 28,
        fontWeight: '400',
        color: '#111827',
        textAlign: 'center',
        marginBottom: 20,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif'
    },
    classicBody: {
        fontSize: 16,
        color: '#374151',
        textAlign: 'center',
        lineHeight: 24,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif'
    },
    classicIndex: {
        marginTop: 40,
        fontSize: 12,
        color: '#9CA3AF',
        fontStyle: 'italic'
    },

    // Frame Styles
    frameBg: { backgroundColor: '#FFFBF0' },
    frameBorder: {
        flex: 1,
        borderWidth: 8,
        borderColor: '#000',
        padding: 5,
        justifyContent: 'center'
    },
    frameInner: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#000',
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center'
    },
    frameTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#000',
        textAlign: 'center',
        letterSpacing: 2
    },
    frameDivider: {
        width: 60,
        height: 4,
        backgroundColor: '#000',
        marginVertical: 20
    },
    frameBody: {
        fontSize: 16,
        color: '#333',
        textAlign: 'center',
        fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
        lineHeight: 24
    },
    frameIndex: {
        position: 'absolute',
        bottom: 10,
        right: 15,
        fontSize: 14,
        fontWeight: 'bold',
        color: '#000'
    },

    // Modern Styles
    modernOverlay: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: 30,
        justifyContent: 'center'
    },
    modernHeader: {
        position: 'absolute',
        top: 30,
        left: 30,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8
    },
    modernDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#00F0FF'
    },
    modernIndex: {
        fontSize: 12,
        color: '#00F0FF',
        fontWeight: 'bold',
        letterSpacing: 1
    },
    modernTitle: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#FFF',
        marginBottom: 20,
        textShadowColor: 'rgba(0,0,0,0.3)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 10
    },
    modernBody: {
        fontSize: 18,
        color: '#E0F2FE',
        borderLeftWidth: 2,
        borderLeftColor: '#00F0FF',
        paddingLeft: 15,
        lineHeight: 28
    },

    // Vintage Styles
    vintageBg: { backgroundColor: '#EFE6D4' },
    vintageBorder: { borderWidth: 2, margin: 10, padding: 10, flex: 1, justifyContent: 'center' },
    vintageDivider: { width: 40, height: 2, alignSelf: 'center', marginVertical: 10 },
    vintageNoise: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.03)',
    },
    vintageContent: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 10
    },
    vintageTitle: {
        fontSize: 34,
        fontFamily: Platform.OS === 'ios' ? 'Didot' : 'serif',
        color: '#5C3A21',
        marginBottom: 20,
        textAlign: 'center',
        fontStyle: 'italic'
    },
    vintageBody: {
        fontSize: 18,
        fontFamily: Platform.OS === 'ios' ? 'American Typewriter' : 'serif',
        color: '#3E2723',
        textAlign: 'center',
        lineHeight: 28
    },
    vintageFooter: {
        flexDirection: 'row',
        justifyContent: 'center',
        borderTopWidth: 1,
        borderTopColor: '#A1887F',
        paddingTop: 15
    },
    vintageIndex: {
        fontSize: 12,
        color: '#8D6E63',
        letterSpacing: 2,
        fontWeight: 'bold'
    },

    // Neon Styles
    neonBg: { backgroundColor: '#111' },
    neonBorder: {
        flex: 1,
        borderWidth: 2,
        borderColor: '#0FF',
        borderRadius: 15,
        padding: 20,
        justifyContent: 'center',
        shadowColor: "#0FF",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 10,
    },
    neonTitle: {
        fontSize: 36,
        fontFamily: 'System',
        fontWeight: '900',
        color: '#FFF',
        textShadowColor: '#0FF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 8,
        textAlign: 'center',
        marginBottom: 20
    },
    neonBody: {
        fontSize: 18,
        color: '#E0FFFF',
        textAlign: 'center',
        textShadowColor: '#0FF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 5
    },
    neonIndex: {
        position: 'absolute',
        bottom: 20,
        alignSelf: 'center',
        color: '#555',
        fontWeight: 'bold'
    },

    // Editorial Styles
    editorialBg: { backgroundColor: '#F8F5F2' },
    editorialLineTop: { width: 50, height: 1, backgroundColor: '#000', marginBottom: 10 },
    editorialIndex: { fontSize: 14, color: '#666', marginBottom: 40 },
    editorialTitle: { fontSize: 40, fontFamily: Platform.OS === 'ios' ? 'Times New Roman' : 'serif', fontWeight: '400', color: '#1A1A1A', marginBottom: 20, lineHeight: 44 },
    editorialBody: { fontSize: 16, fontFamily: Platform.OS === 'ios' ? 'Times New Roman' : 'serif', color: '#333', lineHeight: 28 },
    editorialLineBottom: { position: 'absolute', bottom: 20, right: 20, width: 50, height: 1, backgroundColor: '#000' },

    // Paper Styles
    paperBg: { backgroundColor: '#FFF59D' },
    paperInner: { flex: 1, justifyContent: 'center', padding: 10 },
    paperTape: {
        position: 'absolute', top: -15, alignSelf: 'center', width: 100, height: 30, backgroundColor: 'rgba(255,255,255,0.4)', transform: [{ rotate: '-2deg' }]
    },
    paperTitle: { fontSize: 30, fontFamily: Platform.OS === 'ios' ? 'Marker Felt' : 'sans-serif-condensed', color: '#333', textAlign: 'center', transform: [{ rotate: '-5deg' }], marginBottom: 20 },
    paperDivider: { height: 2, backgroundColor: '#333', width: '20%', alignSelf: 'center', marginBottom: 20, borderRadius: 1 },
    paperBody: { fontSize: 20, fontFamily: Platform.OS === 'ios' ? 'Noteworthy' : 'sans-serif', color: '#444', textAlign: 'center' },
    paperIdx: { position: 'absolute', bottom: 10, right: 10, color: '#888', fontSize: 12 },

    // Lines
    linesTitle: { fontSize: 32, fontWeight: '800', color: '#FFF', marginBottom: 10 },
    linesBody: { fontSize: 18, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },

    // Waves
    wavesTitle: { fontSize: 36, fontWeight: '300', color: '#000', marginBottom: 20 },
    wavesBody: { fontSize: 16, color: '#333', lineHeight: 24 },

    // Geometric
    geoTitle: { fontSize: 40, fontWeight: 'bold', color: '#FFF', textAlign: 'center', marginBottom: 20 },
    geoBody: { fontSize: 16, color: '#EEE', textAlign: 'center', lineHeight: 22 },

    // Brutal
    brutalTitle: { fontSize: 38, fontWeight: '900', color: '#000', letterSpacing: -2, marginBottom: 10 },
    brutalBody: { fontSize: 20, fontWeight: 'bold', color: '#000' },

    // Lux
    luxTitle: { fontSize: 30, fontFamily: Platform.OS === 'ios' ? 'Didot' : 'serif', color: '#D4AF37', textAlign: 'center', marginBottom: 20 },
    luxBody: { fontSize: 16, fontFamily: Platform.OS === 'ios' ? 'Avenir' : 'sans-serif', color: '#FFF', textAlign: 'center', lineHeight: 26 },

    // Tech
    techTitle: { fontSize: 32, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: '#0F0', marginBottom: 20 },
    techBody: { fontSize: 16, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: '#0F0', lineHeight: 24 },

    // Sunrise
    sunriseTitle: { fontSize: 40, fontWeight: 'bold', color: '#FFF', textShadowColor: 'rgba(0,0,0,0.2)', textShadowRadius: 10 },
    sunriseBody: { fontSize: 18, color: '#FFF', lineHeight: 28, fontWeight: '500' },

    // Grid
    gridTitle: { fontSize: 36, fontWeight: '900', color: '#000', marginBottom: 20, letterSpacing: -1 },
    gridBody: { fontSize: 16, color: '#333', lineHeight: 24, fontWeight: '500' },

    // Noir
    noirTitle: { fontSize: 42, fontFamily: Platform.OS === 'ios' ? 'Bodoni 72' : 'serif', color: '#FFF', textAlign: 'right' },
    noirBody: { fontSize: 16, fontFamily: 'System', color: '#DDD', textAlign: 'right', lineHeight: 26 },

    // Content
    contentTitle: { fontSize: 28, fontWeight: '700', color: '#1F2937', marginBottom: 15 },
    contentBody: { fontSize: 16, color: '#4B5563', lineHeight: 24 },

    // Aura Styles
    auraTitle: { fontSize: 34, fontWeight: '300', color: '#FFF', letterSpacing: 0.5, lineHeight: 44, textShadowColor: 'rgba(255,255,255,0.4)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12 },
    auraBody: { fontSize: 16, color: 'rgba(255,255,255,0.92)', lineHeight: 26, fontWeight: '400' },

    // Bento Styles
    bentoTitle: { fontSize: 28, fontWeight: '700', color: '#FFFFFF', lineHeight: 35, letterSpacing: -0.5 },
    bentoBody: { fontSize: 15, color: '#2C2C2C', lineHeight: 23, fontWeight: '400' },

    // Quiet Lux Styles
    quietLuxTitle: { fontSize: 30, fontFamily: Platform.OS === 'ios' ? 'Baskerville' : 'serif', fontWeight: '400', color: '#2C2420', lineHeight: 40, letterSpacing: 0.5 },
    quietLuxBody: { fontSize: 15, fontFamily: Platform.OS === 'ios' ? 'Baskerville' : 'serif', color: '#5A4E45', lineHeight: 26, letterSpacing: 0.2 },

    // Dark Romance Styles
    darkRomanceTitle: { fontSize: 34, fontFamily: Platform.OS === 'ios' ? 'Didot' : 'serif', fontWeight: '400', color: '#F5EFE6', fontStyle: 'italic', lineHeight: 42, letterSpacing: 0.3 },
    darkRomanceBody: { fontSize: 16, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: 'rgba(245,239,230,0.85)', lineHeight: 28 },

    // Chrome Styles
    chromeTitle: { fontSize: 38, fontWeight: '900', color: '#1A2035', textShadowColor: 'rgba(255,255,255,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4, letterSpacing: -1 },
    chromeBody: { fontSize: 16, color: '#2A3248', lineHeight: 26, fontWeight: '500' },

    // Pastel Styles
    pastelTitle: { fontSize: 34, fontWeight: '300', color: '#4A044E', letterSpacing: 0.5, lineHeight: 42, textShadowColor: 'rgba(255,255,255,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
    pastelBody: { fontSize: 17, color: 'rgba(74,4,78,0.85)', lineHeight: 27, fontWeight: '400' },

    // Sage Styles
    sageTitle: { fontSize: 30, fontFamily: Platform.OS === 'ios' ? 'Baskerville' : 'serif', fontWeight: '400', color: '#F5F0E8', lineHeight: 40, letterSpacing: 0.3, textAlign: 'center' },
    sageBody: { fontSize: 17, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: 'rgba(245,240,232,0.85)', lineHeight: 28, textAlign: 'center' },

    // Frosted Styles
    frostedTitle: { fontSize: 32, fontWeight: '600', color: '#F1F5F9', lineHeight: 40, letterSpacing: -0.5 },
    frostedBody: { fontSize: 16, color: 'rgba(241,245,249,0.8)', lineHeight: 26 },

    // Y2K Styles
    y2kTitle: { fontSize: 38, fontWeight: '900', color: '#000', letterSpacing: -1, lineHeight: 40 },
    y2kBody: { fontSize: 18, fontWeight: '700', color: '#000', lineHeight: 26 },

    // Polaroid Styles
    polaroidFrame: {
        // Fills the card minus outer margin — no rotation so text is never clipped
        flex: 1,
        margin: 14,
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.22,
        shadowRadius: 14,
        elevation: 8,
    },
    polaroidWindow: {
        // ~58% of the paper height, leaving plenty of room for text
        flex: 0.58,
        backgroundColor: '#E0DEDA',
        margin: 10,
        marginBottom: 0,
        overflow: 'hidden',
    },
    polaroidCaption: {
        // ~42% — caption area, always visible
        flex: 0.42,
        padding: 10,
        paddingTop: 12,
        justifyContent: 'center',
    },
    polaroidPlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1.5,
        borderColor: '#C8C4BC',
        borderStyle: 'dashed',
        margin: 6,
    },
    polaroidPlaceholderIcon: { fontSize: 32, color: '#AAAAAA' },
    polaroidPlaceholderHint: { fontSize: 11, color: '#AAAAAA', fontWeight: '500', letterSpacing: 0.2 },
    polaroidChangeHint: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingVertical: 6,
        backgroundColor: 'rgba(0,0,0,0.42)',
        alignItems: 'center',
    },
    polaroidChangeHintText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },
    polaroidTitle: {
        fontSize: 18,
        fontFamily: Platform.OS === 'ios' ? 'Marker Felt' : 'sans-serif',
        color: '#333333',
        marginBottom: 5,
    },
    polaroidBody: {
        fontSize: 13,
        fontFamily: Platform.OS === 'ios' ? 'Noteworthy' : 'serif',
        color: '#555555',
        lineHeight: 19,
    },
});


export const MinimalTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#0F172A', '#0D2535']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 24 }]}>
            {/* Interactive Title */}
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.minimalTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : (
                <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.minimalTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
            )}

            <View style={[styles.divider, config?.highlightColor ? { backgroundColor: config.highlightColor } : {}]} />

            {/* Interactive Body */}
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.minimalBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : (
                <RenderStyledText style={[styles.minimalBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
            )}
        </View>
    </LinearGradient>
);

// --- 2. BOLD ---
export const BoldTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#4C1D95', '#1A0050']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {/* Ghost large index — decorative background element */}
        <Text style={[styles.boldIndex]}>{String(index + 1).padStart(2, '0')}</Text>
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 24 }]}>
            {/* Title */}
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.boldTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.boldTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

            {/* Body */}
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.boldBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.boldBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
        <View style={styles.boldFooter}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: config?.highlightColor || '#FFF', opacity: 0.18 }} />
        </View>
    </LinearGradient>
);

// --- 3. CLASSIC ---
export const ClassicTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, styles.classicBg, config?.bgColor ? { backgroundColor: config.bgColor } : {}]}>
        <View style={[styles.classicBorder, config?.textColor ? { borderColor: config.textColor } : {}]}>
            <View style={[{ flex: 1, width: '100%' }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
                {titleGesture ? (
                    <GestureDetector gesture={titleGesture}>
                        <AnimatedView style={[titleAnimatedStyle]}>
                            <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.classicTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                        </AnimatedView>
                    </GestureDetector>
                ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.classicTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

                <View style={{ width: 40, height: 2, backgroundColor: config?.highlightColor || '#000', marginVertical: 20 }} />

                {bodyGesture ? (
                    <GestureDetector gesture={bodyGesture}>
                        <AnimatedView style={[bodyAnimatedStyle]}>
                            <RenderStyledText style={[styles.classicBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                        </AnimatedView>
                    </GestureDetector>
                ) : <RenderStyledText style={[styles.classicBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
            </View>
        </View>
    </View>
);

// --- 4. FRAME ---
export const FrameTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, styles.frameBg, config?.bgColor ? { backgroundColor: config.bgColor } : {}]}>
        <View style={[styles.frameBorder, config?.textColor ? { borderColor: config.textColor } : {}]}>
            <View style={[styles.frameInner, config?.textColor ? { borderColor: config.textColor } : {}, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
                {titleGesture ? (
                    <GestureDetector gesture={titleGesture}>
                        <AnimatedView style={[titleAnimatedStyle]}>
                            <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.frameTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                        </AnimatedView>
                    </GestureDetector>
                ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.frameTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

                <View style={[styles.frameDivider, config?.highlightColor ? { backgroundColor: config.highlightColor } : {}, config?.textColor ? { backgroundColor: config.textColor } : {}]} />

                {bodyGesture ? (
                    <GestureDetector gesture={bodyGesture}>
                        <AnimatedView style={[bodyAnimatedStyle]}>
                            <RenderStyledText style={[styles.frameBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                        </AnimatedView>
                    </GestureDetector>
                ) : <RenderStyledText style={[styles.frameBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
            </View>
        </View>
    </View>
);

// --- 5. MODERN ---
export const ModernTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#0C6058', config?.highlightColor || '#9333EA']} style={styles.card}>
        {/* Header accent: dot + label */}
        <View style={styles.modernHeader}>
            <View style={[styles.modernDot, config?.highlightColor ? { backgroundColor: config.highlightColor } : {}]} />
            <Text style={[styles.modernIndex, config?.highlightColor ? { color: config.highlightColor } : {}]}>STUDIO</Text>
        </View>
        <View style={[styles.modernOverlay, getAlignmentStyle(layout), { padding: layout?.padding ?? 30 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.modernTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.modernTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.modernBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), config?.highlightColor ? { borderLeftColor: config.highlightColor } : {}, getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.modernBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), config?.highlightColor ? { borderLeftColor: config.highlightColor } : {}, getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- 6. VINTAGE ---
export const VintageTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#FFF8E7', '#E8D5B0']} start={{ x: 0, y: 0 }} end={{ x: 0.3, y: 1 }} style={styles.card}>
        <View style={styles.vintageNoise} />
        <View style={[styles.vintageBorder, { borderColor: config?.highlightColor || '#D97706' }, getAlignmentStyle(layout), { padding: layout?.padding ?? 10 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.vintageTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.vintageTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

            <View style={[styles.vintageDivider, { backgroundColor: config?.highlightColor || '#D97706' }]} />

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.vintageBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.vintageBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
            <View style={[styles.vintageFooter, { borderTopColor: config?.highlightColor || '#A1887F' }]}>
                <Text style={[styles.vintageIndex, { color: config?.highlightColor || '#8D6E63' }]}>✦ ✦ ✦</Text>
            </View>
        </View>
    </LinearGradient>
);

// --- 7. NEON ---
export const NeonTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#000000', '#0A0014']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={[styles.neonBorder, config?.highlightColor ? { borderColor: config.highlightColor, shadowColor: config.highlightColor } : {}, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.neonTitle, config?.textColor ? { color: config.textColor, textShadowColor: config.highlightColor || '#F0F' } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.neonTitle, config?.textColor ? { color: config.textColor, textShadowColor: config.highlightColor || '#F0F' } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.neonBody, config?.textColor ? { color: config.textColor, textShadowColor: config.highlightColor || '#0FF' } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.neonBody, config?.textColor ? { color: config.textColor, textShadowColor: config.highlightColor || '#0FF' } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
            {/* Decorative glow dot at bottom */}
            <View style={[styles.neonIndex, { width: 6, height: 6, borderRadius: 3, backgroundColor: config?.highlightColor || '#0FF', shadowColor: config?.highlightColor || '#0FF', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 6 }]} />
        </View>
    </LinearGradient>
);

// --- 8. EDITORIAL ---
export const EditorialTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#F8F5F2' }]}>
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 24 }]}>
            {/* Editorial chrome: top rule + section label */}
            <View style={[styles.editorialLineTop, config?.highlightColor ? { backgroundColor: config.highlightColor } : {}]} />
            <Text style={[styles.editorialIndex, config?.textColor ? { color: config.textColor + '66' } : {}]}>EDITORIAL</Text>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.editorialTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.editorialTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            <View style={{ width: 60, height: 4, backgroundColor: config?.highlightColor || '#000', marginVertical: 20 }} />

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.editorialBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.editorialBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
        <View style={[styles.editorialLineBottom, config?.highlightColor ? { backgroundColor: config.highlightColor } : {}]} />
    </View>
);

// --- 9. PAPER ---
export const PaperTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, styles.paperBg, config?.bgColor ? { backgroundColor: config.bgColor } : {}]}>
        <View style={[styles.paperInner, getAlignmentStyle(layout), { padding: layout?.padding ?? 10 }]}>
            <View style={styles.paperTape} />
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.paperTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.paperTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            <View style={[styles.paperDivider, config?.textColor ? { backgroundColor: config.textColor } : {}]} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.paperBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.paperBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

export const LinesTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#0C2218', '#071810']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            <View style={{ width: 60, height: 4, backgroundColor: config?.highlightColor || '#0F766E', marginBottom: 20 }} />
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.linesTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.linesTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.linesBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.linesBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- 11. WAVES ---
export const WavesTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#BAE6FD', '#EFF6FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={{ position: 'absolute', top: -60, right: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: config?.highlightColor ? `${config.highlightColor}30` : 'rgba(56, 189, 248, 0.25)' }} />
        <View style={{ position: 'absolute', bottom: -60, left: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: config?.highlightColor ? `${config.highlightColor}20` : 'rgba(56, 189, 248, 0.18)' }} />
        <View style={{ position: 'absolute', top: '40%', right: -30, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(186,230,253,0.4)' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 24 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.wavesTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.wavesTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.wavesBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.wavesBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- 12. GEOMETRIC ---
export const GeometricTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#160A30', '#200A40']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {/* Corner geometric accents — mirrored outline + ghost offset at both corners */}
        <View style={{ position: 'absolute', top: 20, left: 20, width: 50, height: 50, borderColor: config?.highlightColor || '#F472B6', borderWidth: 2 }} />
        <View style={{ position: 'absolute', top: 25, left: 25, width: 50, height: 50, borderColor: (config?.highlightColor || '#F472B6') + '55', borderWidth: 1 }} />
        <View style={{ position: 'absolute', bottom: 20, right: 20, width: 50, height: 50, borderColor: config?.highlightColor || '#F472B6', borderWidth: 2 }} />
        <View style={{ position: 'absolute', bottom: 25, right: 25, width: 50, height: 50, borderColor: (config?.highlightColor || '#F472B6') + '55', borderWidth: 1 }} />
        <View style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, backgroundColor: (config?.highlightColor || '#F472B6') + '20' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 24 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.geoTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.geoTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.geoBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.geoBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- 13. BRUTAL ---
export const BrutalTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#FCD34D', borderWidth: 4, borderColor: '#000', borderRadius: 0, shadowColor: '#000', shadowOffset: { width: 6, height: 6 }, shadowOpacity: 1, shadowRadius: 0, elevation: 8 }]}>
        <View style={[{ flex: 1, justifyContent: 'center' }, getAlignmentStyle(layout), { padding: layout?.padding ?? 15 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.brutalTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.brutalTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.brutalBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.brutalBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

// --- 14. LUX ---
export const LuxTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#0A0A0A', '#1C1200']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {/* Subtle shimmer diagonal */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderColor: (config?.highlightColor || '#D4AF37') + '18', borderWidth: 20, borderRadius: 20 }} />
        <View style={[{ flex: 1, borderColor: config?.highlightColor || '#D4AF37', borderWidth: 0.5, margin: 10 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 30 }]}>
            <Text style={{ textAlign: 'center', color: config?.highlightColor || '#D4AF37', fontSize: 12, letterSpacing: 3, marginBottom: 30 }}>LUXURY</Text>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.luxTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.luxTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}

            <View style={{ width: 80, height: 1, backgroundColor: config?.highlightColor || '#D4AF37', alignSelf: 'center', marginVertical: 30 }} />

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.luxBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.luxBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- 15. TECH ---
export const TechTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#000' }]}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: '#0F0', opacity: 0.5 }} />
        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            <Text style={{ color: '#0F0', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', marginBottom: 20 }}>{'>'} SYSTEM.INIT</Text>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.techTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.techTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.techBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.techBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
            <Text style={{ color: '#0F0', marginTop: 20 }}>_</Text>
        </View>
    </View>
);

// --- 16. SUNRISE ---
export const SunriseTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#FF9A9E', config?.highlightColor || '#FECFEF']} style={[styles.card, getAlignmentStyle(layout), { padding: layout?.padding ?? 30 }]}>
        {titleGesture ? (
            <GestureDetector gesture={titleGesture}>
                <AnimatedView style={[titleAnimatedStyle]}>
                    <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.sunriseTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                </AnimatedView>
            </GestureDetector>
        ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.sunriseTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

        <View style={{ width: 60, height: 6, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 3, marginVertical: 20 }} />

        {bodyGesture ? (
            <GestureDetector gesture={bodyGesture}>
                <AnimatedView style={[bodyAnimatedStyle]}>
                    <RenderStyledText style={[styles.sunriseBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                </AnimatedView>
            </GestureDetector>
        ) : <RenderStyledText style={[styles.sunriseBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
    </LinearGradient>
);

// --- 17. GRID ---
export const GridTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#F3F4F6' }]}>
        {/* Grid Background Pattern */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.1 }}>
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}>
                {Array.from({ length: 100 }).map((_, i) => (
                    <View key={i} style={{ width: '10%', height: 40, borderWidth: 0.5, borderColor: '#000' }} />
                ))}
            </View>
        </View>

        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.gridTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.gridTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.gridBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.gridBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

// --- 18. NOIR ---
export const NoirTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#0D0D0A', '#1A1A14']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {/* Film grain texture suggestion */}
        <View style={{ position: 'absolute', top: 0, right: 0, width: '60%', height: '40%', backgroundColor: 'rgba(255,255,255,0.02)', borderBottomLeftRadius: 200 }} />
        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 30 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.noirTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.noirTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            <View style={{ height: 1, backgroundColor: '#333', marginVertical: 30 }} />

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.noirBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.noirBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);
// --- 19. CONTENT ---
// --- 19. CONTENT ---
export const ContentTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#F3F4F6' }]}>
        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: config?.highlightColor || '#F87171' }} />
            </View>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.contentTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.contentTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.contentBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.contentBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

// --- 20. TWEET (White/Dark clean) ---
export const TweetTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#FFF' }]}>
        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 10, color: config?.textColor || '#000', ...getTitleFontStyle(config), ...getTextAlign(layout) }}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 10, color: config?.textColor || '#000', ...getTitleFontStyle(config), ...getTextAlign(layout) }}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={{ fontSize: config?.bodyFontSize || 18, lineHeight: config?.bodyLineHeight || 28, color: config?.textColor || '#14171A', ...getBodyFontStyle(config), ...getTextAlign(layout) }} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={{ fontSize: config?.bodyFontSize || 18, lineHeight: config?.bodyLineHeight || 28, color: config?.textColor || '#14171A', ...getBodyFontStyle(config), ...getTextAlign(layout) }} text={data.body} />}
        </View>
    </View>
);

// --- 21. NOTIFICATION (Glassy bubble) ---
export const NotificationTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={['#FFDEE9', '#B5FFFC']} style={[styles.card, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { height: 4, width: 0 }, shadowOpacity: 0.1, shadowRadius: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 20, height: 20, backgroundColor: '#34C759', borderRadius: 5, marginRight: 8 }} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#333' }}>MESSAGES</Text>
                </View>
                <Text style={{ fontSize: 12, color: '#666' }}>now</Text>
            </View>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 5, ...getTitleFontStyle(config), ...getTextAlign(layout) }}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 5, ...getTitleFontStyle(config), ...getTextAlign(layout) }}>{data.title}</Text>}

            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={{ fontSize: config?.bodyFontSize || 16, color: '#333', lineHeight: config?.bodyLineHeight || 22, ...getBodyFontStyle(config), ...getTextAlign(layout) }} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={{ fontSize: config?.bodyFontSize || 16, color: '#333', lineHeight: config?.bodyLineHeight || 22, ...getBodyFontStyle(config), ...getTextAlign(layout) }} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- 22. CHAT (Bubble) ---

// --- 22. CHAT (Bubble) ---

export const ChatTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#FFF' }]}>
        <View style={[{ flex: 1 }, getAlignmentStyle(layout), { padding: layout?.padding ?? 20 }]}>
            <View style={{ backgroundColor: '#007AFF', borderRadius: 20, borderBottomRightRadius: 4, padding: 20, marginBottom: 20, alignSelf: 'flex-end', maxWidth: '90%' }}>
                {titleGesture ? (
                    <GestureDetector gesture={titleGesture}>
                        <AnimatedView style={[titleAnimatedStyle]}>
                            <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={{ color: '#FFF', fontSize: config?.titleFontSize || 18, fontWeight: '600', ...getTitleFontStyle(config), ...getTextAlign(layout) }}>{data.title}</Text>
                        </AnimatedView>
                    </GestureDetector>
                ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={{ color: '#FFF', fontSize: config?.titleFontSize || 18, fontWeight: '600', ...getTitleFontStyle(config), ...getTextAlign(layout) }}>{data.title}</Text>}
            </View>
            <View style={{ backgroundColor: '#E5E5EA', borderRadius: 20, borderBottomLeftRadius: 4, padding: 20, alignSelf: 'flex-start', maxWidth: '90%' }}>
                {bodyGesture ? (
                    <GestureDetector gesture={bodyGesture}>
                        <AnimatedView style={[bodyAnimatedStyle]}>
                            <RenderStyledText style={{ color: '#000', fontSize: config?.bodyFontSize || 18, lineHeight: config?.bodyLineHeight || 24, ...getBodyFontStyle(config), ...getTextAlign(layout) }} text={data.body} />
                        </AnimatedView>
                    </GestureDetector>
                ) : <RenderStyledText style={{ color: '#000', fontSize: config?.bodyFontSize || 18, lineHeight: config?.bodyLineHeight || 24, ...getBodyFontStyle(config), ...getTextAlign(layout) }} text={data.body} />}
            </View>
        </View>
    </View>
);

// --- 23. POLAROID ---

export const PolaroidTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle, onPolaroidImageTap }: TemplateProps) => {
    const hasPhoto = !!config?.polaroidImage;
    const isEditable = !!onPolaroidImageTap;

    const photoWindowInner = hasPhoto ? (
        <>
            <Image
                source={{ uri: config!.polaroidImage }}
                style={StyleSheet.absoluteFillObject}
                resizeMode="cover"
            />
            {isEditable && (
                <View style={styles.polaroidChangeHint}>
                    <Text style={styles.polaroidChangeHintText}>Change photo</Text>
                </View>
            )}
        </>
    ) : (
        <View style={styles.polaroidPlaceholder}>
            <Text style={styles.polaroidPlaceholderIcon}>📷</Text>
            {isEditable && (
                <Text style={styles.polaroidPlaceholderHint}>Tap to add photo</Text>
            )}
        </View>
    );

    return (
        // Outer card: warm off-white surface — the "desk" the polaroid sits on
        <View style={[styles.card, { backgroundColor: config?.bgColor || '#EDE8E0', padding: 0 }]}>
            {/* Polaroid paper — white, shadowed, no rotation so text never clips */}
            <View style={styles.polaroidFrame}>
                {/* Photo window: flex-based so text always has room */}
                {isEditable ? (
                    <TouchableOpacity
                        onPress={onPolaroidImageTap}
                        activeOpacity={0.88}
                        accessibilityRole="button"
                        accessibilityLabel={hasPhoto ? 'Change polaroid photo' : 'Add polaroid photo'}
                        style={styles.polaroidWindow}
                    >
                        {photoWindowInner}
                    </TouchableOpacity>
                ) : (
                    <View style={styles.polaroidWindow}>
                        {photoWindowInner}
                    </View>
                )}

                {/* Caption area — always visible, never clipped */}
                <View style={styles.polaroidCaption}>
                    {titleGesture ? (
                        <GestureDetector gesture={titleGesture}>
                            <AnimatedView style={[titleAnimatedStyle]}>
                                <Text adjustsFontSizeToFit numberOfLines={2} minimumFontScale={0.4} style={[styles.polaroidTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                            </AnimatedView>
                        </GestureDetector>
                    ) : <Text adjustsFontSizeToFit numberOfLines={2} minimumFontScale={0.4} style={[styles.polaroidTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}

                    {bodyGesture ? (
                        <GestureDetector gesture={bodyGesture}>
                            <AnimatedView style={[bodyAnimatedStyle]}>
                                <RenderStyledText style={[styles.polaroidBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                            </AnimatedView>
                        </GestureDetector>
                    ) : <RenderStyledText style={[styles.polaroidBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
                </View>
            </View>
        </View>
    );
};

// --- 24. REMINDER ---

export const ReminderTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => {
    const hPad = layout?.padding ?? 20;
    const vPad = layout?.padding ?? 28;
    return (
        <View style={[styles.card, { backgroundColor: '#000', padding: 0 }]}>
            <View style={{ flex: 1, paddingTop: vPad, paddingHorizontal: hPad, paddingBottom: hPad }}>
                <Text style={{ fontSize: 34, fontWeight: 'bold', color: '#FFF', marginBottom: 16 }}>Today</Text>
                <View style={{ backgroundColor: '#1C1C1E', borderRadius: 12, overflow: 'hidden' }}>
                    {/* Item 1: Title — unchecked */}
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderBottomWidth: 1, borderBottomColor: '#2C2C2E' }}>
                        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#666', marginRight: 12, marginTop: 1, flexShrink: 0 }} />
                        <View style={{ flex: 1 }}>
                            {titleGesture ? (
                                <GestureDetector gesture={titleGesture}>
                                    <AnimatedView style={[titleAnimatedStyle]}>
                                        <Text numberOfLines={3} style={{ fontSize: 17, color: '#FFF', fontWeight: '600', lineHeight: 22, ...getTitleFontStyle(config) }}>{data.title}</Text>
                                    </AnimatedView>
                                </GestureDetector>
                            ) : (
                                <Text numberOfLines={3} style={{ fontSize: 17, color: '#FFF', fontWeight: '600', lineHeight: 22, ...getTitleFontStyle(config) }}>{data.title}</Text>
                            )}
                        </View>
                    </View>
                    {/* Item 2: Body — completed (filled blue circle + strikethrough) */}
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', padding: 16 }}>
                        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#0A84FF', marginRight: 12, marginTop: 1, flexShrink: 0, backgroundColor: '#0A84FF', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '900', lineHeight: 16 }}>✓</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            {bodyGesture ? (
                                <GestureDetector gesture={bodyGesture}>
                                    <AnimatedView style={[bodyAnimatedStyle]}>
                                        <RenderStyledText style={{ fontSize: config?.bodyFontSize || 17, color: '#8E8E93', lineHeight: config?.bodyLineHeight || 22, textDecorationLine: 'line-through', ...getBodyFontStyle(config) }} text={data.body} />
                                    </AnimatedView>
                                </GestureDetector>
                            ) : (
                                <RenderStyledText style={{ fontSize: config?.bodyFontSize || 17, color: '#8E8E93', lineHeight: config?.bodyLineHeight || 22, textDecorationLine: 'line-through', ...getBodyFontStyle(config) }} text={data.body} />
                            )}
                        </View>
                    </View>
                </View>
                {/* Ghost rows — faded placeholder items to fill the card */}
                <View style={{ marginTop: 8, opacity: 0.22 }}>
                    {([['75%', '#555'], ['55%', '#444'], ['40%', '#3A3A3C']] as const).map(([w, c], i) => (
                        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#1C1C1E' }}>
                            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#555', marginRight: 12, flexShrink: 0 }} />
                            <View style={{ height: 13, borderRadius: 6, backgroundColor: c, width: w }} />
                        </View>
                    ))}
                </View>
            </View>
        </View>
    );
};

// --- AURA (dreamy gradient — huge on IG 2026) ---
export const AuraTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient
        colors={[config?.bgColor || '#FECDD3', config?.highlightColor || '#DDD6FE', '#BAE6FD']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
    >
        {/* Soft glow orbs */}
        <View style={{ position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(255,255,255,0.22)' }} />
        <View style={{ position: 'absolute', bottom: -60, left: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        <View style={{ position: 'absolute', top: '45%', left: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.1)' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 32 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.auraTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.auraTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            <View style={{ width: 40, height: 3, backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 2, marginVertical: 20 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.auraBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.auraBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- BENTO (compartmentalised grid — content creator staple) ---
export const BentoTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#EFEFEB', padding: 0 }]}>
        {/* Header cell */}
        <View style={{ flex: 0.45, backgroundColor: config?.highlightColor || '#1C1C1E', borderRadius: 16, margin: 8, marginBottom: 4, padding: 20, justifyContent: 'flex-end', overflow: 'hidden' }}>
            {/* Ghost large index — decorative only */}
            <Text style={{ position: 'absolute', top: 4, right: 12, fontSize: 100, fontWeight: '900', color: 'rgba(255,255,255,0.05)', lineHeight: 100 }}>{index + 1}</Text>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={4} minimumFontScale={0.4} style={[styles.bentoTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={4} minimumFontScale={0.4} style={[styles.bentoTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config)]}>{data.title}</Text>}
        </View>
        {/* Body cell */}
        <View style={{ flex: 0.55, flexDirection: 'column', margin: 8, marginTop: 4, gap: 4 }}>
            <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 18 }}>
                {bodyGesture ? (
                    <GestureDetector gesture={bodyGesture}>
                        <AnimatedView style={[bodyAnimatedStyle]}>
                            <RenderStyledText style={[styles.bentoBody, getBodyFontStyle(config)]} text={data.body} />
                        </AnimatedView>
                    </GestureDetector>
                ) : <RenderStyledText style={[styles.bentoBody, getBodyFontStyle(config)]} text={data.body} />}
            </View>
            {/* Decorative bento row */}
            <View style={{ flexDirection: 'row', gap: 4, height: 40 }}>
                <View style={{ flex: 1, backgroundColor: config?.highlightColor || '#1C1C1E', borderRadius: 10, opacity: 0.1 }} />
                <View style={{ flex: 2, backgroundColor: config?.highlightColor || '#1C1C1E', borderRadius: 10, opacity: 0.06 }} />
                <View style={{ flex: 1, backgroundColor: config?.highlightColor || '#1C1C1E', borderRadius: 10, opacity: 0.16 }} />
            </View>
        </View>
    </View>
);

// --- QUIET LUX (old money / quiet luxury) ---
export const QuietLuxTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#FAF8F3' }]}>
        {/* Top hair-line rule */}
        <View style={{ position: 'absolute', top: 28, left: 28, right: 28, height: 0.5, backgroundColor: 'rgba(44,36,32,0.15)' }} />
        {/* Bottom hair-line rule */}
        <View style={{ position: 'absolute', bottom: 28, left: 28, right: 28, height: 0.5, backgroundColor: 'rgba(44,36,32,0.15)' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 40, paddingTop: 52 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={4} minimumFontScale={0.5} style={[styles.quietLuxTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={4} minimumFontScale={0.5} style={[styles.quietLuxTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            {/* Hair-line divider */}
            <View style={{ width: 30, height: 0.5, backgroundColor: config?.highlightColor || 'rgba(44,36,32,0.25)', marginVertical: 26 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.quietLuxBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.quietLuxBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

// --- DARK ROMANCE (moody / editorial gothic) ---
export const DarkRomanceTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient
        colors={[config?.bgColor || '#1C0A12', '#2E1420', '#18090F']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
    >
        {/* Warm candlelight glow from below */}
        <View style={{ position: 'absolute', bottom: -30, left: '15%', right: '15%', height: 100, borderRadius: 50, backgroundColor: 'rgba(200,120,40,0.09)' }} />
        {/* Thin gold frame inset */}
        <View style={{ position: 'absolute', top: 14, left: 14, right: 14, bottom: 14, borderWidth: 0.5, borderColor: (config?.highlightColor || '#C8A56A') + '55', borderRadius: 10 }} />
        {/* Top flourish */}
        <Text style={{ position: 'absolute', top: 24, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: (config?.highlightColor || '#C8A56A') + '99', letterSpacing: 6 }}>— ✦ —</Text>
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 36, paddingTop: 54 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.darkRomanceTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.darkRomanceTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            {/* Gold rule */}
            <View style={{ width: 60, height: 1, backgroundColor: config?.highlightColor || '#C8A56A', marginVertical: 22, opacity: 0.55 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.darkRomanceBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.darkRomanceBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- CHROME (Y2K metallic) ---
export const ChromeTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient
        colors={[config?.bgColor || '#A8B4C0', '#CDD4DE', '#B4BDD0', '#8A96AA', '#C8D0DC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
    >
        {/* Metallic sheen overlay */}
        <LinearGradient
            colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.22)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
        />
        {/* Chrome highlight stripe */}
        <View style={{ position: 'absolute', top: '36%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.55)' }} />
        <View style={{ position: 'absolute', top: '64%', left: 0, right: 0, height: 0.5, backgroundColor: 'rgba(255,255,255,0.3)' }} />
        {/* Sparkle accents */}
        <Text style={{ position: 'absolute', top: 20, right: 22, fontSize: 18, color: 'rgba(255,255,255,0.85)' }}>✦</Text>
        <Text style={{ position: 'absolute', bottom: 22, left: 22, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>✦</Text>
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 28 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.chromeTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.chromeTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}
            <View style={{ width: 60, height: 2, backgroundColor: 'rgba(255,255,255,0.7)', marginVertical: 20, borderRadius: 1 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.chromeBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.chromeBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- PASTEL (pink/lavender gradient — top lifestyle trend) ---
export const PastelTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#F9A8D4', config?.highlightColor || '#C4B5FD', '#93C5FD']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {/* Soft blur orbs */}
        <View style={{ position: 'absolute', top: -60, left: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.25)' }} />
        <View style={{ position: 'absolute', bottom: -40, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 28 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.pastelTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.pastelTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            <View style={{ width: 50, height: 2, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 1, marginVertical: 18 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.pastelBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.pastelBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- SAGE (earthy wellness aesthetic) ---
export const SageTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#3D5A47' }]}>
        {/* Decorative arch at top */}
        <View style={{ position: 'absolute', top: -60, left: '10%', right: '10%', height: 120, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.05)' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 30 }]}>
            <Text style={{ color: config?.highlightColor || '#A8C5A0', fontSize: 10, letterSpacing: 4, marginBottom: 24, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' }}>✦  REFLECT  ✦</Text>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.sageTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.sageTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            <View style={{ width: 30, height: 1, backgroundColor: config?.highlightColor || '#A8C5A0', marginVertical: 20, opacity: 0.7 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.sageBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.sageBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

// --- FROSTED (glassmorphism — popular in tech/startup content) ---
export const FrostedTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <LinearGradient colors={[config?.bgColor || '#0A1628', '#111D36', '#0D1B2A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {/* Blurred glow orbs behind glass */}
        <View style={{ position: 'absolute', top: -30, right: -30, width: 200, height: 200, borderRadius: 100, backgroundColor: (config?.highlightColor || '#818CF8') + '30' }} />
        <View style={{ position: 'absolute', bottom: -20, left: -20, width: 150, height: 150, borderRadius: 75, backgroundColor: (config?.highlightColor || '#818CF8') + '20' }} />
        {/* Frosted glass panel */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 20, bottom: 20, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} />
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 36 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: config?.highlightColor || '#818CF8' }} />
                <Text style={{ color: config?.highlightColor || '#818CF8', fontSize: 11, letterSpacing: 2, fontWeight: '600' }}>INSIGHT</Text>
            </View>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.frostedTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.frostedTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title}</Text>}
            <View style={{ width: 40, height: 1, backgroundColor: config?.highlightColor || '#818CF8', marginVertical: 20, opacity: 0.6 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.frostedBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.frostedBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </LinearGradient>
);

// --- Y2K (neobrutalist hot pink — Gen Z/entertainment trending) ---
export const Y2KTemplate = ({ data, index, total, config, layout, titleGesture, titleAnimatedStyle, bodyGesture, bodyAnimatedStyle }: TemplateProps) => (
    <View style={[styles.card, { backgroundColor: config?.bgColor || '#FF2D78', borderRadius: 0 }]}>
        {/* Chunky border inset */}
        <View style={{ position: 'absolute', top: 14, left: 14, right: 14, bottom: 14, borderWidth: 3, borderColor: '#000' }} />
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, backgroundColor: '#000' }} />
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 8, backgroundColor: '#000' }} />
        {/* Star accents */}
        <Text style={{ position: 'absolute', top: 18, right: 24, fontSize: 22, color: config?.highlightColor || '#ADFF2F' }}>★</Text>
        <Text style={{ position: 'absolute', bottom: 18, left: 24, fontSize: 14, color: config?.highlightColor || '#ADFF2F' }}>★</Text>
        <View style={[styles.contentContainer, getAlignmentStyle(layout), { padding: layout?.padding ?? 24, paddingTop: 40 }]}>
            {titleGesture ? (
                <GestureDetector gesture={titleGesture}>
                    <AnimatedView style={[titleAnimatedStyle]}>
                        <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.y2kTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>
                    </AnimatedView>
                </GestureDetector>
            ) : <Text adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.5} style={[styles.y2kTitle, config?.textColor ? { color: config.textColor } : {}, getTitleFontStyle(config), getTextAlign(layout)]}>{data.title.toUpperCase()}</Text>}
            <View style={{ width: 60, height: 5, backgroundColor: config?.highlightColor || '#ADFF2F', marginVertical: 14 }} />
            {bodyGesture ? (
                <GestureDetector gesture={bodyGesture}>
                    <AnimatedView style={[bodyAnimatedStyle]}>
                        <RenderStyledText style={[styles.y2kBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />
                    </AnimatedView>
                </GestureDetector>
            ) : <RenderStyledText style={[styles.y2kBody, config?.textColor ? { color: config.textColor } : {}, getBodyFontStyle(config), getTextAlign(layout)]} text={data.body} />}
        </View>
    </View>
);

// --- REGISTRY ---
export const TEMPLATES: Record<string, React.FC<TemplateProps>> = {
    'minimal': MinimalTemplate,
    'bold': BoldTemplate,
    'classic': ClassicTemplate,
    'frame': FrameTemplate,
    'modern': ModernTemplate,
    'vintage': VintageTemplate,
    'neon': NeonTemplate,
    'editorial': EditorialTemplate,
    'paper': PaperTemplate,
    'lines': LinesTemplate,
    'waves': WavesTemplate,
    'geometric': GeometricTemplate,
    'brutal': BrutalTemplate,
    'lux': LuxTemplate,
    'tech': TechTemplate,
    'sunrise': SunriseTemplate,
    'grid': GridTemplate,
    'noir': NoirTemplate,
    'content': ContentTemplate,
    'tweet': TweetTemplate,
    'notification': NotificationTemplate,
    'chat': ChatTemplate,
    'polaroid': PolaroidTemplate,
    'reminder': ReminderTemplate,
    'aura': AuraTemplate,
    'bento': BentoTemplate,
    'quietlux': QuietLuxTemplate,
    'darkromance': DarkRomanceTemplate,
    'chrome': ChromeTemplate,
    'pastel': PastelTemplate,
    'sage': SageTemplate,
    'frosted': FrostedTemplate,
    'y2k': Y2KTemplate,
};


