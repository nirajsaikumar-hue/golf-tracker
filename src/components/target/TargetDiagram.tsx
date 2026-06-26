// ─────────────────────────────────────────────
// TargetDiagram — Interactive SVG target map with pinch-to-zoom + green dot
// ─────────────────────────────────────────────
import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  GestureDetector,
  Gesture,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Path,
  G,
  Text as SvgText,
  Defs,
  RadialGradient,
  Stop,
  Rect,
} from 'react-native-svg';
import { Direction, Ring } from '../../types';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../../constants/theme';

interface Props {
  selectedDirection: Direction | null;
  selectedRing: Ring | null;
  impactPoint?: { x: number; y: number };
  onDirectionChange?: (d: Direction) => void;
  onRingChange?: (r: Ring) => void;
  onImpactPointChange?: (point: { x: number; y: number }) => void;
  previousImpactPoints?: { x: number; y: number }[];
  readOnly?: boolean;
}

const SIZE = 280;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R0 = 24;
const R1 = 60;
const R2 = 100;
const R3 = 130;

const RING_COLORS = [Colors.targetCenter, Colors.targetRing1, Colors.targetRing2, Colors.targetRing3];

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const x1 = cx + r * Math.cos(toRad(startDeg));
  const y1 = cy + r * Math.sin(toRad(startDeg));
  const x2 = cx + r * Math.cos(toRad(endDeg));
  const y2 = cy + r * Math.sin(toRad(endDeg));
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return ['M', cx, cy, 'L', x1, y1, 'A', r, r, 0, largeArc, 1, x2, y2, 'Z'].join(' ');
}

interface ZoneProps {
  direction: Direction;
  startDeg: number;
  endDeg: number;
  isSelected: boolean;
  onPress: () => void;
}

const ZoneSlice: React.FC<ZoneProps> = ({ direction, startDeg, endDeg, isSelected, onPress }) => {
  const path = arcPath(CX, CY, R3 - 2, startDeg, endDeg);
  return (
    <G onPress={onPress}>
      <Path
        d={path}
        fill={isSelected ? Colors.targetZoneSelected : Colors.targetZoneHover}
        stroke={isSelected ? Colors.accent : Colors.border}
        strokeWidth={isSelected ? 2 : 1}
        opacity={isSelected ? 1 : 0.3}
      />
    </G>
  );
};

const ZONE_DEG: Record<string, [number, number]> = {
  'Long': [-112.5, -67.5],
  'Long Left': [-157.5, -112.5],
  'Left': [157.5, 202.5],
  'Short Left': [112.5, 157.5],
  'Short': [67.5, 112.5],
  'Short Right': [22.5, 67.5],
  'Right': [-22.5, 22.5],
  'Long Right': [-67.5, -22.5],
};

const DIRECTION_LABELS = [
  { label: 'LONG', angle: -90 },
  { label: 'SHORT', angle: 90 },
  { label: 'LEFT', angle: 180 },
  { label: 'RIGHT', angle: 0 },
  { label: 'LONG LEFT', angle: -135 },
  { label: 'LONG RIGHT', angle: -45 },
  { label: 'SHORT LEFT', angle: 135 },
  { label: 'SHORT RIGHT', angle: 45 },
];

const DIRECTIONS: Array<Exclude<Direction, 'Center'>> = [
  'Long', 'Long Left', 'Left', 'Short Left',
  'Short', 'Short Right', 'Right', 'Long Right',
];

const TargetDiagram: React.FC<Props> = ({
  selectedDirection,
  selectedRing,
  impactPoint,
  onDirectionChange,
  onRingChange,
  onImpactPointChange,
  previousImpactPoints = [],
  readOnly = false,
}) => {
  // Pinch zoom with Reanimated shared values
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.min(Math.max(savedScale.value * e.scale, 1), 3);
      scale.value = next;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleSvgPress = (e: any) => {
    if (readOnly) return;
    const { locationX, locationY } = e.nativeEvent;
    // Adjust coordinates for current scale: locationX/Y are relative to the wrapper view
    // We need to map them back to SVG coordinates
    const currentScale = scale.value;
    const wrapperSize = SIZE * currentScale;
    const offsetX = (wrapperSize - SIZE) / 2;
    const offsetY = (wrapperSize - SIZE) / 2;
    const svgX = (locationX - offsetX) / currentScale;
    const svgY = (locationY - offsetY) / currentScale;

    const dx = svgX - CX;
    const dy = svgY - CY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    let r: Ring | null = null;
    if (distance <= R0) r = 0;
    else if (distance <= R1) r = 1;
    else if (distance <= R2) r = 2;
    else if (distance <= R3) r = 3;

    if (r === null) return;

    // Store original SVG coordinates for the dot
    onImpactPointChange?.({ x: svgX, y: svgY });

    if (r === 0) {
      onRingChange?.(0);
      onDirectionChange?.('Center');
      return;
    }

    onRingChange?.(r);

    let angle = Math.atan2(dy, dx) * (180 / Math.PI);
    if (angle < 0) angle += 360;

    let dir: Direction = 'Right';
    if (angle >= 22.5 && angle < 67.5) dir = 'Short Right';
    else if (angle >= 67.5 && angle < 112.5) dir = 'Short';
    else if (angle >= 112.5 && angle < 157.5) dir = 'Short Left';
    else if (angle >= 157.5 && angle < 202.5) dir = 'Left';
    else if (angle >= 202.5 && angle < 247.5) dir = 'Long Left';
    else if (angle >= 247.5 && angle < 292.5) dir = 'Long';
    else if (angle >= 292.5 && angle < 337.5) dir = 'Long Right';
    onDirectionChange?.(dir);
  };

  const svgViewBox = `0 0 ${SIZE} ${SIZE}`;

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>
        {readOnly ? 'Visualized shot outcome' : 'Tap to mark · Pinch to zoom'}
      </Text>

      {/* Pinch-to-zoom wrapper */}
      <GestureDetector gesture={pinchGesture}>
        <Animated.View style={[styles.svgWrapper, animatedStyle]}>
          <Svg width={SIZE} height={SIZE} viewBox={svgViewBox}>
            <Defs>
              <RadialGradient id="bgGrad" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFFFFF" />
                <Stop offset="100%" stopColor="#F1F5F9" />
              </RadialGradient>
            </Defs>

            {/* Background circle */}
            <Circle cx={CX} cy={CY} r={R3 + 4} fill="url(#bgGrad)" stroke={Colors.border} strokeWidth={1} />

            {/* Direction zone slices */}
            {DIRECTIONS.map((dir) => {
              const [s, e] = ZONE_DEG[dir];
              return (
                <ZoneSlice
                  key={dir}
                  direction={dir}
                  startDeg={s}
                  endDeg={e}
                  isSelected={selectedDirection === dir}
                  onPress={() => {}}
                />
              );
            })}

            {/* Ring 3 */}
            <Circle cx={CX} cy={CY} r={R3} fill="transparent" stroke={selectedRing === 3 ? Colors.targetRing3 : Colors.borderLight} strokeWidth={selectedRing === 3 ? 3 : 1.5} opacity={0.7} />
            {/* Ring 2 */}
            <Circle cx={CX} cy={CY} r={R2} fill={selectedRing === 2 ? 'rgba(245,158,11,0.1)' : 'transparent'} stroke={selectedRing === 2 ? Colors.targetRing2 : Colors.borderLight} strokeWidth={selectedRing === 2 ? 3 : 1.5} opacity={0.8} />
            {/* Ring 1 */}
            <Circle cx={CX} cy={CY} r={R1} fill={selectedRing === 1 ? 'rgba(34,197,94,0.1)' : 'transparent'} stroke={selectedRing === 1 ? Colors.targetRing1 : Colors.borderLight} strokeWidth={selectedRing === 1 ? 3 : 1.5} opacity={0.9} />

            {/* Center dot */}
            <Circle
              cx={CX} cy={CY} r={R0}
              fill={selectedDirection === 'Center' && selectedRing === 0 ? Colors.targetCenter : 'rgba(0,212,170,0.25)'}
              stroke={Colors.accent}
              strokeWidth={2}
            />
            <SvgText x={CX} y={CY + 5} textAnchor="middle" fontSize={10} fontWeight="700" fill={Colors.white}>
              PIN
            </SvgText>

            {/* Direction labels */}
            {DIRECTION_LABELS.map(({ label, angle }) => {
              const rad = (angle * Math.PI) / 180;
              const textR = 112;
              const x = CX + textR * Math.cos(rad);
              const y = CY + textR * Math.sin(rad) + 3;
              return (
                <SvgText key={label} x={x} y={y} textAnchor="middle" fontSize={8} fontWeight="700" fill={Colors.textSecondary} letterSpacing={0.5}>
                  {label}
                </SvgText>
              );
            })}

            {/* Invisible tap overlay */}
            <Rect x={0} y={0} width={SIZE} height={SIZE} fill="rgba(255,255,255,0.01)" onPress={handleSvgPress} />

            {/* Render previous shots' impact points */}
            {previousImpactPoints.map((pt, idx) => (
              <Circle
                key={`prev-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={7}
                fill="#22C55E"
                stroke="#FFFFFF"
                strokeWidth={2.5}
                opacity={0.7}
              />
            ))}

            {/* Green dot — exact impact point */}
            {(impactPoint != null || (selectedDirection === 'Center' && selectedRing === 0)) && (
              <Circle
                cx={impactPoint ? impactPoint.x : CX}
                cy={impactPoint ? impactPoint.y : CY}
                r={7.5}
                fill="#22C55E"
                stroke="#FFFFFF"
                strokeWidth={2.5}
              />
            )}
          </Svg>
        </Animated.View>
      </GestureDetector>

      {/* Ring selectors */}
      <View style={styles.ringsRow}>
        {([0, 1, 2, 3] as Ring[]).map((r) => (
          <TouchableOpacity
            key={r}
            style={[
              styles.ringBtn,
              { borderColor: RING_COLORS[r] },
              selectedRing === r && { backgroundColor: RING_COLORS[r] + '33' },
            ]}
            disabled={readOnly}
            onPress={() => {
              onRingChange?.(r);
              if (r === 0) {
                onDirectionChange?.('Center');
                onImpactPointChange?.({ x: CX, y: CY });
              }
            }}
            activeOpacity={0.7}
          >
            <View style={[styles.ringDot, { backgroundColor: RING_COLORS[r] }]} />
            <Text style={[styles.ringLabel, selectedRing === r && { color: RING_COLORS[r] }]}>
              {r === 0 ? 'Center' : `Ring ${r}`}
            </Text>
            <Text style={styles.ringDesc}>
              {r === 0 ? 'Perfect' : r === 1 ? 'Very Close' : r === 2 ? 'Acceptable' : 'Poor Miss'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.md,
    overflow: 'hidden',
  },
  title: {
    ...Typography.headingLarge,
    color: Colors.textPrimary,
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  svgWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.md,
  },
  ringsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  ringBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    backgroundColor: Colors.card,
    minWidth: 80,
    gap: 2,
  },
  ringDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  ringLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  ringDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
});

export default TargetDiagram;
