import { Page, Layout, Card, Text, FormLayout, TextField, Button, Banner, SettingToggle, BlockStack } from '@shopify/polaris';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

export function SettingsPage() {
  const { shop, logout } = useAuthStore();
  const [refreshInterval, setRefreshInterval] = useState('30');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    localStorage.setItem('refresh_interval', refreshInterval);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <Page title="Settings" subtitle="Configure your analytics dashboard">
      <Layout>
        <Layout.Section variant="oneHalf">
          <Card padding="400">
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">Dashboard Preferences</Text>

              <FormLayout>
                <TextField
                  label="Auto-refresh interval (seconds)"
                  value={refreshInterval}
                  onChange={setRefreshInterval}
                  type="number"
                  min={10}
                  max={300}
                  autoComplete="off"
                  helpText="How often the dashboard refreshes data (10-300s)"
                />
              </FormLayout>

              {saved && (
                <Banner tone="success">
                  <Text variant="bodyMd" as="p">Settings saved successfully.</Text>
                </Banner>
              )}

              <Button variant="primary" onClick={handleSave}>
                Save Settings
              </Button>
            </BlockStack>
          </Card>

          <Card padding="400">
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">Shop Information</Text>
              <FormLayout>
                <TextField
                  label="Shop Domain"
                  value={shop || ''}
                  disabled
                  autoComplete="off"
                />
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneHalf">
          <Card padding="400">
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">Account</Text>
              <Text variant="bodyMd" as="p" tone="subdued">
                Manage your account and authentication settings.
              </Text>
              <Button tone="critical" onClick={logout}>
                Logout
              </Button>
            </BlockStack>
          </Card>

          <Card padding="400">
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">About</Text>
              <Text variant="bodyMd" as="p" tone="subdued">
                Order Analytics Dashboard v1.0.0
              </Text>
              <Text variant="bodyMd" as="p" tone="subdued">
                Built with Shopify Polaris, React, and NestJS
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
