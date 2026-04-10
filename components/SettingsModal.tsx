import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../contexts/ThemeContext';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';

interface SettingsModalProps {
    visible: boolean;
    onClose: () => void;
    user: any;
    onLogout: () => void;
}

export default function SettingsModal({ visible, onClose, user, onLogout }: SettingsModalProps) {
    const { colors } = useTheme();
    const { isRendered, backdropStyle, sheetStyle, dismissGesture } = useSheetAnimation({ visible, onClose });

    return (
        <Modal visible={isRendered} transparent animationType="none" onRequestClose={onClose}>
            {/* Backdrop */}
            <Animated.View style={[StyleSheet.absoluteFillObject, styles.backdrop, backdropStyle]}>
                <TouchableOpacity style={StyleSheet.absoluteFillObject} onPress={onClose} activeOpacity={1} />
            </Animated.View>

            {/* Sheet */}
            <Animated.View
                style={[styles.sheet, { backgroundColor: colors.background }, sheetStyle]}
            >
                {/* Handle zone — swipe here to dismiss */}
                <GestureDetector gesture={dismissGesture}>
                    <View style={styles.handleZone}>
                        <View style={[styles.dragIndicator, { backgroundColor: colors.handle }]} />
                    </View>
                </GestureDetector>

                {/* Header */}
                <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
                    <View style={{ width: 60 }} />
                    <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
                    <TouchableOpacity onPress={onClose} style={styles.doneBtn} accessibilityRole="button" accessibilityLabel="Close settings">
                        <Text style={[styles.doneText, { color: colors.primary }]}>Done</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    {/* ── Account ── */}
                    <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Account</Text>
                    <View style={[styles.section, { backgroundColor: colors.surface }]}>
                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Name</Text>
                            </View>
                            <Text style={[styles.rowValue, { color: colors.textMuted }]}>{user?.user_metadata?.full_name || 'Guest'}</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="mail-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Email</Text>
                            </View>
                            <Text style={[styles.rowValue, { color: colors.textMuted }]} numberOfLines={1}>{user?.email || 'N/A'}</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="stats-chart-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>My context</Text>
                            </View>
                            <Text style={[styles.linkText, { color: colors.textMuted }]}>Set up</Text>
                        </TouchableOpacity>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Manage Account</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    {/* ── Subscription ── */}
                    <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Subscription</Text>
                    <View style={[styles.section, { backgroundColor: colors.surface }]}>
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="rocket-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Subscription</Text>
                            </View>
                            <Text style={[styles.rowValue, { color: colors.textMuted }]}>Inactive</Text>
                        </TouchableOpacity>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="star-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Upgrade</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* ── Legal ── */}
                    <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Legal</Text>
                    <View style={[styles.section, { backgroundColor: colors.surface }]}>
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Terms of Service</Text>
                            </View>
                        </TouchableOpacity>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Privacy Policy</Text>
                            </View>
                        </TouchableOpacity>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="code-slash-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Acknowledgments</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* ── Support ── */}
                    <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Support</Text>
                    <View style={[styles.section, { backgroundColor: colors.surface }]}>
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="chatbubble-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Support Center</Text>
                            </View>
                        </TouchableOpacity>
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 52 }]} />
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="bulb-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.rowLabel, { color: colors.text }]}>Feature Requests</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* ── Log out ── */}
                    <View style={[styles.section, { backgroundColor: colors.surface, marginTop: 32 }]}>
                        <TouchableOpacity style={styles.row} onPress={onLogout} accessibilityRole="button" accessibilityLabel="Log out">
                            <View style={styles.rowLeft}>
                                <Ionicons name="log-out-outline" size={20} color="#EF4444" />
                                <Text style={[styles.rowLabel, { color: '#EF4444' }]}>Log out</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    <View style={{ height: 48 }} />
                </ScrollView>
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
        top: 60,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
    },
    handleZone: {
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 6,
    },
    dragIndicator: {
        width: 36,
        height: 4,
        borderRadius: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    doneBtn: {
        width: 60,
        alignItems: 'flex-end',
    },
    doneText: {
        fontSize: 17,
        fontWeight: '600',
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingBottom: 40,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        marginBottom: 6,
        marginTop: 24,
        marginLeft: 4,
    },
    section: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        minHeight: 50,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    rowLabel: {
        fontSize: 16,
    },
    rowValue: {
        fontSize: 15,
        maxWidth: 160,
        textAlign: 'right',
    },
    linkText: {
        fontSize: 15,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
    },
});
