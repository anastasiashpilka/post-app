import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef } from 'react';
import {
    Animated,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import ReAnimated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../contexts/ThemeContext';

interface ExportSheetProps {
    visible: boolean;
    onClose: () => void;
    onSaveToPhotos: () => void;
    slideCount: number;
}

const CARD_COLORS = [
    'rgba(234,179,8,0.90)',
    'rgba(234,179,8,0.70)',
    'rgba(234,179,8,0.50)',
    'rgba(234,179,8,0.35)',
    'rgba(234,179,8,0.22)',
];

export default function ExportSheet({ visible, onClose, onSaveToPhotos, slideCount }: ExportSheetProps) {
    const { colors } = useTheme();

    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const sheetY = useRef(new Animated.Value(560)).current;
    // dragYReanimated drives the live swipe on the UI thread
    const dragYReanimated = useSharedValue(0);
    // sheetY drives spring entrance/exit (RN Animated); dragYReanimated drives live swipe (Reanimated wrapper View)
    const cardScales = useRef(CARD_COLORS.map(() => new Animated.Value(0.72))).current;
    const cardOpacities = useRef(CARD_COLORS.map(() => new Animated.Value(0))).current;
    const btnScale = useRef(new Animated.Value(0.94)).current;
    const btnOpacity = useRef(new Animated.Value(0)).current;

    // Stable ref so gesture callbacks always call the latest onClose.
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const callOnClose = useCallback(() => { onCloseRef.current(); }, []);

    /* ─────────────────────────────────────────────────────────────────────────
     * SWIPE-TO-DISMISS — handle zone (Gesture.Pan() on UI thread)
     *
     *   Move   tracks finger 1:1 downward via dragYReanimated
     *   Release  dy > 80px or vy > 500px/s → velocity-proportional exit (80–300ms)
     *            → onClose() after animation completes
     *          below threshold → spring snap-back  damping 30, stiffness 400
     * ───────────────────────────────────────────────────────────────────────── */
    const swipePan = Gesture.Pan()
        .activeOffsetY(8)
        .failOffsetY(-8)
        .onUpdate((e) => {
            'worklet';
            dragYReanimated.value = Math.max(0, e.translationY);
        })
        .onEnd((e) => {
            'worklet';
            const drag = Math.max(0, e.translationY);
            if (drag > 80 || e.velocityY > 500) {
                const exitVelocity = Math.max(Math.abs(e.velocityY) / 1000, 0.5);
                const exitDuration = Math.max(80, Math.min(300, (560 - drag) / exitVelocity));
                dragYReanimated.value = 0;
                runOnJS(() => {
                    sheetY.setValue(drag);
                    Animated.parallel([
                        Animated.timing(backdropOpacity, { toValue: 0, duration: exitDuration, useNativeDriver: true }),
                        Animated.timing(sheetY, { toValue: 560, duration: exitDuration, useNativeDriver: true }),
                    ]).start(({ finished }) => { if (finished) callOnClose(); });
                })();
            } else {
                dragYReanimated.value = withSpring(0, { damping: 30, stiffness: 400 });
            }
        });

    const dragAnimStyle = useAnimatedStyle(() => {
        'worklet';
        return { transform: [{ translateY: dragYReanimated.value }] };
    });

    const [isRendered, setIsRendered] = React.useState(false);

    useEffect(() => {
        if (visible) {
            setIsRendered(true);

            sheetY.setValue(560);
            backdropOpacity.setValue(0);
            dragYReanimated.value = 0;
            cardScales.forEach(s => s.setValue(0.72));
            cardOpacities.forEach(o => o.setValue(0));
            btnScale.setValue(0.94);
            btnOpacity.setValue(0);

            Animated.parallel([
                Animated.timing(backdropOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.spring(sheetY, { toValue: 0, damping: 32, stiffness: 380, mass: 1, useNativeDriver: true }),
            ]).start();

            const cardAnims = CARD_COLORS.map((_, i) =>
                Animated.parallel([
                    Animated.spring(cardScales[i], {
                        toValue: 1,
                        damping: 18,
                        stiffness: 220,
                        delay: 80 + i * 55,
                        useNativeDriver: true,
                    }),
                    Animated.timing(cardOpacities[i], {
                        toValue: 1,
                        duration: 180,
                        delay: 80 + i * 55,
                        useNativeDriver: true,
                    }),
                ])
            );
            Animated.stagger(0, cardAnims).start();

            Animated.parallel([
                Animated.spring(btnScale, { toValue: 1, damping: 18, stiffness: 200, delay: 240, useNativeDriver: true }),
                Animated.timing(btnOpacity, { toValue: 1, duration: 200, delay: 240, useNativeDriver: true }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(backdropOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
                Animated.timing(sheetY, { toValue: 560, duration: 220, useNativeDriver: true }),
            ]).start(() => setIsRendered(false));
        }
    }, [visible]);

    const handleSave = () => {
        onClose();
        setTimeout(onSaveToPhotos, 300);
    };

    return (
        <Modal visible={isRendered} transparent animationType="none" statusBarTranslucent>
            {/* Backdrop */}
            <Animated.View
                style={[StyleSheet.absoluteFillObject, styles.backdrop, { opacity: backdropOpacity }]}
                pointerEvents="none"
            />
            <TouchableOpacity
                style={StyleSheet.absoluteFillObject}
                activeOpacity={1}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close export sheet"
            />

            {/* Sheet — outer RN Animated.View handles spring entrance/exit, inner ReAnimated.View handles drag offset */}
            <Animated.View
                style={[
                    styles.sheet,
                    {
                        backgroundColor: colors.surfaceElevated,
                        transform: [{ translateY: sheetY }],
                        borderColor: colors.border,
                    },
                ]}
            >
                <ReAnimated.View style={dragAnimStyle}>
                {/* Handle zone — swipe here to dismiss */}
                <GestureDetector gesture={swipePan}>
                    <View style={styles.handleZone}>
                        <View style={[styles.handle, { backgroundColor: colors.border }]} />
                    </View>
                </GestureDetector>

                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={[styles.headline, { color: colors.text }]}>
                            Ready to Publish
                        </Text>
                        <Text style={[styles.subline, { color: colors.textMuted }]}>
                            {slideCount} slide{slideCount !== 1 ? 's' : ''} · PNG · High quality
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={onClose}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={[styles.closeBtn, { backgroundColor: colors.surface }]}
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                    >
                        <Ionicons name="close" size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                </View>

                {/* Stacked slide preview */}
                <View style={styles.previewArea}>
                    {CARD_COLORS.slice(0, Math.min(slideCount, CARD_COLORS.length)).map((color, i) => {
                        const reverseI = Math.min(slideCount, CARD_COLORS.length) - 1 - i;
                        const offset = reverseI * 5;
                        const rotate = (reverseI - 2) * 1.8;
                        return (
                            <Animated.View
                                key={i}
                                style={[
                                    styles.previewCard,
                                    {
                                        backgroundColor: color,
                                        position: 'absolute',
                                        transform: [
                                            { translateX: offset },
                                            { rotate: `${rotate}deg` },
                                            { scale: cardScales[reverseI] },
                                        ],
                                        opacity: cardOpacities[reverseI],
                                        zIndex: i,
                                    },
                                ]}
                            />
                        );
                    })}
                    <View style={[styles.slideBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Text style={[styles.slideBadgeText, { color: colors.action }]}>
                            ×{slideCount}
                        </Text>
                    </View>
                </View>

                {/* Save to Photos */}
                <Animated.View style={{ transform: [{ scale: btnScale }], opacity: btnOpacity }}>
                    <TouchableOpacity
                        style={[styles.primaryButton, { backgroundColor: colors.action }]}
                        onPress={handleSave}
                        activeOpacity={0.82}
                        accessibilityRole="button"
                        accessibilityLabel={`Save all ${slideCount} slides to Photos`}
                    >
                        <View style={styles.btnIconWrap}>
                            <Ionicons name="images" size={20} color="#161433" />
                        </View>
                        <View style={styles.btnContent}>
                            <Text style={styles.primaryBtnLabel}>Save to Photos</Text>
                            <Text style={styles.primaryBtnSub}>
                                All {slideCount} slides saved to Camera Roll
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={15} color="rgba(22,20,51,0.45)" />
                    </TouchableOpacity>
                </Animated.View>

                {/* Cancel */}
                <TouchableOpacity
                    style={[styles.cancelBtn, { borderColor: colors.border }]}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel"
                >
                    <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>

                <View style={{ height: Platform.OS === 'ios' ? 8 : 0 }} />
                </ReAnimated.View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        backgroundColor: 'rgba(22, 20, 51, 0.82)',
    },
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderWidth: 1,
        borderBottomWidth: 0,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.28,
        shadowRadius: 20,
        elevation: 24,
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 28,
    },
    headline: {
        fontSize: 22,
        fontWeight: '700',
        letterSpacing: -0.4,
    },
    subline: {
        fontSize: 12,
        marginTop: 3,
        letterSpacing: 0.1,
    },
    closeBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewArea: {
        height: 80,
        marginBottom: 32,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    previewCard: {
        width: 54,
        height: 72,
        borderRadius: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
        elevation: 4,
    },
    slideBadge: {
        position: 'absolute',
        right: '22%',
        bottom: 0,
        borderRadius: 10,
        borderWidth: 1,
        paddingHorizontal: 8,
        paddingVertical: 3,
        zIndex: 20,
    },
    slideBadgeText: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderRadius: 16,
        paddingVertical: 16,
        paddingHorizontal: 18,
        marginBottom: 16,
    },
    btnIconWrap: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(22,20,51,0.14)',
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
    },
    btnContent: {
        flex: 1,
    },
    primaryBtnLabel: {
        fontSize: 15,
        fontWeight: '700',
        color: '#161433',
        letterSpacing: -0.2,
    },
    primaryBtnSub: {
        fontSize: 11,
        color: 'rgba(22,20,51,0.55)',
        marginTop: 2,
    },
    cancelBtn: {
        alignItems: 'center',
        paddingVertical: 13,
        borderRadius: 14,
        borderWidth: 1.5,
        marginTop: 4,
    },
    cancelText: {
        fontSize: 15,
        fontWeight: '500',
    },
});
