import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as MediaLibrary from 'expo-media-library';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import ReAnimated, { useSharedValue } from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import ViewShot from 'react-native-view-shot';
import { useTheme } from '../contexts/ThemeContext';
import { SHEET_BACKDROP_COLOR, useSheetAnimation } from '../hooks/useSheetAnimation';
import { SlideData, TypographyConfig } from '../src/types/index';
import CarouselCard, { CARD_SPACING, CARD_WIDTH } from './CarouselCard';
import { ReorderRow } from './ReorderRow';

const { width } = Dimensions.get('window');

export interface GeneratedCarouselHandle {
  saveAllSlides: () => Promise<void>;
}

interface GeneratedCarouselProps {
  slides: SlideData[];
  onSlidesUpdate: (slides: SlideData[]) => void;
  bgColor?: string;
  highlightColor?: string;
  textColor?: string;
  typography?: TypographyConfig;
  bgType?: 'solid' | 'photo';
  bgImage?: string | null;
  onOpenSettings: () => void;
  onCurrentSlideChange?: (index: number) => void;
  aspectRatio?: number;
  /** When provided, reorder panel is controlled by the parent */
  isReordering?: boolean;
  onReorderChange?: (value: boolean) => void;
}

// ViewShot exposes capture() at runtime but TS types don't always include it.
type ViewShotRef = InstanceType<typeof ViewShot> & { capture: () => Promise<string> };


const GeneratedCarousel = forwardRef<GeneratedCarouselHandle, GeneratedCarouselProps>(function GeneratedCarousel({
  slides,
  onSlidesUpdate,
  bgColor = '#FFFFFF',
  highlightColor = '#007AFF',
  textColor = '#000000',
  typography = { fontSize: 24, lineHeight: 34, textAlign: 'left', fontFamily: 'System' },
  bgType = 'solid',
  bgImage = null,
  onOpenSettings,
  onCurrentSlideChange,
  aspectRatio = 0.8,
  isReordering: externalIsReordering,
  onReorderChange,
}, ref) {
  const { colors } = useTheme();

  // Reorder mode — controlled by parent if props provided, otherwise internal
  const [internalIsReordering, setInternalIsReordering] = useState(false);
  const isReordering = externalIsReordering !== undefined ? externalIsReordering : internalIsReordering;
  const setIsReordering = (value: boolean) => {
    if (onReorderChange) onReorderChange(value);
    else setInternalIsReordering(value);
  };

  // Reorder sheet — same hook as every other curtain: two-effect open, velocity close, swipe-to-dismiss
  const {
    isRendered: isReorderRendered,
    backdropStyle: reorderBackdropStyle,
    sheetStyle: reorderSheetStyle,
    dismissGesture: reorderDismissGesture,
  } = useSheetAnimation({ visible: isReordering, onClose: () => setIsReordering(false) });

  // Expose saveAllSlides to parent via ref
  useImperativeHandle(ref, () => ({ saveAllSlides }));

  // Export progress
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState({ current: 0, total: 0 });
  const exportBarWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android') {
      if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
    }
  }, []);

  // Animate export progress bar
  useEffect(() => {
    if (exportProgress.total > 0) {
      const pct = exportProgress.current / exportProgress.total;
      Animated.timing(exportBarWidth, {
        toValue: pct,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  }, [exportProgress]);

  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  const slideRefs = useRef<Array<ViewShotRef | null>>([]);
  const captureRefs = useRef<Array<ViewShotRef | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Ref for programmatic scroll (tappable dots)
  const carouselScrollRef = useRef<ScrollView>(null);

  // Shared values for drag-and-drop reorder
  const reorderDraggingIdx = useSharedValue(-1);
  const reorderDragY       = useSharedValue(0);

  // Edit slide modal — same hook as every other curtain: two-effect open, velocity close, swipe-to-dismiss
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState(0);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');

  const {
    isRendered: editModalRendered,
    backdropStyle: editBackdropStyle,
    sheetStyle: editSheetStyle,
    dismissGesture: editDismissGesture,
  } = useSheetAnimation({ visible: editModalVisible, onClose: () => setEditModalVisible(false) });

  const openEditModal = useCallback((index: number) => {
    Haptics.selectionAsync();
    setEditingIndex(index);
    setEditTitle(slides[index]?.title ?? '');
    setEditBody(slides[index]?.body ?? '');
    setEditModalVisible(true);
  }, [slides]);

  const closeEditModal = useCallback((onDone?: () => void) => {
    setEditModalVisible(false);
    onDone?.();
  }, []);

  const saveEditedSlide = useCallback(() => {
    const updated = slides.map((s, i) =>
      i === editingIndex ? { ...s, title: editTitle, body: editBody } : s
    );
    onSlidesUpdate(updated);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeEditModal();
  }, [slides, editingIndex, editTitle, editBody, onSlidesUpdate, closeEditModal]);

  const cardWidth = CARD_WIDTH;
  const { height: screenH } = Dimensions.get('window');
  const cardHeight = Math.min(cardWidth / aspectRatio, screenH * 0.68);

  const handleScroll = (event: { nativeEvent: { contentOffset: { x: number } } }) => {
    const slideSize = cardWidth + CARD_SPACING * 2;
    const index = Math.round(event.nativeEvent.contentOffset.x / slideSize);
    if (index !== activeIndex && index >= 0 && index < slides.length) {
      setActiveIndex(index);
      onCurrentSlideChange?.(index);
    }
  };

  // Reorder helpers
  const moveSlide = useCallback((fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= slides.length) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updated = [...slides];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    onSlidesUpdate(updated);
  }, [slides, onSlidesUpdate]);

  // export with live progress
  const saveAllSlides = async () => {
    if (mediaPermission?.status !== 'granted') {
      const result = await requestMediaPermission();
      if (result.status !== 'granted') {
        Alert.alert(
          'Permission required',
          'Please allow access to your photo library to save slides.',
        );
        return;
      }
    }

    setIsExporting(true);
    exportBarWidth.setValue(0);
    setExportProgress({ current: 0, total: slides.length });

    let savedCount = 0;
    for (let i = 0; i < slides.length; i++) {
      const ref = captureRefs.current[i];
      if (ref) {
        const uri = await ref.capture();
        await MediaLibrary.saveToLibraryAsync(uri);
        savedCount++;
        setExportProgress({ current: i + 1, total: slides.length });
      }
    }

    setIsExporting(false);
    setExportProgress({ current: 0, total: 0 });

    if (savedCount > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Saved to Gallery',
        `${savedCount} slide${savedCount === 1 ? '' : 's'} saved to your photo library.`,
      );
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Export failed', 'Could not save slides. Please try again.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      {/* Main Carousel Area — flex:1 so it fills the space, carousel centered inside */}
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ScrollView
          ref={carouselScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + CARD_SPACING * 2}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{
            paddingHorizontal: (width - cardWidth) / 2 - CARD_SPACING,
            paddingTop: 8,
            paddingBottom: 8,
            alignItems: 'center',
          }}
          accessibilityRole="list"
          accessibilityLabel={`Carousel with ${slides.length} slides`}
        >
          {slides.map((slide, index) => (
            <View key={slide.id} style={[styles.cardWrapper, { marginHorizontal: CARD_SPACING }]}>
              <ViewShot
                ref={(el: ViewShotRef | null) => { slideRefs.current[index] = el; }}
                options={{ fileName: `Slide_${index}`, format: 'png', quality: 1 }}
                style={{ width: cardWidth, height: cardHeight, borderRadius: 20, overflow: 'hidden', backgroundColor: 'transparent' }}
              >
                <CarouselCard
                  words={slide.words}
                  title={slide.title}
                  body={slide.body}
                  slideIndex={index}
                  totalSlides={slides.length}
                  bgColor={slide.bgColor || bgColor}
                  highlightColor={slide.highlightColor || highlightColor}
                  textColor={slide.textColor || textColor}
                  typography={slide.typography || typography}
                  template={slide.template}
                  onWordPress={() => {}}
                  width={cardWidth}
                  height={cardHeight}
                  editable={false}
                  padding={slide.padding}
                  horizontalAlign={slide.horizontalAlign}
                  verticalAlign={slide.verticalAlign}
                  bgType={slide.bgType || bgType}
                  bgImage={slide.bgImage || bgImage || undefined}
                  polaroidImage={slide.polaroidImage}
                />
              </ViewShot>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Hidden off-screen slides for export capture — ensures all slides are rendered */}
      <View style={{ position: 'absolute', left: -9999, top: 0 }} pointerEvents="none" accessibilityElementsHidden>
        {slides.map((slide, index) => (
          <ViewShot
            key={slide.id}
            ref={(el: ViewShotRef | null) => { captureRefs.current[index] = el; }}
            options={{ fileName: `Slide_${index}`, format: 'png', quality: 1 }}
            style={{ width: cardWidth, height: cardHeight, overflow: 'hidden' }}
          >
            <CarouselCard
              words={slide.words}
              title={slide.title}
              body={slide.body}
              slideIndex={index}
              totalSlides={slides.length}
              bgColor={slide.bgColor || bgColor}
              highlightColor={slide.highlightColor || highlightColor}
              textColor={slide.textColor || textColor}
              typography={slide.typography || typography}
              template={slide.template}
              onWordPress={() => {}}
              width={cardWidth}
              height={cardHeight}
              editable={false}
              padding={slide.padding}
              horizontalAlign={slide.horizontalAlign}
              verticalAlign={slide.verticalAlign}
              bgType={slide.bgType || bgType}
              bgImage={slide.bgImage || bgImage || undefined}
              polaroidImage={slide.polaroidImage}
            />
          </ViewShot>
        ))}
      </View>

      {/* Reorder bottom sheet — drag-and-drop */}
      {isReorderRendered && (
        <Modal visible={isReorderRendered} transparent animationType="none" onRequestClose={() => setIsReordering(false)}>
          {/* Backdrop */}
          <ReAnimated.View
            style={[StyleSheet.absoluteFillObject, styles.reorderBackdrop, reorderBackdropStyle]}
            pointerEvents="none"
          />
          <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={() => { Haptics.selectionAsync(); setIsReordering(false); }} />
          {/* Sheet — dismissGesture scoped to handle zone only so drag-gesture rows don't conflict */}
          <ReAnimated.View
            style={[styles.reorderSheet, { backgroundColor: colors.surface }, reorderSheetStyle]}
          >
            {/* Handle zone — swipe here to dismiss */}
            <GestureDetector gesture={reorderDismissGesture}>
              <View style={styles.reorderHandleZone}>
                <View style={[styles.reorderHandle, { backgroundColor: colors.handle }]} />
              </View>
            </GestureDetector>
            <View style={[styles.reorderHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.reorderTitle, { color: colors.text }]}>Reorder Slides</Text>
              <TouchableOpacity
                onPress={() => { Haptics.selectionAsync(); setIsReordering(false); }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Done reordering"
              >
                <Text style={[styles.reorderDone, { color: colors.primary }]}>Done</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.reorderList}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {slides.map((slide, index) => (
                <ReorderRow
                  key={slide.id}
                  slide={slide}
                  index={index}
                  totalSlides={slides.length}
                  draggingIndex={reorderDraggingIdx}
                  dragY={reorderDragY}
                  onMoveSlide={moveSlide}
                  borderColor={colors.border}
                  textColor={colors.text}
                  textSecondary={colors.textSecondary}
                />
              ))}
            </ScrollView>
          </ReAnimated.View>
        </Modal>
      )}

      {/* Pagination dots — tappable to jump to a slide */}
      {slides.length > 1 && (
        <View style={styles.pagination}>
          {slides.map((_, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => {
                carouselScrollRef.current?.scrollTo({
                  x: i * (cardWidth + CARD_SPACING * 2),
                  animated: true,
                });
              }}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel={`Go to slide ${i + 1}`}
              accessibilityState={{ selected: i === activeIndex }}
            >
              <View style={[styles.dot, i === activeIndex
                ? { width: 20, backgroundColor: colors.primary, opacity: 1 }
                : { width: 6,  backgroundColor: colors.primary, opacity: 0.25 }]} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Edit button — labeled pill */}
      {slides.length > 0 && (
        <View style={styles.editBtnRow}>
          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => openEditModal(activeIndex)}
            accessibilityRole="button"
            accessibilityLabel={`Edit slide ${activeIndex + 1}`}
          >
            <Ionicons name="pencil-outline" size={15} color={colors.textSecondary} />
            <Text style={[styles.editBtnLabel, { color: colors.textSecondary }]}>
              Edit slide {activeIndex + 1}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Edit slide modal */}
      {editModalRendered && (
        <Modal visible={editModalRendered} transparent animationType="none" onRequestClose={closeEditModal}>
          <ReAnimated.View
            style={[StyleSheet.absoluteFillObject, { backgroundColor: SHEET_BACKDROP_COLOR }, editBackdropStyle]}
            pointerEvents="none"
          />
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            activeOpacity={1}
            onPress={closeEditModal}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.editKAV}
            pointerEvents="box-none"
          >
            <ReAnimated.View
              style={[styles.editSheet, { backgroundColor: colors.surfaceElevated }, editSheetStyle]}
            >
              {/* Handle zone — swipe here to dismiss */}
              <GestureDetector gesture={editDismissGesture}>
                <View style={styles.reorderHandleZone}>
                  <View style={[styles.reorderHandle, { backgroundColor: colors.handle }]} />
                </View>
              </GestureDetector>
              {/* Header */}
              <View style={styles.editSheetHeader}>
                <Text style={[styles.editSheetTitle, { color: colors.text }]}>Edit slide</Text>
                <View style={styles.editNavRow}>
                  <TouchableOpacity
                    onPress={() => {
                      const prev = editingIndex - 1;
                      if (prev >= 0) {
                        Haptics.selectionAsync();
                        setEditingIndex(prev);
                        setEditTitle(slides[prev]?.title ?? '');
                        setEditBody(slides[prev]?.body ?? '');
                        carouselScrollRef.current?.scrollTo({ x: prev * (cardWidth + CARD_SPACING * 2), animated: true });
                      }
                    }}
                    disabled={editingIndex === 0}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Previous slide"
                  >
                    <Ionicons name="chevron-back" size={20} color={editingIndex === 0 ? colors.textMuted : colors.textSecondary} />
                  </TouchableOpacity>
                  <Text style={[styles.editNavText, { color: colors.textSecondary }]}>
                    {editingIndex + 1} / {slides.length}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      const next = editingIndex + 1;
                      if (next < slides.length) {
                        Haptics.selectionAsync();
                        setEditingIndex(next);
                        setEditTitle(slides[next]?.title ?? '');
                        setEditBody(slides[next]?.body ?? '');
                        carouselScrollRef.current?.scrollTo({ x: next * (cardWidth + CARD_SPACING * 2), animated: true });
                      }
                    }}
                    disabled={editingIndex === slides.length - 1}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Next slide"
                  >
                    <Ionicons name="chevron-forward" size={20} color={editingIndex === slides.length - 1 ? colors.textMuted : colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView style={styles.editScrollArea} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {/* Headline */}
                <Text style={[styles.editFieldLabel, { color: colors.textMuted }]}>HEADLINE</Text>
                <TextInput
                  style={[styles.editHeadlineInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                  value={editTitle}
                  onChangeText={setEditTitle}
                  placeholder="Slide headline"
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="next"
                  accessibilityLabel="Slide headline"
                />

                {/* Body */}
                <Text style={[styles.editFieldLabel, { color: colors.textMuted, marginTop: 16 }]}>BODY</Text>
                <TextInput
                  style={[styles.editBodyInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                  value={editBody}
                  onChangeText={t => setEditBody(t.slice(0, 300))}
                  placeholder="Slide body text"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  accessibilityLabel="Slide body text"
                />
                <Text style={[styles.editCharCounter, { color: editBody.length > 270 ? '#EF4444' : colors.textMuted }]}>
                  {editBody.length} / 300
                </Text>
              </ScrollView>

              {/* Actions */}
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={[styles.editSaveBtn, { backgroundColor: colors.action }]}
                  onPress={saveEditedSlide}
                  accessibilityRole="button"
                  accessibilityLabel="Save slide edits"
                >
                  <Text style={[styles.editSaveBtnText, { color: '#161433' }]}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.editCancelBtn}
                  onPress={() => closeEditModal()}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel editing"
                >
                  <Text style={[styles.editCancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ReAnimated.View>
          </KeyboardAvoidingView>
        </Modal>
      )}

      {/* Fix 1: Export progress overlay */}
      {isExporting && (
        <View style={[styles.exportOverlay, { backgroundColor: colors.surface }]}>
          <Text style={[styles.exportOverlayTitle, { color: colors.text }]}>Saving to Gallery</Text>
          <Text style={[styles.exportOverlayCount, { color: colors.textSecondary }]}>
            {exportProgress.current} of {exportProgress.total} slides
          </Text>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: colors.primary },
                {
                  width: exportBarWidth.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </View>
      )}
    </View>
  );
});

export default GeneratedCarousel;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
    paddingBottom: 10,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  cardWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    borderRadius: 20,
    marginVertical: 6,
  },
  // Reorder sheet (bottom sheet modal)
  reorderBackdrop: {
    backgroundColor: SHEET_BACKDROP_COLOR,
  },
  reorderHandleZone: {
    paddingTop: 8,
    paddingBottom: 6,
    alignItems: 'center',
  },
  reorderHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  reorderSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 32,
  },
  reorderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  reorderTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  reorderDone: {
    fontSize: 15,
    fontWeight: '700',
  },
  reorderList: {
    flexGrow: 0,
  },
  // Edit button — labeled pill
  editBtnRow: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingBottom: 10,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  editBtnLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  // Edit slide modal
  editKAV: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  editSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 36,
    maxHeight: '85%',
  },
  editSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  editSheetTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  editNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editNavText: {
    fontSize: 14,
    fontWeight: '500',
    minWidth: 36,
    textAlign: 'center',
  },
  editScrollArea: {
    flexGrow: 0,
  },
  editFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  editHeadlineInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '500',
  },
  editBodyInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 120,
    maxHeight: 180,
  },
  editCharCounter: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 6,
    marginBottom: 8,
  },
  editActions: {
    gap: 10,
    marginTop: 8,
  },
  editSaveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  editSaveBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  editCancelBtn: {
    paddingVertical: 13,
    alignItems: 'center',
  },
  editCancelBtnText: {
    fontSize: 15,
    fontWeight: '500',
  },
  // Export progress overlay
  exportOverlay: {
    position: 'absolute',
    bottom: 70,
    left: 20,
    right: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    alignItems: 'center',
    gap: 8,
  },
  exportOverlayTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  exportOverlayCount: {
    fontSize: 13,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});
