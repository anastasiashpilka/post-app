import React from 'react';
import { Dimensions, ImageBackground, StyleSheet, Text, View } from 'react-native';
import { PatternType, TypographyConfig, WordItem } from '../src/types/index';
import SlidePattern from './SlidePattern';
import { TEMPLATES } from './CarouselTemplates';

export type { TypographyConfig, WordItem };

const { width } = Dimensions.get('window');
export const CARD_WIDTH = width * 0.85;
export const CARD_SPACING = 15;

interface CarouselCardProps {
    words: WordItem[];
    title?: string;
    body?: string;
    template?: string;
    slideIndex: number;
    totalSlides: number;
    typography: TypographyConfig;
    onWordPress: (wordId: string) => void;
    bgColor: string;
    highlightColor: string;
    textColor: string;
    titlePosition?: { x: number; y: number };
    titleScale?: number;
    bodyPosition?: { x: number; y: number };
    bodyScale?: number;
    onTextUpdate?: (pos: { x: number; y: number }, scale: number, target: 'title' | 'body') => void;
    onTypographyUpdate?: (newTypo: Partial<TypographyConfig>) => void;
    editable?: boolean;
    titleTypography?: Partial<TypographyConfig>;
    bgType?: 'solid' | 'photo';
    bgImage?: string;
    bgPatternEnabled?: boolean;
    bgPattern?: PatternType;
    bgPatternOpacity?: number;
    bgPatternScale?: number;
    bgPatternColor?: string;
    // Template-specific extras
    polaroidImage?: string;
    onPolaroidImageTap?: () => void;
    // Layout & Dimensions
    width?: number;
    height?: number;
    padding?: number;
    horizontalAlign?: 'left' | 'center' | 'right';
    verticalAlign?: 'top' | 'center' | 'bottom';
}

export default function CarouselCard({
    words,
    title = '',
    body = '',
    template,
    slideIndex,
    totalSlides,
    bgColor,
    highlightColor,
    textColor,
    typography,
    onWordPress,
    titleTypography,
    bgType = 'solid',
    bgImage,
    bgPatternEnabled = false,
    bgPattern,
    bgPatternOpacity = 0.15,
    bgPatternScale = 1,
    bgPatternColor,
    polaroidImage,
    onPolaroidImageTap,
    // Layout
    width: cardWidth = CARD_WIDTH,
    height: cardHeight = CARD_WIDTH * 1.35,
    padding = 20,
    horizontalAlign = 'left',
    verticalAlign = 'center',
}: CarouselCardProps) {

    // Template logic
    if (template && TEMPLATES[template]) {
        const TemplateComponent = TEMPLATES[template];
        const config = {
            bgColor,
            textColor,
            highlightColor,
            fontFamily: typography?.fontFamily,
            bodyFontSize: typography?.fontSize,
            bodyLineHeight: typography?.lineHeight,
            titleFontSize: titleTypography?.fontSize,
            titleLineHeight: titleTypography?.lineHeight,
            polaroidImage,
        };

        const layoutConfig = {
            padding,
            horizontalAlign,
            verticalAlign,
            aspectRatio: cardWidth / cardHeight,
        };

        return (
            <View style={{ width: cardWidth, height: cardHeight, overflow: 'hidden', borderRadius: 20 }}>
                <TemplateComponent
                    data={{ title, body }}
                    index={slideIndex}
                    total={totalSlides}
                    config={config}
                    layout={layoutConfig}
                    onPolaroidImageTap={onPolaroidImageTap}
                />
            </View>
        );
    }

    const renderContent = () => {
        const titleFontSize = titleTypography?.fontSize ?? Math.round(typography.fontSize * 1.25);
        const titleLineHeight = Math.round(titleFontSize * 1.28);

        return (
            <View style={[styles.contentContainer, {
                justifyContent:
                    verticalAlign === 'top' ? 'flex-start' :
                    verticalAlign === 'bottom' ? 'flex-end' : 'center',
                overflow: 'hidden',
            }]}>
                {/* Title */}
                {title ? (
                    <Text
                        numberOfLines={3}
                        ellipsizeMode="tail"
                        style={{
                            fontSize: titleFontSize,
                            lineHeight: titleLineHeight,
                            fontWeight: '800',
                            fontFamily: titleTypography?.fontFamily ?? typography.fontFamily,
                            color: textColor,
                            textAlign: titleTypography?.textAlign ?? typography.textAlign,
                            letterSpacing: typography.letterSpacing ?? 0,
                            marginBottom: 10,
                        }}
                    >
                        {title}
                    </Text>
                ) : null}

                {/* Body — flex: 1 so it fills remaining space and never overflows the card */}
                <View style={styles.textContainer}>
                    <Text
                        numberOfLines={9}
                        ellipsizeMode="tail"
                        style={{
                            fontSize: typography.fontSize,
                            lineHeight: typography.lineHeight,
                            color: textColor,
                            textAlign: typography.textAlign,
                            fontFamily: typography.fontFamily,
                            letterSpacing: typography.letterSpacing ?? 0,
                        }}
                    >
                        {body}
                    </Text>
                </View>
            </View>
        );
    };

    const patternEl = bgPatternEnabled && bgPattern ? (
        <SlidePattern
            type={bgPattern}
            opacity={bgPatternOpacity}
            scale={bgPatternScale}
            color={bgPatternColor || textColor}
            width={cardWidth}
            height={cardHeight}
        />
    ) : null;

    if (bgType === 'photo' && bgImage) {
        return (
            <ImageBackground
                source={{ uri: bgImage }}
                style={[styles.card, { backgroundColor: bgColor, width: cardWidth, height: cardHeight, padding }]}
                imageStyle={{ borderRadius: 20 }}
            >
                <View style={styles.overlay} />
                {patternEl}
                {renderContent()}
            </ImageBackground>
        );
    }

    return (
        <View style={[styles.card, { backgroundColor: bgColor, width: cardWidth, height: cardHeight, padding }]}>
            {patternEl}
            {renderContent()}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        width: CARD_WIDTH,
        height: CARD_WIDTH * 1.35,
        borderRadius: 20,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.13,
        shadowRadius: 8,
        elevation: 6,
        justifyContent: 'space-between',
        overflow: 'hidden',
    },
    contentContainer: {
        flex: 1,
    },
    textContainer: {
        flexShrink: 1,
        overflow: 'hidden',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderRadius: 20,
    },
});
