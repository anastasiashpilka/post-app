import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Alert, Dimensions, StyleSheet, Text, TextInput, View } from 'react-native';
import { TouchableWithoutFeedback } from 'react-native-gesture-handler';
import Animated, { runOnUI, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../contexts/ThemeContext';

const { width } = Dimensions.get('window');

interface ContentCardProps {
  value?: string;
  keyMessage?: string;
  quote?: string;
  onSave?: () => void;
  onSkip?: () => void;
  onChangeValue?: (text: string) => void;
  onChangeKeyMessage?: (text: string) => void;
  onChangeQuote?: (text: string) => void;
}

export default function ContentCard({
  value,
  keyMessage,
  quote = '"',
  onSave,
  onSkip,
  onChangeValue,
  onChangeKeyMessage,
  onChangeQuote,
}: ContentCardProps) {
  const { colors } = useTheme();

  const handleDiscard = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'Discard this post?',
      'Your generated content will be deleted. This cannot be undone.',
      [
        { text: 'Keep Editing', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            onSkip?.();
          },
        },
      ],
    );
  };

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave?.();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.content}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>HOOK</Text>
        <TextInput
          style={[styles.valueInput, { color: colors.text }]}
          value={value}
          onChangeText={onChangeValue}
          placeholder="The opening line that stops the scroll..."
          multiline
          scrollEnabled
          placeholderTextColor={colors.textMuted}
          autoFocus={true}
          autoCapitalize="sentences"
          accessibilityLabel="Hook or value text"
        />

        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>KEY MESSAGE</Text>
        <TextInput
          style={[styles.keyMessageInput, { color: colors.textSecondary }]}
          value={keyMessage}
          onChangeText={onChangeKeyMessage}
          placeholder="The one thing they should remember..."
          multiline
          scrollEnabled
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Key message text"
        />

        <View style={[styles.quoteContainer, { borderLeftColor: colors.primaryDim }]}>
          <Text style={[styles.quoteIcon, { color: colors.primaryDim }]}>"</Text>
          <Text style={[styles.quoteHint, { color: colors.textMuted }]}>Supporting quote</Text>
          <TextInput
            style={[styles.quoteInput, { color: colors.textSecondary }]}
            value={quote === '"' ? '' : quote}
            onChangeText={onChangeQuote}
            placeholder="Add a memorable quote or key insight..."
            multiline
            scrollEnabled
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Supporting quote"
            accessibilityHint="Optional — add a quote or insight to reinforce your message"
          />
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <AnimatedButton
          style={styles.discardButton}
          onPress={handleDiscard}
          accessibilityLabel="Discard post"
        >
          <Ionicons name="trash-outline" size={18} color="#fff" />
          <Text style={styles.discardButtonText}>Discard</Text>
        </AnimatedButton>

        <AnimatedButton
          style={{ ...styles.saveButton, backgroundColor: colors.success }}
          onPress={handleSave}
          accessibilityLabel="Save draft"
        >
          <Ionicons name="bookmark-outline" size={18} color="#fff" />
          <Text style={styles.saveButtonText}>Save Draft</Text>
        </AnimatedButton>
      </View>
    </View>
  );
}

// ─── Animated button ──────────────────────────────────────────────────────────

interface AnimatedButtonProps {
  onPress: () => void;
  style: object;
  children: React.ReactNode;
  accessibilityLabel?: string;
}

const AnimatedButton = ({ onPress, style, children, accessibilityLabel }: AnimatedButtonProps) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return { transform: [{ scale: scale.value }] };
  });

  const handlePressIn = () => runOnUI(() => {
    'worklet';
    scale.value = withSpring(0.95, { damping: 15, stiffness: 300 });
  })();

  const handlePressOut = () => runOnUI(() => {
    'worklet';
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  })();

  return (
    <TouchableWithoutFeedback
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[style, animatedStyle]}>
        {children}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  content: {
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  valueInput: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 20,
    minHeight: 40,
    maxHeight: 76,
    textAlignVertical: 'top',
  },
  keyMessageInput: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 20,
    minHeight: 60,
    maxHeight: 96,
    textAlignVertical: 'top',
  },
  quoteContainer: {
    paddingLeft: 14,
    borderLeftWidth: 3,
    borderRadius: 2,
  },
  quoteIcon: {
    fontSize: 32,
    fontWeight: '900',
    position: 'absolute',
    left: -8,
    top: -6,
  },
  quoteHint: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  quoteInput: {
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
    maxHeight: 110,
    textAlignVertical: 'top',
    paddingTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  discardButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6B7280',
    paddingVertical: 14,
    borderRadius: 50,
    gap: 8,
  },
  discardButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 50,
    gap: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
