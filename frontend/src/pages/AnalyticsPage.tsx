import { useState } from 'react';
import { Page, Layout, Card, Text, Tabs } from '@shopify/polaris';
import { useRevenue, useConversion, useGeographic } from '@/hooks/useAnalytics';
import { RevenueChart } from '@/components/analytics/RevenueChart';
import { ConversionChart } from '@/components/analytics/ConversionChart';
import { GeographicMap } from '@/components/analytics/GeographicMap';
import { SalesComparisonChart } from '@/components/analytics/SalesComparisonChart';
import type { Period } from '@/utils/date-helpers';
import { getDateRangePresets } from '@/utils/date-helpers';

const periodTabs = getDateRangePresets().map((p) => ({
  id: p.value,
  content: p.label,
}));

export function AnalyticsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<number>(2);
  const period: Period = periodTabs[selectedPeriod]?.id as Period || '30days';

  const { data: revenue, isLoading: revenueLoading } = useRevenue(period);
  const { data: conversion, isLoading: conversionLoading } = useConversion(period);
  const { data: geographic, isLoading: geoLoading } = useGeographic(period);

  return (
    <Page title="Sales Analytics" subtitle="Detailed revenue and performance data">
      <Layout>
        <Layout.Section>
          <Card padding="400">
            <Tabs
              tabs={periodTabs}
              selected={selectedPeriod}
              onSelect={setSelectedPeriod}
            />
          </Card>
        </Layout.Section>

        <Layout.Section>
          <RevenueChart data={revenue?.revenue || []} loading={revenueLoading} title="Revenue Trends" />
        </Layout.Section>

        <Layout.Section variant="oneHalf">
          <ConversionChart data={conversion} loading={conversionLoading} />
        </Layout.Section>

        <Layout.Section variant="oneHalf">
          <GeographicMap data={geographic || []} loading={geoLoading} />
        </Layout.Section>

        <Layout.Section>
          <SalesComparisonChart period={period} />
        </Layout.Section>
      </Layout>
    </Page>
  );
}
