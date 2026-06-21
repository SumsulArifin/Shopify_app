import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth-store';
import { authApi } from '@/api/endpoints';

export function useAuth() {
  const { isAuthenticated, shop, user, setAuth, logout } = useAuthStore();

  const { isLoading } = useQuery({
    queryKey: ['auth', 'verify'],
    queryFn: async () => {
      const data = await authApi.verifyToken();
      setAuth({ shop: shop || '', user: data.user });
      return data;
    },
    enabled: isAuthenticated && !user,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const installMutation = useMutation({
    mutationFn: (shopValue: string) => authApi.getInstallUrl(shopValue),
    onSuccess: (data) => {
      window.location.href = data.installUrl;
    },
  });

  return {
    isAuthenticated,
    shop,
    user,
    isLoading,
    install: installMutation.mutate,
    logout,
  };
}
