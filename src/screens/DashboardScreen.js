
 // Caminho: src/screens/DashboardScreen.js

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getReportSummaryFromApi } from '../services/api';
import { colors, spacing, radius, brl } from '../theme';
import {
  Kpi,
  BarChart,
  Donut,
  RankBars,
  CHART_COLORS,
} from '../components/Charts';

const PERIOD_OPTIONS = [
  { label: '7 dias', value: 7 },
  { label: '30 dias', value: 30 },
];

const PAYMENT_LABELS = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao: 'Cartão',
};

function getErrorMessage(error) {
  return error?.message || 'Não foi possível carregar as vendas.';
}

function getSaleDate(sale) {
  if (sale.createdAt?.toDate) {
    return sale.createdAt.toDate();
  }

  if (sale.createdAt instanceof Date) {
    return sale.createdAt;
  }

  if (typeof sale.createdAt === 'string') {
    const date = new Date(sale.createdAt);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDay(date) {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
}

function SectionTitle({ title, subtitle, icon }) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={20} color={colors.primaryDark} />
      </View>

      <View style={styles.sectionHeadingText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

function ChartCard({ children, style }) {
  return <View style={[styles.chartCard, style]}>{children}</View>;
}

export default function DashboardScreen() {
  const [period, setPeriod] = useState(7);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadSales() {
      setLoading(true);
      setError('');

      try {
        const result = await getReportSummaryFromApi(period);

        if (active) {
          setSales(Array.isArray(result.sales) ? result.sales : []);
        }
      } catch (err) {
        if (active) {
          setSales([]);
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSales();

    return () => {
      active = false;
    };
  }, [period]);

  const aggregates = useMemo(() => {
    const today = dateKey(new Date());

    const validSales = sales
      .map((sale) => ({
        ...sale,
        parsedDate: getSaleDate(sale),
        safeTotal: Number(sale.total),
      }))
      .filter(
        (sale) =>
          sale.parsedDate &&
          Number.isFinite(sale.safeTotal) &&
          sale.safeTotal >= 0
      );

    const revenueCents = validSales.reduce(
      (sum, sale) => sum + Math.round(sale.safeTotal * 100),
      0
    );

    const todaysSales = validSales.filter(
      (sale) => dateKey(sale.parsedDate) === today
    );

    const paymentCounts = {
      dinheiro: 0,
      pix: 0,
      cartao: 0,
    };

    const dailyRevenue = new Map();
    const productRanking = new Map();

    validSales.forEach((sale) => {
      const key = dateKey(sale.parsedDate);

      dailyRevenue.set(
        key,
        (dailyRevenue.get(key) || 0) +
          Math.round(sale.safeTotal * 100)
      );

      if (
        Object.prototype.hasOwnProperty.call(
          paymentCounts,
          sale.payment
        )
      ) {
        paymentCounts[sale.payment] += 1;
      }

      (Array.isArray(sale.items) ? sale.items : []).forEach((item) => {
        const qty = Number(item.qty);

        if (
          !item.productId ||
          !Number.isSafeInteger(qty) ||
          qty <= 0
        ) {
          return;
        }

        const previous = productRanking.get(item.productId);

        productRanking.set(item.productId, {
          productId: item.productId,
          name: String(item.name || 'Produto sem nome'),
          qty: (previous?.qty || 0) + qty,
        });
      });
    });

    const dailyChart = [];

    for (let offset = period - 1; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      const key = dateKey(date);

      dailyChart.push({
        key,
        label: formatDay(date),
        value: (dailyRevenue.get(key) || 0) / 100,
      });
    }

    const paymentData = Object.entries(paymentCounts).map(
      ([key, value], index) => ({
        label: PAYMENT_LABELS[key],
        value,
        color: CHART_COLORS[index],
      })
    );

    const ranking = [...productRanking.values()]
      .sort(
        (a, b) =>
          b.qty - a.qty ||
          a.name.localeCompare(b.name, 'pt-BR')
      )
      .slice(0, 5);

    const totalSales = validSales.length;

    return {
      revenue: revenueCents / 100,
      todayCount: todaysSales.length,
      totalSales,
      averageTicket:
        totalSales > 0
          ? revenueCents / 100 / totalSales
          : 0,
      dailyChart,
      paymentData,
      paymentTotal: Object.values(paymentCounts).reduce(
        (sum, count) => sum + count,
        0
      ),
      ranking,
    };
  }, [sales, period]);

  if (loading) {
    return (
      <View style={styles.loadingState}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>
          Preparando seu painel...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>Bem-vinda à sua floricultura</Text>
          <Text style={styles.title}>Visão geral 🌷</Text>
          <Text style={styles.subtitle}>
            Acompanhe o desempenho das suas vendas e dos seus produtos.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="flower-outline"
            size={28}
            color={colors.primaryDark}
          />
        </View>
      </View>

      <View style={styles.periodArea}>
        <Text style={styles.periodTitle}>Período do painel</Text>

        <View style={styles.periodControl}>
          {PERIOD_OPTIONS.map((option) => {
            const selected = period === option.value;

            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setPeriod(option.value)}
                style={[
                  styles.periodButton,
                  selected && styles.periodButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    selected && styles.periodButtonTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons
            name="alert-circle-outline"
            size={22}
            color="#B91C1C"
          />

          <View style={styles.errorTextGroup}>
            <Text style={styles.errorTitle}>
              Não foi possível carregar os dados
            </Text>

            <Text style={styles.errorMessage}>{error}</Text>

            <Pressable
              onPress={() => setPeriod((current) => current === 7 ? 30 : 7)}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.kpiGrid}>
        <Kpi
          title="Faturamento do período"
          value={brl(aggregates.revenue)}
          icon="R$"
          subtitle={`${period} dias`}
          color={colors.primaryDark}
        />

        <Kpi
          title="Vendas de hoje"
          value={String(aggregates.todayCount)}
          icon="🛍"
          subtitle="Vendas registradas hoje"
          color="#A58ACB"
        />

        <Kpi
          title="Número de vendas"
          value={String(aggregates.totalSales)}
          icon="#"
          subtitle={`Últimos ${period} dias`}
          color="#8B70B5"
        />

        <Kpi
          title="Ticket médio"
          value={brl(aggregates.averageTicket)}
          icon="↗"
          subtitle="Por venda"
          color="#B18ACB"
        />
      </View>

      {!error && aggregates.totalSales === 0 ? (
        <View style={styles.emptyPanel}>
          <Text style={styles.emptyEmoji}>💐</Text>

          <Text style={styles.emptyTitle}>
            Seu painel está florescendo!
          </Text>

          <Text style={styles.emptyDescription}>
            Quando você registrar suas primeiras vendas, o faturamento
            e os gráficos aparecerão aqui. Você também pode trocar
            o período para consultar os últimos 30 dias.
          </Text>
        </View>
      ) : null}

      {!error && aggregates.totalSales > 0 ? (
        <>
          <ChartCard>
            <SectionTitle
              title="Faturamento por dia"
              subtitle="Valor vendido em cada dia do período"
              icon="bar-chart-outline"
            />

            <View style={styles.chartSummary}>
              <Text style={styles.chartSummaryLabel}>
                Total no período
              </Text>

              <Text style={styles.chartSummaryValue}>
                {brl(aggregates.revenue)}
              </Text>
            </View>

            <BarChart data={aggregates.dailyChart} />
          </ChartCard>

          <ChartCard>
            <SectionTitle
              title="Formas de pagamento"
              subtitle="Quantidade de vendas por modalidade"
              icon="pie-chart-outline"
            />

            {aggregates.paymentTotal > 0 ? (
              <Donut
                data={aggregates.paymentData}
                total={aggregates.paymentTotal}
              />
            ) : (
              <Text style={styles.noPaymentData}>
                Ainda não há pagamentos válidos para mostrar.
              </Text>
            )}
          </ChartCard>

          <ChartCard>
            <SectionTitle
              title="Produtos mais vendidos"
              subtitle="Ranking por unidades vendidas"
              icon="trophy-outline"
            />

            <RankBars data={aggregates.ranking} />
          </ChartCard>
        </>
      ) : null}

      <View style={styles.footer}>
        <Ionicons
          name="cloud-done-outline"
          size={16}
          color={colors.textSecondary}
        />

        <Text style={styles.footerText}>
          Dados da floricultura carregados pela API.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl || 32,
    gap: spacing.lg,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },

  headerText: {
    flex: 1,
  },

  greeting: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
  },

  title: {
    marginTop: spacing.xs,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
    color: colors.text,
  },

  subtitle: {
    marginTop: spacing.xs,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },

  headerIcon: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },

  periodArea: {
    gap: spacing.sm,
  },

  periodTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },

  periodControl: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: 4,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },

  periodButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },

  periodButtonSelected: {
    backgroundColor: colors.surface,
    elevation: 1,
  },

  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  periodButtonTextSelected: {
    color: colors.primaryDark,
    fontWeight: '800',
  },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },

  errorTextGroup: {
    flex: 1,
    gap: spacing.xs,
  },

  errorTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991B1B',
  },

  errorMessage: {
    fontSize: 13,
    lineHeight: 19,
    color: '#7F1D1D',
  },

  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: '#FEE2E2',
    marginTop: 4,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
  },

  chartCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.lg,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionHeadingText: {
    flex: 1,
    gap: 3,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },

  sectionSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },

  chartSummary: {
    gap: 4,
  },

  chartSummaryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },

  chartSummaryValue: {
    fontSize: 23,
    fontWeight: '800',
    color: colors.primaryDark,
  },

  noPaymentData: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.textSecondary,
    paddingVertical: spacing.lg,
  },

  emptyPanel: {
    alignItems: 'center',
    padding: spacing.xl || 24,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },

  emptyEmoji: {
    fontSize: 44,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    color: colors.text,
  },

  emptyDescription: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    color: colors.textSecondary,
  },

  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.md,
  },

  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },

  footerText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
});
