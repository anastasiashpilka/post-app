import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle } from 'react-native-reanimated';
import { SlideData } from '../src/types/index';

export const REORDER_ROW_HEIGHT = 52;

export interface ReorderRowProps {
    slide: SlideData;
    index: number;
    totalSlides: number;
    draggingIndex: { value: number };
    dragY: { value: number };
    onMoveSlide: (from: number, to: number) => void;
    borderColor: string;
    textColor: string;
    textSecondary: string;
}

export function ReorderRow({
    slide, index, totalSlides, draggingIndex, dragY, onMoveSlide,
    borderColor, textColor, textSecondary,
}: ReorderRowProps) {
    const dragGesture = Gesture.Pan()
        .minDistance(0)
        .onStart(() => {
            'worklet';
            draggingIndex.value = index;
            dragY.value = 0;
        })
        .onUpdate((e: { translationY: number }) => {
            'worklet';
            dragY.value = e.translationY;
        })
        .onEnd(() => {
            'worklet';
            const delta = Math.round(dragY.value / REORDER_ROW_HEIGHT);
            const newIndex = Math.max(0, Math.min(totalSlides - 1, index + delta));
            draggingIndex.value = -1;
            dragY.value = 0;
            if (newIndex !== index) runOnJS(onMoveSlide)(index, newIndex);
        });

    const animatedStyle = useAnimatedStyle(() => {
        'worklet';
        const di = draggingIndex.value;
        if (di === index) {
            return { transform: [{ translateY: dragY.value }], zIndex: 100, opacity: 0.93 };
        }
        if (di !== -1) {
            const rawTo = di + Math.round(dragY.value / REORDER_ROW_HEIGHT);
            const to = Math.max(0, Math.min(totalSlides - 1, rawTo));
            if (di < index && index <= to) return { transform: [{ translateY: -REORDER_ROW_HEIGHT }], zIndex: 1, opacity: 1 };
            if (di > index && index >= to) return { transform: [{ translateY:  REORDER_ROW_HEIGHT }], zIndex: 1, opacity: 1 };
        }
        return { transform: [{ translateY: 0 }], zIndex: 1, opacity: 1 };
    });

    return (
        <Animated.View style={[styles.row, { borderBottomColor: borderColor }, animatedStyle]}>
            <Text style={[styles.rowNum, { color: textSecondary }]}>{index + 1}</Text>
            <Text style={[styles.rowTitle, { color: textColor }]} numberOfLines={1}>
                {slide.title || slide.body || 'Untitled slide'}
            </Text>
            <GestureDetector gesture={dragGesture}>
                <View
                    style={styles.dragHandle}
                    accessibilityRole="button"
                    accessibilityLabel={`Drag to reorder slide ${index + 1}`}
                >
                    <Ionicons name="reorder-three-outline" size={24} color={textSecondary} />
                </View>
            </GestureDetector>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        height: REORDER_ROW_HEIGHT,
        borderBottomWidth: StyleSheet.hairlineWidth,
        gap: 12,
        backgroundColor: 'transparent',
    },
    rowNum: {
        width: 24,
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
    },
    rowTitle: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
    },
    dragHandle: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
