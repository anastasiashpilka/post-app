import { Ionicons } from '@expo/vector-icons';
import { DrawerContentScrollView, DrawerContentComponentProps } from '@react-navigation/drawer';
import { DrawerActions } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, GestureResponderEvent, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { logout } from '../services/authService';
import { deleteTopic, getTopics, TopicHistoryItem } from '../services/storageService';
import SettingsModal from './SettingsModal';

export default function CustomDrawerContent(props: DrawerContentComponentProps) {
    const { user } = useAuth();
    const { colors } = useTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [showSettings, setShowSettings] = useState(false);
    const [topics, setTopics] = useState<TopicHistoryItem[]>([]);

    // Determine which topic is currently open
    const currentRoute = props.state?.routes?.[props.state?.index];
    const activeTopicId: string | undefined = (currentRoute?.params as Record<string, any> | undefined)?.topicId;

    useEffect(() => {
        if (user) {
            loadTopics();
        } else {
            setTopics([]);
        }
    }, [user, props.state]);

    const loadTopics = async () => {
        const data = await getTopics();
        setTopics(data);
    };

    const handleDelete = async (e: GestureResponderEvent, id: string) => {
        e.stopPropagation();
        Alert.alert(
            'Delete Topic',
            'Are you sure you want to delete this draft?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteTopic(id);
                        loadTopics();
                    },
                },
            ],
        );
    };

    const displayName = user?.user_metadata?.full_name || user?.email || 'User';
    const userInitials =
        typeof displayName === 'string'
            ? displayName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()
            : 'U';

    const handleLogout = async () => {
        await logout();
        setShowSettings(false);
        router.replace('/');
    };

    return (
        <View style={[{ flex: 1 }, { backgroundColor: colors.background }]}>
            <DrawerContentScrollView
                {...props}
                contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
            >
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.contentIdeasContainer}>
                        <Ionicons name="bulb-outline" size={20} color={colors.primary} />
                        <Text style={[styles.contentIdeasText, { color: colors.text }]}>Content ideas</Text>
                    </View>
                </View>

                {/* Topics section */}
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Your topics</Text>
                    <TouchableOpacity
                        onPress={() => {
                            Haptics.selectionAsync();
                            router.push({ pathname: '/(main)', params: { newSession: Date.now().toString() } });
                            props.navigation.dispatch(DrawerActions.closeDrawer());
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="New topic"
                        accessibilityHint="Create a new carousel post"
                    >
                        <Ionicons name="add" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* Topic list */}
                {topics.length === 0 ? (
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                        No history yet. Tap + to create your first draft.
                    </Text>
                ) : (
                    topics.map((topic) => (
                        <TouchableOpacity
                            key={topic.id}
                            style={[
                                styles.topicItem,
                                {
                                    backgroundColor: topic.id === activeTopicId
                                        ? (colors.primarySubtle || (colors.primary + '18'))
                                        : colors.surface,
                                    borderLeftWidth: topic.id === activeTopicId ? 2 : 0,
                                    borderLeftColor: colors.primary,
                                }
                            ]}
                            onPress={() => {
                                Haptics.selectionAsync();
                                router.push({ pathname: '/(main)', params: { topicId: topic.id } });
                                props.navigation.dispatch(DrawerActions.closeDrawer());
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`Open topic: ${topic.title}`}
                        >
                            <Text numberOfLines={1} style={[styles.topicItemText, {
                                color: topic.id === activeTopicId ? colors.primary : colors.text,
                                fontWeight: topic.id === activeTopicId ? '600' : '400',
                            }]}>{topic.title}</Text>
                            <TouchableOpacity
                                onPress={(e) => handleDelete(e, topic.id)}
                                style={styles.deleteButton}
                                accessibilityRole="button"
                                accessibilityLabel={`Delete topic: ${topic.title}`}
                            >
                                <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </TouchableOpacity>
                    ))
                )}

                <View style={styles.spacer} />
            </DrawerContentScrollView>

            {/* Footer profile */}
            <View style={[
                styles.footer,
                { paddingBottom: insets.bottom + 20, backgroundColor: colors.background, borderTopColor: colors.border },
            ]}>
                <TouchableOpacity
                    style={styles.userContainer}
                    onPress={() => setShowSettings(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Open account settings"
                >
                    <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                        <Text style={styles.avatarText}>{userInitials}</Text>
                    </View>
                    <Text style={[styles.userName, { color: colors.text }]}>
                        {user?.user_metadata?.full_name || user?.email || 'User'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        router.push({ pathname: '/(main)', params: { newSession: Date.now().toString() } });
                        props.navigation.dispatch(DrawerActions.closeDrawer());
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="New post"
                    accessibilityHint="Start creating a new carousel post"
                >
                    <Ionicons name="add" size={24} color="#FFF" />
                </TouchableOpacity>
            </View>

            <SettingsModal
                visible={showSettings}
                onClose={() => setShowSettings(false)}
                user={user}
                onLogout={handleLogout}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingTop: 60,
        paddingHorizontal: 16,
    },
    header: {
        marginBottom: 24,
    },
    contentIdeasContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 6,
    },
    contentIdeasText: {
        fontSize: 17,
        fontWeight: '700',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 16,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    topicItem: {
        paddingVertical: 12,
        paddingHorizontal: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: 10,
        marginBottom: 4,
    },
    topicItemText: {
        fontSize: 15,
        fontWeight: '400',
        flex: 1,
        marginRight: 10,
    },
    deleteButton: {
        padding: 8,
    },
    emptyText: {
        marginTop: 10,
        fontStyle: 'italic',
        fontSize: 14,
    },
    spacer: {
        flex: 1,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderTopWidth: 1,
        paddingTop: 16,
    },
    userContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 4,
    },
    avatar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '700',
    },
    userName: {
        fontSize: 15,
        fontWeight: '500',
    },
    fab: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: 'center',
        alignItems: 'center',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
});
