import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../contexts/ThemeContext';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';

interface Platform {
    id: string;
    name: string;
    icon: string;
    color: string;
    specs: string;
    section: 'primary' | 'social';
}

const PLATFORMS: Platform[] = [
    { id: 'photos',    name: 'Save to Photos', icon: 'images-outline',      color: '#10B981', specs: 'PNG · All slides',             section: 'primary' },
    { id: 'share',     name: 'Share Sheet',    icon: 'share-social-outline', color: '#6366F1', specs: 'All slides · AirDrop, Mail…',  section: 'primary' },
    { id: 'instagram', name: 'Instagram',      icon: 'logo-instagram',       color: '#E1306C', specs: 'All slides · share directly',  section: 'social'  },
    { id: 'tiktok',    name: 'TikTok',         icon: 'logo-tiktok',          color: '#010101', specs: 'All slides · share directly',  section: 'social'  },
    { id: 'facebook',  name: 'Facebook',       icon: 'logo-facebook',        color: '#1877F2', specs: 'All slides · share directly',  section: 'social'  },
    { id: 'twitter',   name: 'X (Twitter)',    icon: 'logo-twitter',         color: '#000000', specs: 'All slides · share directly',  section: 'social'  },
    { id: 'linkedin',  name: 'LinkedIn',       icon: 'logo-linkedin',        color: '#0077B5', specs: 'All slides · share directly',  section: 'social'  },
    { id: 'whatsapp',  name: 'WhatsApp',       icon: 'logo-whatsapp',        color: '#25D366', specs: 'All slides · share directly',  section: 'social'  },
];

interface ExportOptionsModalProps {
    visible: boolean;
    onClose: () => void;
    onExportTo: (platform: string) => void;
    slideCount: number;
}

export default function ExportOptionsModal({ visible, onClose, onExportTo, slideCount }: ExportOptionsModalProps) {
    const { colors } = useTheme();
    const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

    if (!isRendered) return null;

    const primaryPlatforms = PLATFORMS.filter(p => p.section === 'primary');
    const socialPlatforms  = PLATFORMS.filter(p => p.section === 'social');

    const renderPlatform = (platform: Platform) => (
        <TouchableOpacity
            key={platform.id}
            style={[styles.item, { backgroundColor: colors.surface }]}
            onPress={() => {
                onClose();
                setTimeout(() => onExportTo(platform.id), 420);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Export to ${platform.name}`}
        >
            <View style={[styles.iconContainer, { backgroundColor: platform.color + '18' }]}>
                <Ionicons name={platform.icon as any} size={24} color={platform.color} />
            </View>
            <View style={styles.itemText}>
                <Text style={[styles.itemName, { color: colors.text }]}>{platform.name}</Text>
                <Text style={[styles.itemSpecs, { color: colors.textMuted }]}>{platform.specs}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <Modal visible={isRendered} transparent animationType="none">
            {/* Backdrop */}
            <Animated.View style={[StyleSheet.absoluteFillObject, styles.backdrop, backdropStyle]}>
                <TouchableOpacity style={{ flex: 1 }} onPress={onClose} activeOpacity={1} />
            </Animated.View>

            {/* Sheet */}
            <Animated.View
                style={[styles.container, { backgroundColor: colors.surfaceElevated }, sheetStyle]}
            >
                {/* Handle zone — swipe here to dismiss */}
                <GestureDetector gesture={dismissGesture}>
                    <View style={styles.handleZone}>
                        <View style={[styles.handle, { backgroundColor: colors.handle }]} />
                    </View>
                </GestureDetector>
                <View style={styles.header}>
                    <View>
                        <Text style={[styles.title, { color: colors.text }]}>Export</Text>
                        <Text style={[styles.headerSub, { color: colors.textMuted }]}>
                            {slideCount} slide{slideCount !== 1 ? 's' : ''} · PNG · High quality
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={onClose}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel="Close export options"
                    >
                        <Ionicons name="close" size={24} color={colors.textMuted} />
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                    <View style={styles.grid}>
                        {primaryPlatforms.map(renderPlatform)}
                    </View>
                    <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>SHARE TO APP</Text>
                    <View style={styles.grid}>
                        {socialPlatforms.map(renderPlatform)}
                    </View>
                </ScrollView>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        backgroundColor: SHEET_BACKDROP_COLOR,
    },
    container: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 44,
        maxHeight: '85%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.15,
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
    },
    headerSub: {
        fontSize: 12,
        marginTop: 2,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
        marginBottom: 8,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 16,
    },
    item: {
        width: '47.5%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 14,
        borderRadius: 14,
    },
    iconContainer: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
    },
    itemText: {
        flex: 1,
    },
    itemName: {
        fontSize: 13,
        fontWeight: '600',
    },
    itemSpecs: {
        fontSize: 11,
        marginTop: 1,
    },
});
