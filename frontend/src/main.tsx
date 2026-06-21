import React, { Component, type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider, Text } from '@shopify/polaris';
import '@shopify/polaris/build/esm/styles.css';
import './index.css';
import enTranslations from '@shopify/polaris/locales/en.json';
import { HelmetProvider } from 'react-helmet-async';
import * as Sentry from '@sentry/react';
import axios from 'axios';
import App from './App';

class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { hasError: false, error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return <div style={{ padding: 40 }}><Text variant="headingLg" as="h1">Something went wrong</Text><Text variant="bodyMd" as="p" tone="subdued">{this.state.error?.message}</Text></div>;
    }
    return this.props.children;
  }
}

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  integrations: [Sentry.browserTracingIntegration()],
  tracesSampleRate: 0.1,
});

async function initAuth() {
  if (!localStorage.getItem('access_token')) {
    try {
      const { data } = await axios.get('/api/auth/dev-token', { params: { shop: 'test-store.myshopify.com' } });
      localStorage.setItem('access_token', data.accessToken);
      localStorage.setItem('refresh_token', data.refreshToken);
    } catch {
      // dev-token not available, user will need to authenticate normally
    }
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

initAuth().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <QueryClientProvider client={queryClient}>
            <AppProvider i18n={enTranslations}>
              <HelmetProvider>
                <App />
              </HelmetProvider>
            </AppProvider>
          </QueryClientProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </React.StrictMode>,
  );
});
