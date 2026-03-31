import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './authService';
import { SlideData } from '../src/types';

export interface TopicHistoryItem {
    id: string;
    title: string;
    type: 'carousel' | 'script' | 'linkedin' | 'expert-reel';
    slides?: SlideData[];
    postText?: string;
    createdAt: number;
    previewText?: string;
    language?: string;
}

export const getStorageKey = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    return userId ? `user_history_topics_${userId}` : 'user_history_topics_anonymous';
};

export const saveTopic = async (topic: TopicHistoryItem) => {
    try {
        const key = await getStorageKey();
        const stored = await AsyncStorage.getItem(key);
        let history: TopicHistoryItem[] = stored ? JSON.parse(stored) : [];

        // Check if exists
        const existingIndex = history.findIndex(t => t.id === topic.id);

        if (existingIndex >= 0) {
            // Update existing and move to top
            history.splice(existingIndex, 1);
            history.unshift(topic);
        } else {
            // Add new to top
            history.unshift(topic);

            // Limit history size
            if (history.length > 50) {
                history.pop();
            }
        }

        await AsyncStorage.setItem(key, JSON.stringify(history));
        return history;
    } catch (error) {
        console.error("Failed to save topic:", error);
        return [];
    }
};

export const getTopics = async (): Promise<TopicHistoryItem[]> => {
    try {
        const key = await getStorageKey();
        const stored = await AsyncStorage.getItem(key);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error("Failed to load topics:", error);
        return [];
    }
};

export const getTopicById = async (id: string): Promise<TopicHistoryItem | null> => {
    try {
        const topics = await getTopics();
        return topics.find(t => t.id === id) || null;
    } catch (error) {
        return null;
    }
};

export const deleteTopic = async (id: string) => {
    try {
        const key = await getStorageKey();
        const stored = await AsyncStorage.getItem(key);
        if (!stored) return;

        let history: TopicHistoryItem[] = JSON.parse(stored);
        history = history.filter(t => t.id !== id);

        await AsyncStorage.setItem(key, JSON.stringify(history));
        return history;
    } catch (error) {
        console.error("Failed to delete topic:", error);
    }
};
