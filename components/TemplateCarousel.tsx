import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width } = Dimensions.get('window');

// Cards are 82% of screen width; the remaining ~18% lets the adjacent
// card peek into view, hinting that the list is swipeable.
const CARD_WIDTH = width * 0.82;
const CARD_SPACING = 10; // horizontal margin on each side of a card
const SNAP_INTERVAL = CARD_WIDTH + CARD_SPACING * 2;
// Center the first (and last) card by padding the list edges
const SIDE_INSET = (width - CARD_WIDTH) / 2 - CARD_SPACING;

interface Template {
  id: string;
  title: string;
  content: string;
  bgColor: string;
  textColor: string;
  highlightColor?: string;
}

const templates: Template[] = [
  {
    id: '1',
    title: 'AI for Creatives',
    content:
      'Create unique content with artificial intelligence. Your personal assistant for ideas and inspiration.',
    bgColor: '#EC4899',
    textColor: '#FFFFFF',
    highlightColor: '#FBBF24',
  },
  {
    id: '2',
    title: 'Business Strategies',
    content:
      'Scale your business with proven methodologies. From idea to implementation in 7 simple steps.',
    bgColor: '#F59E0B',
    textColor: '#FFFFFF',
    highlightColor: '#10B981',
  },
  {
    id: '3',
    title: 'Personal Growth',
    content:
      'Develop your skills and achieve your goals. Daily practices for sustainable progress and self-improvement.',
    bgColor: '#8B5CF6',
    textColor: '#FFFFFF',
    highlightColor: '#EC4899',
  },
  {
    id: '4',
    title: 'Future Technologies',
    content:
      'Stay on top of the latest trends and innovations. How technology is changing the world around us every day.',
    bgColor: '#FFFFFF',
    textColor: '#1F2937',
    highlightColor: '#0F766E',
  },
];

export default function TemplateCarousel() {
  const [selectedTab, setSelectedTab] = useState<'bright' | 'minimal'>('bright');

  const renderCard = ({ item, index }: { item: Template; index: number }) => (
    <View style={[styles.card, { backgroundColor: item.bgColor }]}>
      <LinearGradient
        colors={['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.05)']}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={styles.cardContent}>
        {/* Title – hard-clamp at 2 lines */}
        <Text
          style={[styles.cardTitle, { color: item.textColor }]}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {item.title}
        </Text>

        {/* Body text rendered as a single <Text> with nested spans for
            highlighted words. This keeps text bounded inside the card and
            allows numberOfLines to work correctly. */}
        <View style={styles.bodyContainer}>
          <Text
            style={[styles.bodyText, { color: item.textColor }]}
            numberOfLines={6}
            ellipsizeMode="tail"
          >
            {item.content.split(' ').map((word, i) => {
              const highlighted = i % 5 === 0 && item.highlightColor;
              return (
                <Text
                  key={i}
                  style={
                    highlighted
                      ? {
                        backgroundColor: item.highlightColor,
                        borderRadius: 4,
                        overflow: 'hidden',
                      }
                      : undefined
                  }
                >
                  {word}{' '}
                </Text>
              );
            })}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.indicatorDots}>
            <View style={[styles.dot, { backgroundColor: item.textColor, opacity: 0.3 }]} />
            <View style={[styles.dot, { backgroundColor: item.textColor }]} />
            <View style={[styles.dot, { backgroundColor: item.textColor, opacity: 0.3 }]} />
          </View>
          <Text style={[styles.pageNumber, { color: item.textColor, opacity: 0.7 }]}>
            {index + 1}/{templates.length}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header – paddingTop is minimal here because the parent screen
          already accounts for the status-bar / safe area. */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ready-made templates for any niche</Text>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'bright' && styles.activeTab]}
            onPress={() => setSelectedTab('bright')}
          >
            <Text style={[styles.tabText, selectedTab === 'bright' && styles.activeTabText]}>
              Bright Templates
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, selectedTab === 'minimal' && styles.activeTab]}
            onPress={() => setSelectedTab('minimal')}
          >
            <Text style={[styles.tabText, selectedTab === 'minimal' && styles.activeTabText]}>
              Minimalist
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Carousel – FlatList for reliable snap + peek behaviour */}
      <FlatList
        data={templates}
        horizontal
        keyExtractor={(item: { id: any; }) => item.id}
        renderItem={renderCard}
        showsHorizontalScrollIndicator={false}
        // Snap each card to the centre of the screen
        snapToInterval={SNAP_INTERVAL}
        snapToAlignment="start"
        decelerationRate="fast"
        // Inset so the first/last card is centred and adjacent cards peek
        contentContainerStyle={{ paddingHorizontal: SIDE_INSET }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  // Reduced paddingTop: the parent screen header already handles the safe
  // area, so we only need a small visual gap here.
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 20,
    letterSpacing: -0.5,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  activeTabText: {
    color: '#1F2937',
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.2,
    borderRadius: 24,
    marginHorizontal: CARD_SPACING,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden', // clips text that would otherwise bleed outside
  },
  cardContent: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 12,
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  bodyContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  bodyText: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  indicatorDots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pageNumber: {
    fontSize: 12,
    fontWeight: '600',
  },
});
