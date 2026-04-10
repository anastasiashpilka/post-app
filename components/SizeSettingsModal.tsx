import * as Haptics from 'expo-haptics';
import React from 'react';
import { Dimensions, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../contexts/ThemeContext';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';

const { width: SCREEN_W } = Dimensions.get('window');

interface SizeSettingsModalProps {
    visible: boolean;
    onClose: () => void;
    aspectRatio: number;
    setAspectRatio: (val: number) => void;
}

const SIZES = [
    { label: '4:5', sub: 'Carousel', ratio: 0.8 },
    { label: '9:16', sub: 'Stories', ratio: 0.5625 },
    { label: '1:1', sub: 'Square', ratio: 1.0 },
];

export default function SizeSettingsModal({
    visible,
    onClose,
    aspectRatio,
    setAspectRatio,
}: SizeSettingsModalProps) {
    const { colors } = useTheme();
    const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

    const handleSelect = (ratio: number) => {
        Haptics.selectionAsync();
        setAspectRatio(ratio);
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

                <Text style={[styles.title, { color: colors.text }]}>Slide Size</Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                    Content will scale proportionally
                </Text>

                <View style={styles.optionsRow}>
                    {SIZES.map((size) => {
                        const isActive = Math.abs(aspectRatio - size.ratio) < 0.001;
                        // Preview box: fixed width, height = width / ratio
                        const previewW = (SCREEN_W * 0.72 - 32) / 3 - 16;
                        const previewH = previewW / size.ratio;
                        const maxPreviewH = 90;
                        const finalPreviewH = Math.min(previewH, maxPreviewH);
                        const finalPreviewW = finalPreviewH * size.ratio;

                        return (
                            <TouchableOpacity
                                key={size.label}
                                onPress={() => handleSelect(size.ratio)}
                                style={[
                                    styles.optionCard,
                                    {
                                        backgroundColor: isActive ? colors.primaryDim : colors.background,
                                        borderColor: isActive ? colors.primary : colors.border,
                                    },
                                ]}
                                activeOpacity={0.75}
                            >
                                {/* Aspect ratio preview box */}
                                <View
                                    style={[
                                        styles.previewBox,
                                        {
                                            width: finalPreviewW,
                                            height: finalPreviewH,
                                            backgroundColor: isActive ? colors.primary : colors.textMuted,
                                            borderRadius: 4,
                                            opacity: isActive ? 0.85 : 0.35,
                                        },
                                    ]}
                                />
                                <Text style={[
                                    styles.optionLabel,
                                    { color: isActive ? colors.primary : colors.text },
                                ]}>
                                    {size.label}
                                </Text>
                                <Text style={[
                                    styles.optionSub,
                                    { color: isActive ? colors.primary : colors.textMuted },
                                ]}>
                                    {size.sub}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <TouchableOpacity
                    style={[styles.doneBtn, { backgroundColor: colors.primary }]}
                    onPress={onClose}
                    activeOpacity={0.85}
                >
                    <Text style={styles.doneBtnText}>Done</Text>
                </TouchableOpacity>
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
        paddingTop: 12,
        paddingHorizontal: 20,
        paddingBottom: 36,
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
    title: {
        fontSize: 17,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 13,
        textAlign: 'center',
        marginBottom: 24,
    },
    optionsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    optionCard: {
        flex: 1,
        borderRadius: 14,
        paddingVertical: 16,
        paddingHorizontal: 8,
        alignItems: 'center',
        borderWidth: 1.5,
        gap: 10,
    },
    previewBox: {},
    optionLabel: {
        fontSize: 16,
        fontWeight: '700',
    },
    optionSub: {
        fontSize: 11,
        fontWeight: '500',
    },
    doneBtn: {
        paddingVertical: 15,
        borderRadius: 14,
        alignItems: 'center',
    },
    doneBtnText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});
