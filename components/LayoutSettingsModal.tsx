import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Modal, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../contexts/ThemeContext';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';

interface LayoutSettingsModalProps {
    visible: boolean;
    onClose: () => void;
    padding: number;
    setPadding: (val: number, applyToAll: boolean) => void;
    horizontalAlign: 'left' | 'center' | 'right';
    setHorizontalAlign: (val: 'left' | 'center' | 'right', applyToAll: boolean) => void;
    verticalAlign: 'top' | 'center' | 'bottom';
    setVerticalAlign: (val: 'top' | 'center' | 'bottom', applyToAll: boolean) => void;
    applyToAll: boolean;
    setApplyToAll: (val: boolean) => void;
}

const H_OPTIONS: { value: 'left' | 'center' | 'right'; icon: any }[] = [
    { value: 'left', icon: 'format-align-left' },
    { value: 'center', icon: 'format-align-center' },
    { value: 'right', icon: 'format-align-right' },
];
const V_OPTIONS: { value: 'top' | 'center' | 'bottom'; icon: any }[] = [
    { value: 'top', icon: 'format-vertical-align-top' },
    { value: 'center', icon: 'format-vertical-align-center' },
    { value: 'bottom', icon: 'format-vertical-align-bottom' },
];

export default function LayoutSettingsModal({
    visible,
    onClose,
    padding,
    setPadding,
    horizontalAlign,
    setHorizontalAlign,
    verticalAlign,
    setVerticalAlign,
    applyToAll,
    setApplyToAll,
}: LayoutSettingsModalProps) {
    const { colors } = useTheme();
    const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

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
                    <Text style={[styles.headerTitle, { color: colors.text }]}>Layout</Text>
                    <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={[styles.doneText, { color: colors.primary }]}>Done</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.body}>
                    {/* Padding */}
                    <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>PADDING</Text>
                    <View style={styles.stepperRow}>
                        <TouchableOpacity
                            style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                            onPress={() => { Haptics.selectionAsync(); setPadding(Math.max(0, padding - 4), applyToAll); }}
                            disabled={padding <= 0}
                        >
                            <Ionicons name="remove" size={18} color={padding <= 0 ? colors.textMuted : colors.text} />
                        </TouchableOpacity>
                        <Text style={[styles.stepperValue, { color: colors.primary }]}>{padding}px</Text>
                        <TouchableOpacity
                            style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                            onPress={() => { Haptics.selectionAsync(); setPadding(Math.min(60, padding + 4), applyToAll); }}
                            disabled={padding >= 60}
                        >
                            <Ionicons name="add" size={18} color={padding >= 60 ? colors.textMuted : colors.text} />
                        </TouchableOpacity>
                    </View>

                    {/* Alignment */}
                    <Text style={[styles.sectionLabel, { color: colors.textMuted, marginTop: 12 }]}>ALIGNMENT</Text>
                    <View style={styles.alignContainer}>
                        {/* Horizontal */}
                        <View style={styles.alignGroup}>
                            <Text style={[styles.alignLabel, { color: colors.textSecondary }]}>Horizontal</Text>
                            <View style={[styles.alignButtons, { backgroundColor: colors.background, borderColor: colors.border }]}>
                                {H_OPTIONS.map(({ value, icon }) => (
                                    <TouchableOpacity
                                        key={value}
                                        style={[styles.alignBtn, horizontalAlign === value && { backgroundColor: colors.primary }]}
                                        onPress={() => { Haptics.selectionAsync(); setHorizontalAlign(value, applyToAll); }}
                                    >
                                        <MaterialCommunityIcons
                                            name={icon}
                                            size={18}
                                            color={horizontalAlign === value ? '#FFF' : colors.textMuted}
                                        />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Vertical */}
                        <View style={styles.alignGroup}>
                            <Text style={[styles.alignLabel, { color: colors.textSecondary }]}>Vertical</Text>
                            <View style={[styles.alignButtons, { backgroundColor: colors.background, borderColor: colors.border }]}>
                                {V_OPTIONS.map(({ value, icon }) => (
                                    <TouchableOpacity
                                        key={value}
                                        style={[styles.alignBtn, verticalAlign === value && { backgroundColor: colors.primary }]}
                                        onPress={() => { Haptics.selectionAsync(); setVerticalAlign(value, applyToAll); }}
                                    >
                                        <MaterialCommunityIcons
                                            name={icon}
                                            size={18}
                                            color={verticalAlign === value ? '#FFF' : colors.textMuted}
                                        />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>

                    {/* Apply to all */}
                    <View style={[styles.applyRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                        <Text style={[styles.applyLabel, { color: colors.textSecondary }]}>Apply to all slides</Text>
                        <Switch
                            value={applyToAll}
                            onValueChange={setApplyToAll}
                            trackColor={{ false: colors.border, true: colors.primary }}
                            thumbColor="#FFFFFF"
                        />
                    </View>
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
    body: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    sectionLabel: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.1,
        textTransform: 'uppercase',
        marginBottom: 10,
    },
    stepperRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 4,
    },
    stepperBtn: {
        width: 40,
        height: 40,
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepperValue: {
        flex: 1,
        textAlign: 'center',
        fontSize: 15,
        fontWeight: '700',
    },
    alignContainer: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 20,
    },
    alignGroup: {
        flex: 1,
    },
    alignLabel: {
        fontSize: 12,
        fontWeight: '500',
        marginBottom: 8,
    },
    alignButtons: {
        flexDirection: 'row',
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
        padding: 3,
    },
    alignBtn: {
        flex: 1,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 7,
    },
    applyRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: StyleSheet.hairlineWidth,
    },
    applyLabel: {
        fontSize: 14,
        fontWeight: '500',
    },
});
