import React, { useMemo } from 'react';
import { View } from 'react-native';
import { PatternType } from '../src/types/index';

interface SlidePatternProps {
  type: PatternType;
  opacity: number;
  scale: number;
  color: string;
  width: number;
  height: number;
}

// ─── Dots (regular grid) ──────────────────────────────────────────────────────
function makeDots(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
  stagger: boolean,
  spacing?: number,
  dotSize?: number,
) {
  const sp = (spacing ?? 20) * scale;
  const ds = (dotSize ?? 3.5) * scale;
  const cols = Math.ceil(width / sp) + 1;
  const rows = Math.ceil(height / sp) + 1;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xShift = stagger && r % 2 === 1 ? sp / 2 : 0;
      els.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * sp + xShift - ds / 2,
            top: r * sp - ds / 2,
            width: ds,
            height: ds,
            borderRadius: ds / 2,
            backgroundColor: color,
            opacity,
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Cells (hollow circles, staggered) ───────────────────────────────────────
function makeCells(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const sp = 28 * scale;
  const ds = 14 * scale;
  const border = Math.max(1, 1.5 * scale);
  const cols = Math.ceil(width / sp) + 1;
  const rows = Math.ceil(height / sp) + 1;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xShift = r % 2 === 1 ? sp / 2 : 0;
      els.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * sp + xShift - ds / 2,
            top: r * sp - ds / 2,
            width: ds,
            height: ds,
            borderRadius: ds / 2,
            borderWidth: border,
            borderColor: color,
            opacity,
            backgroundColor: 'transparent',
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Grid (crosshatch) ────────────────────────────────────────────────────────
function makeGrid(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const sp = 24 * scale;
  const lineW = Math.max(0.5, 1 * scale);
  const hCount = Math.ceil(height / sp) + 1;
  const vCount = Math.ceil(width / sp) + 1;
  const els: React.ReactElement[] = [];
  for (let i = 0; i <= hCount; i++) {
    els.push(
      <View
        key={`h${i}`}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: i * sp,
          height: lineW,
          backgroundColor: color,
          opacity,
        }}
      />,
    );
  }
  for (let i = 0; i <= vCount; i++) {
    els.push(
      <View
        key={`v${i}`}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: i * sp,
          width: lineW,
          backgroundColor: color,
          opacity,
        }}
      />,
    );
  }
  return els;
}

// ─── Lines (diagonal 45°) ─────────────────────────────────────────────────────
function makeLines(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const sp = 18 * scale;
  const lineH = Math.max(0.5, 1.5 * scale);
  const diagonal = Math.ceil(Math.sqrt(width * width + height * height));
  const s2 = Math.SQRT2;
  const numLines = Math.ceil(diagonal / sp) + 1;
  const els: React.ReactElement[] = [];
  for (let i = -numLines; i <= numLines; i++) {
    const cx = width / 2 - (i * sp) / s2;
    const cy = height / 2 + (i * sp) / s2;
    els.push(
      <View
        key={i}
        style={{
          position: 'absolute',
          left: cx - diagonal / 2,
          top: cy - lineH / 2,
          width: diagonal,
          height: lineH,
          backgroundColor: color,
          opacity,
          transform: [{ rotate: '45deg' }],
        }}
      />,
    );
  }
  return els;
}

// ─── Diamonds (rotated squares, staggered) ────────────────────────────────────
function makeDiamonds(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const sp = 26 * scale;
  const ds = 7 * scale;
  const cols = Math.ceil(width / sp) + 1;
  const rows = Math.ceil(height / sp) + 1;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xShift = r % 2 === 1 ? sp / 2 : 0;
      els.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * sp + xShift - ds / 2,
            top: r * sp - ds / 2,
            width: ds,
            height: ds,
            backgroundColor: color,
            opacity,
            transform: [{ rotate: '45deg' }],
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Plus / Cross ─────────────────────────────────────────────────────────────
function makePlus(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const sp = 28 * scale;
  const armLen = 9 * scale;
  const armW = Math.max(1, 1.5 * scale);
  const cols = Math.ceil(width / sp) + 1;
  const rows = Math.ceil(height / sp) + 1;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * sp;
      const cy = r * sp;
      // Horizontal arm
      els.push(
        <View
          key={`h${r}-${c}`}
          style={{
            position: 'absolute',
            left: cx - armLen / 2,
            top: cy - armW / 2,
            width: armLen,
            height: armW,
            backgroundColor: color,
            opacity,
          }}
        />,
      );
      // Vertical arm
      els.push(
        <View
          key={`v${r}-${c}`}
          style={{
            position: 'absolute',
            left: cx - armW / 2,
            top: cy - armLen / 2,
            width: armW,
            height: armLen,
            backgroundColor: color,
            opacity,
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Brick ────────────────────────────────────────────────────────────────────
function makeBrick(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const bW = 32 * scale;
  const bH = 14 * scale;
  const gap = Math.max(1, 1.5 * scale);
  const stepW = bW + gap;
  const stepH = bH + gap;
  const cols = Math.ceil(width / stepW) + 2;
  const rows = Math.ceil(height / stepH) + 2;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    const xOffset = r % 2 === 1 ? stepW / 2 : 0;
    for (let c = 0; c < cols; c++) {
      els.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * stepW + xOffset - stepW / 2,
            top: r * stepH - stepH / 2,
            width: bW,
            height: bH,
            borderRadius: 2,
            borderWidth: Math.max(0.5, 1 * scale),
            borderColor: color,
            opacity,
            backgroundColor: 'transparent',
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Wave (zigzag rows) ───────────────────────────────────────────────────────
function makeWave(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const th = 10 * scale;          // half-tooth size
  const rowGap = th * 3;          // vertical spacing between zigzag rows
  const lineW = Math.max(0.5, 1.5 * scale);
  const diagLen = th * Math.SQRT2;
  const cols = Math.ceil(width / th) + 4;
  const rows = Math.ceil(height / rowGap) + 2;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    const cy = r * rowGap - rowGap / 2;
    for (let c = 0; c < cols; c++) {
      // Center of segment c in row r
      const segCenterX = c * th + 0.5 * th - th;
      els.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: segCenterX - diagLen / 2,
            top: cy - lineW / 2,
            width: diagLen,
            height: lineW,
            backgroundColor: color,
            opacity,
            transform: [{ rotate: c % 2 === 0 ? '-45deg' : '45deg' }],
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Chevron (^ shapes, staggered) ───────────────────────────────────────────
function makeChevron(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const arm = 9 * scale;
  const colGap = 28 * scale;
  const rowGap = 22 * scale;
  const lineW = Math.max(0.5, 1.5 * scale);
  const diagLen = arm * Math.SQRT2;
  const cols = Math.ceil(width / colGap) + 2;
  const rows = Math.ceil(height / rowGap) + 2;
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * colGap + (r % 2 === 1 ? colGap / 2 : 0);
      const cy = r * rowGap;
      // Left arm of ^: center at (cx - arm/2, cy)
      els.push(
        <View
          key={`l${r}-${c}`}
          style={{
            position: 'absolute',
            left: cx - arm / 2 - diagLen / 2,
            top: cy - lineW / 2,
            width: diagLen,
            height: lineW,
            backgroundColor: color,
            opacity,
            transform: [{ rotate: '-45deg' }],
          }}
        />,
      );
      // Right arm of ^: center at (cx + arm/2, cy)
      els.push(
        <View
          key={`r${r}-${c}`}
          style={{
            position: 'absolute',
            left: cx + arm / 2 - diagLen / 2,
            top: cy - lineW / 2,
            width: diagLen,
            height: lineW,
            backgroundColor: color,
            opacity,
            transform: [{ rotate: '45deg' }],
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Confetti (rotated pill rectangles) ──────────────────────────────────────
function makeConfetti(
  color: string,
  opacity: number,
  scale: number,
  width: number,
  height: number,
) {
  const sp = 18 * scale;
  const confW = 7 * scale;
  const confH = Math.max(1.5, 2.5 * scale);
  const cols = Math.ceil(width / sp) + 2;
  const rows = Math.ceil(height / sp) + 2;
  // Six angles — deterministic pseudo-random via position hash
  const ROTS = ['0deg', '30deg', '60deg', '90deg', '120deg', '150deg'];
  const els: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Offset every other row + every third row for organic scatter
      const xShift = (r % 2 === 1 ? sp * 0.5 : 0) + (r % 3 === 2 ? sp * 0.25 : 0);
      const cx = c * sp + xShift;
      const cy = r * sp;
      const rot = ROTS[(r * 5 + c * 7) % ROTS.length];
      els.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: cx - confW / 2,
            top: cy - confH / 2,
            width: confW,
            height: confH,
            borderRadius: confH / 2,
            backgroundColor: color,
            opacity,
            transform: [{ rotate: rot }],
          }}
        />,
      );
    }
  }
  return els;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SlidePattern({
  type,
  opacity,
  scale,
  color,
  width,
  height,
}: SlidePatternProps) {
  const elements = useMemo(() => {
    switch (type) {
      case 'dots':     return makeDots(color, opacity, scale, width, height, false);
      case 'dots2':    return makeDots(color, opacity, scale, width, height, true);
      case 'cells':    return makeCells(color, opacity, scale, width, height);
      case 'grid':     return makeGrid(color, opacity, scale, width, height);
      case 'lines':    return makeLines(color, opacity, scale, width, height);
      case 'diamond':  return makeDiamonds(color, opacity, scale, width, height);
      case 'plus':     return makePlus(color, opacity, scale, width, height);
      case 'brick':    return makeBrick(color, opacity, scale, width, height);
      case 'wave':     return makeWave(color, opacity, scale, width, height);
      case 'chevron':  return makeChevron(color, opacity, scale, width, height);
      case 'confetti': return makeConfetti(color, opacity, scale, width, height);
      default:         return [];
    }
  }, [type, opacity, scale, color, width, height]);

  return (
    <View
      style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}
      pointerEvents="none"
    >
      {elements}
    </View>
  );
}
