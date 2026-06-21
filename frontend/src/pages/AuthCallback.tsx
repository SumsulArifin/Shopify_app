import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Spinner, Text, Page, LegacyCard, Layout } from '@shopify/polaris';
import { useAuthStore } from '@/store/auth-store';

export function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const token = searchParams.get('token');
    const refreshToken = searchParams.get('refresh_token');
    const shop = searchParams.get('shop');
    const error = searchParams.get('error');

    if (error) {
      window.location.href = `/auth/install${shop ? `?shop=${shop}` : ''}`;
      return;
    }

    if (token && shop) {
      localStorage.setItem('access_token', token);
      if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
      }
      setAuth({
        shop,
        user: { id: '', email: '', name: '' },
      });
      navigate('/dashboard', { replace: true });
    } else {
      window.location.href = `/auth/install${shop ? `?shop=${shop}` : ''}`;
    }
  }, [searchParams, navigate, setAuth]);

  return (
    <Page>
      <Layout>
        <LegacyCard sectioned>
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <Spinner size="large" />
            <div style={{ marginTop: '16px' }}>
              <Text variant="headingLg" as="h2">
                Completing authentication...
              </Text>
            </div>
          </div>
        </LegacyCard>
      </Layout>
    </Page>
  );
}
