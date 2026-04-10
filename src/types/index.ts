// src/types/index.ts

export interface WordItem {
  id: string;
  text: string;
  isHighlighted: boolean;
}

export interface TypographyConfig {
  fontSize: number;
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  fontFamily: string;
  letterSpacing?: number;
}

export type BackgroundType = 'solid' | 'gradient' | 'pattern' | 'photo';
export type PatternType = 'dots' | 'dots2' | 'lines' | 'grid' | 'cells' | 'diamond' | 'plus' | 'brick' | 'wave' | 'chevron' | 'confetti';

export interface Template {
  id: string;
  name: string;

  // Background fields
  bgType: BackgroundType;
  bgColor: string;
  bgSecondaryColor?: string; // For gradient
  bgPatternSource?: any;     // For pattern image (require...)

  textColor: string;
  highlightColor: string;
  typography: TypographyConfig;
}

export interface SlideData {
  id: string;
  title: string;
  body: string;
  rawText: string;
  words: WordItem[];

  // Style Properties (Optional per slide)
  bgColor?: string;
  textColor?: string;
  highlightColor?: string;
  bgImage?: string | null;
  bgType?: 'solid' | 'photo';
  typography?: TypographyConfig;
  template?: string;
  // Interactive Text Props
  titlePosition?: { x: number; y: number };
  titleScale?: number;

  bodyPosition?: { x: number; y: number };
  bodyScale?: number;

  // Specific Typography Overrides
  titleTypography?: Partial<TypographyConfig>;
  bodyTypography?: Partial<TypographyConfig>;

  // Pattern overlay
  bgPatternEnabled?: boolean;
  bgPattern?: PatternType;
  bgPatternOpacity?: number;
  bgPatternScale?: number;
  bgPatternColor?: string;

  // Template-specific extras
  polaroidImage?: string; // Photo URI for the Polaroid template window

  // Layout
  padding?: number;
  horizontalAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'center' | 'bottom';
}

export type ColorTarget = 'background' | 'highlight' | 'text';