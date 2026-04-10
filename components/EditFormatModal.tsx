import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Animated, Dimensions, Easing, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ReAnimated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';

interface EditFormatModalProps {
    visible: boolean;
    onClose: () => void;
    language: string;
    setLanguage: (lang: string) => void;
    slideCount: number;
    setSlideCount: (count: number) => void;
    onOpenStyle: () => void;
    isProcessing?: boolean;
    processingMessage?: string;
}

export default function EditFormatModal({
    visible,
    onClose,
    language,
    setLanguage,
    slideCount,
    setSlideCount,
    onOpenStyle,
    isProcessing = false,
    processingMessage = "Processing..."
}: EditFormatModalProps) {
    const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

    const [showLanguageOptions, setShowLanguageOptions] = React.useState(false);
    const spinAnim = React.useRef(new Animated.Value(0)).current;

    // Spinner animation (separate from sheet open/close)
    React.useEffect(() => {
        if (isProcessing) {
            Animated.loop(
                Animated.timing(spinAnim, {
                    toValue: 1,
                    duration: 900,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ).start();
        } else {
            spinAnim.setValue(0);
        }
    }, [isProcessing]);

    const spin = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });


    const languages = [
        'English',
        'Ukrainian',
        'Spanish',
        'French',
        'German',
        'Italian',
        'Portuguese',
        'Polish'
    ];

    if (showLanguageOptions) {
        return (
            <Modal
                visible={visible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowLanguageOptions(false)}
            >
                <View style={styles.overlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.header}>
                            <TouchableOpacity onPress={() => setShowLanguageOptions(false)}>
                                <Ionicons name="arrow-back" size={24} color="#000" />
                            </TouchableOpacity>
                            <Text style={styles.title}>Select Language</Text>
                            <View style={{ width: 24 }} />
                        </View>
                        <View style={styles.content}>
                            {languages.map((lang) => (
                                <TouchableOpacity
                                    key={lang}
                                    style={styles.row}
                                    onPress={() => {
                                        setLanguage(lang);
                                        setShowLanguageOptions(false);
                                    }}
                                >
                                    <Text style={styles.label}>{lang}</Text>
                                    {language === lang && <Ionicons name="checkmark" size={24} color="#0F766E" />}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            </Modal>
        );
    }

    return (
        <Modal
            visible={isRendered}
            transparent={true}
            animationType="none"
            onRequestClose={onClose}
        >
            <View style={styles.fullscreenContainer}>
                {/* Backdrop */}
                <ReAnimated.View style={[styles.backdrop, backdropStyle]}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
                </ReAnimated.View>

                {/* Sheet */}
                <ReAnimated.View
                    style={[styles.sheetContainer, sheetStyle]}
                >
                    {/* Handle zone — swipe here to dismiss */}
                    <GestureDetector gesture={dismissGesture}>
                        <View style={styles.handleZone} />
                    </GestureDetector>
                    <View style={styles.modalContainer}>
                        <View style={styles.header}>
                            <TouchableOpacity onPress={onClose}>
                                <Text style={styles.cancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <Text style={styles.title}>Edit format</Text>
                            <TouchableOpacity onPress={onClose}>
                                <Ionicons name="checkmark" size={24} color="#0F766E" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.content}>
                            {/* Language */}
                            <TouchableOpacity style={styles.row} onPress={() => setShowLanguageOptions(true)} disabled={isProcessing}>
                                <View>
                                    <Text style={styles.label}>Language</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Text style={{ fontSize: 15, color: '#4B5563' }}>{language}</Text>
                                    </View>
                                </View>
                                {isProcessing ? (
                                    <ActivityIndicator size="small" color="#0F766E" />
                                ) : (
                                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                                )}
                            </TouchableOpacity>

                            {/* Slides Count */}
                            <View style={[styles.row, { borderBottomWidth: 0 }]}>
                                <Text style={styles.label}>Slides count</Text>
                                <View style={styles.counterContainer}>
                                    <TouchableOpacity
                                        style={styles.counterButton}
                                        onPress={() => setSlideCount(Math.max(1, slideCount - 1))}
                                    >
                                        <Ionicons name="remove" size={20} color="#374151" />
                                    </TouchableOpacity>
                                    <Text style={styles.counterValue}>{slideCount} slides</Text>
                                    <TouchableOpacity
                                        style={styles.counterButton}
                                        onPress={() => setSlideCount(slideCount + 1)}
                                    >
                                        <Ionicons name="add" size={20} color="#374151" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Loading overlay shown while translation/generation is running */}
                    {isProcessing && (
                        <View style={styles.loadingOverlay}>
                            <Animated.View style={{ transform: [{ rotate: spin }] }}>
                                <Ionicons name="sync-outline" size={36} color="#0F766E" />
                            </Animated.View>
                            <Text style={styles.loadingText}>{processingMessage}</Text>
                        </View>
                    )}
                </ReAnimated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    fullscreenContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: SHEET_BACKDROP_COLOR,
    },
    handleZone: {
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 6,
    },
    sheetContainer: {
        width: '100%',
        backgroundColor: 'transparent',
    },
    // Keep original names for internal components to minimize diff noise if possible, or redefine:
    overlay: { // Used by nested Language modal 
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        width: '100%',
        paddingBottom: 40,
        overflow: 'hidden', // Added to clip loading overlay
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    cancelText: {
        fontSize: 16,
        color: '#6B7280',
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1F2937',
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 4,
    },
    value: {
        fontSize: 14,
        color: '#6B7280',
    },
    subLabel: {
        fontSize: 14,
        color: '#9CA3AF',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0C6058', // Indigo
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    badgeText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 12,
    },
    counterContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        padding: 4,
    },
    counterButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
        backgroundColor: '#FFFFFF',
    },
    counterValue: {
        marginHorizontal: 12,
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
    },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 14,
        zIndex: 10,
    },
    loadingText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#374151',
    },
});
