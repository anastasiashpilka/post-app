import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function StyleCustomization({ onAddExample, onAnalyzeStyle }: any) {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.05)']}
        style={styles.backgroundPattern}
      />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.title}>Customize Your Style</Text>
          <Text style={styles.subtitle}>
            Create unique content that reflects your personality and attracts your audience
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How does it work?</Text>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepText}>Upload your content</Text>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepText}>AI analyzes your examples</Text>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepText}>Get your personal style</Text>
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.secondaryButton} onPress={onAddExample}>
              <Text style={styles.secondaryButtonText}>Add Example</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.primaryButton} onPress={onAnalyzeStyle}>
              <Text style={styles.primaryButtonText}>Analyze Personal Style</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1F2937' },
  backgroundPattern: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.3 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 40 },
  card: { backgroundColor: 'white', borderRadius: 24, padding: 32, shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.3, shadowRadius: 40, elevation: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#1F2937', textAlign: 'center', marginBottom: 16, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, color: '#6B7280', textAlign: 'center', lineHeight: 24, marginBottom: 32 },
  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#1F2937', marginBottom: 20 },
  stepContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  stepNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#0F766E', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  stepNumberText: { color: 'white', fontSize: 16, fontWeight: '700' },
  stepText: { fontSize: 16, color: '#374151', fontWeight: '500' },
  buttonContainer: { gap: 16 },
  secondaryButton: { backgroundColor: '#F3F4F6', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  secondaryButtonText: { fontSize: 16, fontWeight: '700', color: '#374151' },
  primaryButton: { backgroundColor: '#0F766E', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  primaryButtonText: { fontSize: 16, fontWeight: '700', color: 'white' },
});
