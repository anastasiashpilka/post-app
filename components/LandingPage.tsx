import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../contexts/ThemeContext';
import { loginWithEmail, registerWithEmail, supabase } from '../services/authService';

/* ─────────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — Content Entrance
 *
 *    0ms   component mounts — all sections hidden/offset
 *  120ms   icon bounces in    scale 0.4 → 1.0, opacity 0 → 1
 *  300ms   title slides up    y +14 → 0,  opacity 0 → 1
 *  460ms   description fades  opacity 0 → 1
 *  620ms   auth card rises    y +28 → 0,  opacity 0 → 1
 * ───────────────────────────────────────────────────────────── */

const TIMING = {
    icon:        120,  // icon bounces in
    title:       300,  // title slides up
    description: 460,  // description fades in
    authCard:    620,  // auth card rises
};

const ICON = {
    initialScale: 0.4,   // compressed before appearing
    finalScale:   1.0,   // resting scale
    spring: { damping: 18, stiffness: 450, mass: 0.7 } as const,
};

const TITLE = {
    offsetY: 14,  // px below resting position before appearing
    spring:  { damping: 30, stiffness: 320 } as const,
};

const AUTH_CARD = {
    offsetY: 28,  // px below resting position before appearing
    spring:  { damping: 38, stiffness: 260 } as const,
};

WebBrowser.maybeCompleteAuthSession();

interface LandingPageProps {
    onGetStarted: () => void;
    onLogin: () => void;
    onContinueAsGuest?: () => void;
}

export default function LandingPage({ onGetStarted, onLogin, onContinueAsGuest }: LandingPageProps) {
    const { colors } = useTheme();

    const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('signup');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // ─── Entrance animation shared values ──────────────────────────────────
    const iconScale       = useSharedValue(ICON.initialScale);
    const iconOpacity     = useSharedValue(0);
    const titleY          = useSharedValue(TITLE.offsetY);
    const titleOpacity    = useSharedValue(0);
    const descOpacity     = useSharedValue(0);
    const authCardY       = useSharedValue(AUTH_CARD.offsetY);
    const authCardOpacity = useSharedValue(0);

    useEffect(() => {
        const timers: ReturnType<typeof setTimeout>[] = [];

        timers.push(setTimeout(() => {
            iconScale.value   = withSpring(ICON.finalScale, ICON.spring);
            iconOpacity.value = withTiming(1, { duration: 220 });
        }, TIMING.icon));

        timers.push(setTimeout(() => {
            titleY.value      = withSpring(0, TITLE.spring);
            titleOpacity.value = withTiming(1, { duration: 220 });
        }, TIMING.title));

        timers.push(setTimeout(() => {
            descOpacity.value = withTiming(1, { duration: 320 });
        }, TIMING.description));

        timers.push(setTimeout(() => {
            authCardY.value       = withSpring(0, AUTH_CARD.spring);
            authCardOpacity.value = withTiming(1, { duration: 280 });
        }, TIMING.authCard));

        return () => timers.forEach(clearTimeout);
    }, []);

    const iconAnimatedStyle = useAnimatedStyle(() => {
        'worklet';
        return {
            opacity:   iconOpacity.value,
            transform: [{ scale: iconScale.value }],
        };
    });

    const titleAnimatedStyle = useAnimatedStyle(() => {
        'worklet';
        return {
            opacity:   titleOpacity.value,
            transform: [{ translateY: titleY.value }],
        };
    });

    const descAnimatedStyle = useAnimatedStyle(() => {
        'worklet';
        return { opacity: descOpacity.value };
    });

    const authCardAnimatedStyle = useAnimatedStyle(() => {
        'worklet';
        return {
            opacity:   authCardOpacity.value,
            transform: [{ translateY: authCardY.value }],
        };
    });

    const [emailError, setEmailError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [nameError, setNameError] = useState('');

    const nameInputRef = useRef<{ focus: () => void } | null>(null);
    const emailInputRef = useRef<{ focus: () => void } | null>(null);
    const passwordInputRef = useRef<{ focus: () => void } | null>(null);

    const validateEmail = (value: string): boolean => {
        // RFC-5322 simplified — catches most invalid formats
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    };

    const handleForgotPassword = async () => {
        if (!email) {
            setEmailError('Enter your email address first');
            return;
        }
        if (!validateEmail(email)) {
            setEmailError('Invalid email format');
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email);
            if (error) throw error;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert(
                'Check your inbox',
                `We've sent a password reset link to ${email}. Check your email and follow the link.`,
                [{ text: 'Back to Login', onPress: () => setAuthMode('login') }],
            );
        } catch (error: unknown) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
            Alert.alert('Reset Failed', message);
        } finally {
            setLoading(false);
        }
    };

    const handleAuth = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Keyboard.dismiss();

        setEmailError('');
        setPasswordError('');
        setNameError('');

        let isValid = true;

        if (authMode === 'signup' && !name.trim()) {
            setNameError('Name is required');
            isValid = false;
        }

        if (!email) {
            setEmailError('Email is required');
            isValid = false;
        } else if (!validateEmail(email)) {
            setEmailError('Invalid email format');
            isValid = false;
        }

        if (!password) {
            setPasswordError('Password is required');
            isValid = false;
        } else if (password.length < 6) {
            setPasswordError('Password must be at least 6 characters');
            isValid = false;
        }

        if (!isValid) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
        }

        setLoading(true);
        try {
            if (authMode === 'signup') {
                await registerWithEmail(email, password, name);
            } else {
                await loginWithEmail(email, password);
            }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onLogin();
        } catch (error: unknown) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            const message = error instanceof Error ? error.message : 'Authentication failed. Please try again.';
            Alert.alert('Authentication Error', message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                    <View style={styles.inner}>
                        <View style={styles.textSection}>
                            <Animated.View style={[styles.iconContainer, { backgroundColor: colors.surface }, iconAnimatedStyle]}>
                                <Ionicons name="create-outline" size={28} color={colors.primary} />
                            </Animated.View>
                            <Animated.View style={titleAnimatedStyle}>
                                <Text style={[styles.title, { color: colors.text }]}>Draft</Text>
                            </Animated.View>
                            <Animated.View style={descAnimatedStyle}>
                                <Text style={[styles.description, { color: colors.textSecondary }]}>
                                    Create amazing content for your social platforms effortlessly.
                                </Text>
                            </Animated.View>
                        </View>

                        <Animated.View style={[styles.authContainer, { backgroundColor: colors.surface }, authCardAnimatedStyle]}>
                            <Text style={[styles.authTitle, { color: colors.text }]}>
                                {authMode === 'signup' ? 'Create an account' : authMode === 'login' ? 'Log back in' : 'Reset password'}
                            </Text>

                            {/* ── Forgot password mode ── */}
                            {authMode === 'forgot' && (
                                <>
                                    <Text style={[styles.forgotDesc, { color: colors.textSecondary }]}>
                                        Enter the email address you signed up with and we'll send you a reset link.
                                    </Text>
                                    <View style={styles.inputWrapper}>
                                        <TextInput
                                            ref={emailInputRef}
                                            placeholder="Email Address"
                                            placeholderTextColor={colors.textMuted}
                                            style={[
                                                styles.input,
                                                { paddingRight: 44, backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                                                emailError ? styles.inputError : email.length > 0 && validateEmail(email) ? { borderColor: colors.success } : null,
                                            ]}
                                            autoCapitalize="none"
                                            keyboardType="email-address"
                                            value={email}
                                            onChangeText={(text: string) => { setEmail(text); setEmailError(''); }}
                                            returnKeyType="done"
                                            onSubmitEditing={handleForgotPassword}
                                            accessibilityLabel="Email address"
                                        />
                                        {email.length > 0 && validateEmail(email) && !emailError && (
                                            <View style={styles.validationIcon}>
                                                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                                            </View>
                                        )}
                                        {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.primaryButton, { backgroundColor: colors.action }]}
                                        onPress={handleForgotPassword}
                                        disabled={loading}
                                        activeOpacity={0.85}
                                        accessibilityRole="button"
                                        accessibilityLabel="Send reset link"
                                        accessibilityState={{ disabled: loading, busy: loading }}
                                    >
                                        {loading ? <ActivityIndicator color={colors.background} /> : <Text style={[styles.primaryButtonText, { color: colors.background }]}>Send Reset Link</Text>}
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => { setAuthMode('login'); setEmailError(''); }}
                                        style={{ padding: 12, alignItems: 'center' }}
                                        accessibilityRole="button"
                                        accessibilityLabel="Back to log in"
                                    >
                                        <Text style={[styles.loginText, { color: colors.textSecondary }]}>
                                            <Text style={[styles.loginLink, { color: colors.primary }]}>Back to Log In</Text>
                                        </Text>
                                    </TouchableOpacity>
                                </>
                            )}

                            {/* ── Sign up / Login mode ── */}
                            {authMode !== 'forgot' && (
                                <>
                                    {authMode === 'signup' && (
                                        <View style={styles.inputWrapper}>
                                            <TextInput
                                                ref={nameInputRef}
                                                placeholder="Full Name"
                                                placeholderTextColor={colors.textMuted}
                                                style={[
                                                    styles.input,
                                                    { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                                                    nameError ? styles.inputError : null,
                                                ]}
                                                value={name}
                                                onChangeText={(text: string) => { setName(text); setNameError(''); }}
                                                returnKeyType="next"
                                                onSubmitEditing={() => emailInputRef.current?.focus()}
                                                blurOnSubmit={false}
                                                accessibilityLabel="Full name"
                                                accessibilityHint="Enter your full name"
                                            />
                                            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
                                        </View>
                                    )}

                                    <View style={styles.inputWrapper}>
                                        <TextInput
                                            ref={emailInputRef}
                                            placeholder="Email Address"
                                            placeholderTextColor={colors.textMuted}
                                            style={[
                                                styles.input,
                                                { paddingRight: 44, backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                                                emailError
                                                    ? styles.inputError
                                                    : email.length > 0 && validateEmail(email)
                                                        ? { borderColor: colors.success }
                                                        : null,
                                            ]}
                                            autoCapitalize="none"
                                            keyboardType="email-address"
                                            value={email}
                                            onChangeText={(text: string) => {
                                                setEmail(text);
                                                setEmailError(text.length > 0 && !validateEmail(text) ? 'Invalid email format' : '');
                                            }}
                                            returnKeyType="next"
                                            onSubmitEditing={() => passwordInputRef.current?.focus()}
                                            blurOnSubmit={false}
                                            accessibilityLabel="Email address"
                                            accessibilityHint="Enter your email address"
                                        />
                                        {email.length > 0 && validateEmail(email) && !emailError && (
                                            <View style={styles.validationIcon}>
                                                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                                            </View>
                                        )}
                                        {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
                                    </View>

                                    <View style={styles.inputWrapper}>
                                        <TextInput
                                            ref={passwordInputRef}
                                            placeholder="Password"
                                            placeholderTextColor={colors.textMuted}
                                            style={[
                                                styles.input,
                                                { paddingRight: 44, backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                                                passwordError
                                                    ? styles.inputError
                                                    : password.length >= 6
                                                        ? { borderColor: colors.success }
                                                        : null,
                                            ]}
                                            secureTextEntry={!showPassword}
                                            value={password}
                                            onChangeText={(text: string) => {
                                                setPassword(text);
                                                setPasswordError(text.length > 0 && text.length < 6 ? 'At least 6 characters' : '');
                                            }}
                                            returnKeyType="done"
                                            onSubmitEditing={handleAuth}
                                            accessibilityLabel="Password"
                                            accessibilityHint="Enter your password, at least 6 characters"
                                        />
                                        <TouchableOpacity
                                            onPress={() => setShowPassword(!showPassword)}
                                            style={styles.eyeButton}
                                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                            accessibilityRole="button"
                                            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                                        >
                                            <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color={colors.textMuted} />
                                        </TouchableOpacity>
                                        {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
                                    </View>

                                    {/* Forgot password — only shown in login mode */}
                                    {authMode === 'login' && (
                                        <TouchableOpacity
                                            onPress={() => { Haptics.selectionAsync(); setAuthMode('forgot'); setEmailError(''); setPasswordError(''); }}
                                            style={styles.forgotLink}
                                            accessibilityRole="button"
                                            accessibilityLabel="Forgot password"
                                        >
                                            <Text style={[styles.forgotLinkText, { color: colors.primary }]}>Forgot password?</Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        style={[styles.primaryButton, { backgroundColor: colors.action }]}
                                        onPress={handleAuth}
                                        disabled={loading}
                                        activeOpacity={0.85}
                                        accessibilityRole="button"
                                        accessibilityLabel={authMode === 'signup' ? 'Get started' : 'Log in'}
                                        accessibilityState={{ disabled: loading, busy: loading }}
                                    >
                                        {loading ? (
                                            <ActivityIndicator color={colors.background} />
                                        ) : (
                                            <Text style={[styles.primaryButtonText, { color: colors.background }]}>
                                                {authMode === 'signup' ? 'Get Started' : 'Log In'}
                                            </Text>
                                        )}
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.googleButton, { backgroundColor: colors.text }]}
                                        onPress={() => { Haptics.selectionAsync(); onGetStarted(); }}
                                        activeOpacity={0.85}
                                        accessibilityRole="button"
                                        accessibilityLabel="Continue with Google"
                                    >
                                        <Ionicons name="logo-google" size={20} color={colors.background} />
                                        <Text style={[styles.googleButtonText, { color: colors.background }]}>Continue with Google</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={() => {
                                            Haptics.selectionAsync();
                                            Keyboard.dismiss();
                                            setAuthMode(authMode === 'signup' ? 'login' : 'signup');
                                            setEmailError('');
                                            setPasswordError('');
                                            setNameError('');
                                            // Note: email is intentionally preserved so users don't have to retype
                                        }}
                                        style={{ padding: 12, alignItems: 'center', marginTop: 2 }}
                                        accessibilityRole="button"
                                        accessibilityLabel={authMode === 'signup' ? 'Switch to log in' : 'Switch to sign up'}
                                    >
                                        <Text style={[styles.loginText, { color: colors.textSecondary }]}>
                                            {authMode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
                                            <Text style={[styles.loginLink, { color: colors.primary }]}>
                                                {authMode === 'signup' ? 'Log in' : 'Sign up'}
                                            </Text>
                                        </Text>
                                    </TouchableOpacity>

                                    {onContinueAsGuest && (
                                        <TouchableOpacity
                                            onPress={() => { Haptics.selectionAsync(); onContinueAsGuest(); }}
                                            style={styles.guestButton}
                                            accessibilityRole="button"
                                            accessibilityLabel="Continue without an account"
                                            accessibilityHint="Try the app without signing up. Your content won't be saved."
                                        >
                                            <Text style={[styles.guestButtonText, { color: colors.textMuted }]}>Continue without account</Text>
                                        </TouchableOpacity>
                                    )}
                                </>
                            )}
                        </Animated.View>
                    </View>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    keyboardView: {
        flex: 1,
    },
    inner: {
        flex: 1,
        paddingHorizontal: 24,
        paddingVertical: 16,
        justifyContent: 'center',
    },
    textSection: {
        marginBottom: 20,
        alignItems: 'center',
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: 8,
    },
    description: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    authContainer: {
        width: '100%',
        padding: 20,
        borderRadius: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 8,
        elevation: 6,
    },
    authTitle: {
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 14,
        textAlign: 'center',
    },
    inputWrapper: {
        width: '100%',
        position: 'relative',
        marginBottom: 12,
    },
    input: {
        width: '100%',
        borderRadius: 14,
        padding: 12,
        fontSize: 15,
        borderWidth: 1,
    },
    inputError: {
        borderColor: '#EF4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    errorText: {
        color: '#F87171',
        fontSize: 12,
        marginTop: 4,
        marginLeft: 8,
    },
    validationIcon: {
        position: 'absolute',
        right: 14,
        top: 14,
    },
    eyeButton: {
        position: 'absolute',
        right: 14,
        top: 14,
    },
    primaryButton: {
        width: '100%',
        paddingVertical: 13,
        borderRadius: 14,
        alignItems: 'center',
        marginBottom: 8,
        marginTop: 4,
    },
    primaryButtonText: {
        fontSize: 16,
        fontWeight: '700',
    },
    googleButton: {
        width: '100%',
        paddingVertical: 13,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    googleButtonText: {
        fontSize: 16,
        fontWeight: '700',
    },
    loginText: {
        fontSize: 14,
        fontWeight: '500',
    },
    loginLink: {
        fontWeight: '700',
    },
    forgotLink: {
        alignSelf: 'flex-end',
        paddingVertical: 4,
        paddingHorizontal: 4,
        marginBottom: 6,
        marginTop: -4,
    },
    forgotLinkText: {
        fontSize: 13,
        fontWeight: '600',
    },
    forgotDesc: {
        fontSize: 13,
        lineHeight: 18,
        marginBottom: 16,
        textAlign: 'center',
    },
    guestButton: {
        alignItems: 'center',
        paddingVertical: 8,
    },
    guestButtonText: {
        fontSize: 13,
        fontWeight: '500',
    },
});
