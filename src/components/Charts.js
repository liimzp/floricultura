
// Caminho: src/components/Charts.js

import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';

import Svg, {
  Circle,
  Line,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { colors, spacing, radius } from '../theme';

const CHART_COLORS = [
  '#9B7ACB',
  '#B69AD8',
  '#7953A8',
  '#D2BDEB',
  '#A98BCF',
];

export function Kpi({
  title,
  value,
  icon,
  subtitle,
  color = colors.primary,
}) {
  return (
    <View style={styles.kpi}>
      <View style={styles.kpiTop}>
        <Text style={styles.kpiTitle} numberOfLines={2}>
          {title}
        </Text>

        <View
          style={[
            styles.kpiIcon,
            { backgroundColor: `${color}18` },
          ]}
        >
          <Text style={[styles.kpiEmoji, { color }]}>
            {icon}
          </Text>
        </View>
      </View>

      <Text
        style={styles.kpiValue}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
      >
        {value}
      </Text>

      {subtitle ? (
        <Text style={styles.kpiSubtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function BarChart({ data = [] }) {
  const width = Math.max(300, data.length * 43 + 24);
  const height = 210;
  const left = 12;
  const right = width - 12;
  const top = 22;
  const bottom = 160;
  const chartHeight = bottom - top;

  const maxValue = Math.max(
    1,
    ...data.map((item) => Number(item.value) || 0)
  );

  const slot = (right - left) / Math.max(data.length, 1);
  const barWidth = Math.min(25, slot * 0.58);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      <Svg width={width} height={height}>
        {[0, 0.5, 1].map((fraction) => {
          const y = bottom - chartHeight * fraction;

          return (
            <Line
              key={fraction}
              x1={left}
              y1={y}
              x2={right}
              y2={y}
              stroke={colors.border}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          );
        })}

        {data.map((item, index) => {
          const value = Math.max(0, Number(item.value) || 0);
          const barHeight = (value / maxValue) * chartHeight;
          const x = left + index * slot + (slot - barWidth) / 2;
          const y = bottom - barHeight;

          return (
            <React.Fragment key={item.key || item.label}>
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(2, barHeight)}
                rx={5}
                fill={colors.primary}
              />

              <SvgText
                x={x + barWidth / 2}
                y={bottom + 21}
                fontSize={10}
                fill={colors.textSecondary}
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </ScrollView>
  );
}

export function Donut({ data = [], total = 0 }) {
  const size = 190;
  const strokeWidth = 23;
  const center = size / 2;
  const radiusValue = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radiusValue;

  const positiveData = data.filter(
    (item) => Number(item.value) > 0
  );

  let accumulated = 0;

  return (
    <View style={styles.donutContainer}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radiusValue}
          fill="none"
          stroke={colors.border}
          strokeWidth={strokeWidth}
        />

        {positiveData.map((item, index) => {
          const value = Number(item.value);
          const segmentLength =
            (value / Math.max(total, 1)) * circumference;

          const offset = accumulated;
          accumulated += segmentLength;

          return (
            <Circle
              key={item.label}
              cx={center}
              cy={center}
              r={radiusValue}
              fill="none"
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth={strokeWidth}
              strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
              strokeDashoffset={circumference / 4 - offset}
              strokeLinecap="butt"
            />
          );
        })}

        <SvgText
          x={center}
          y={center - 4}
          fontSize={23}
          fontWeight="bold"
          fill={colors.text}
          textAnchor="middle"
        >
          {String(total)}
        </SvgText>

        <SvgText
          x={center}
          y={center + 17}
          fontSize={11}
          fill={colors.textSecondary}
          textAnchor="middle"
        >
          vendas
        </SvgText>
      </Svg>

      <View style={styles.legend}>
        {data.map((item, index) => {
          const percentage = total > 0
            ? Math.round((item.value / total) * 100)
            : 0;

          return (
            <View key={item.label} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  {
                    backgroundColor:
                      item.color || CHART_COLORS[index % CHART_COLORS.length],
                  },
                ]}
              />

              <View style={styles.legendTextGroup}>
                <Text style={styles.legendLabel} numberOfLines={1}>
                  {item.label}
                </Text>

                <Text style={styles.legendValue}>
                  {item.value} ({percentage}%)
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function RankBars({ data = [] }) {
  const maxValue = Math.max(
    1,
    ...data.map((item) => Number(item.qty) || 0)
  );

  if (data.length === 0) {
    return (
      <View style={styles.emptyRank}>
        <Text style={styles.emptyRankEmoji}>💐</Text>
        <Text style={styles.emptyRankTitle}>
          Ainda não há flores vendidas
        </Text>
        <Text style={styles.emptyRankText}>
          As vendas dos seus produtos aparecerão neste ranking.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.rankList}>
      {data.map((item, index) => {
        const percentage = Math.max(
          0,
          Math.min(100, (item.qty / maxValue) * 100)
        );

        return (
          <View key={item.productId || item.name} style={styles.rankItem}>
            <View style={styles.rankHeader}>
              <View style={styles.rankNameGroup}>
                <Text style={styles.rankPosition}>
                  {index + 1}
                </Text>

                <Text style={styles.rankName} numberOfLines={2}>
                  {item.name}
                </Text>
              </View>

              <Text style={styles.rankQty}>
                {item.qty} un.
              </Text>
            </View>

            <View style={styles.rankTrack}>
              <View
                style={[
                  styles.rankFill,
                  { width: `${percentage}%` },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export { CHART_COLORS };

const styles = StyleSheet.create({
  kpi: {
    flex: 1,
    minWidth: 0,
    minHeight: 142,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  kpiTitle: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiEmoji: {
    fontSize: 17,
    fontWeight: '800',
  },
  kpiValue: {
    marginTop: spacing.md,
    fontSize: 23,
    fontWeight: '800',
    color: colors.text,
  },
  kpiSubtitle: {
    marginTop: spacing.xs,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textSecondary,
  },
  donutContainer: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  legend: {
    width: '100%',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  legendTextGroup: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
  },
  legendValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  rankList: {
    gap: spacing.lg,
  },
  rankItem: {
    gap: spacing.sm,
  },
  rankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rankNameGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rankPosition: {
    width: 27,
    height: 27,
    overflow: 'hidden',
    textAlign: 'center',
    textAlignVertical: 'center',
    borderRadius: 9,
    backgroundColor: colors.primaryLight,
    color: colors.primaryDark,
    fontWeight: '800',
    fontSize: 12,
  },
  rankName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  rankQty: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  rankTrack: {
    height: 8,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  rankFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  emptyRank: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  emptyRankEmoji: {
    fontSize: 32,
  },
  emptyRankTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  emptyRankText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
