import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Navigation,
  TopBar,
  Frame,
  Loading,
} from '@shopify/polaris';
import {
  HomeIcon,
  ChartVerticalIcon,
  ProductIcon,
  TeamIcon,
  OrderIcon,
  SettingsIcon,
} from '@shopify/polaris-icons';
import { useAuth } from '@/hooks/useAuth';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: HomeIcon },
  { label: 'Analytics', path: '/analytics', icon: ChartVerticalIcon },
  { label: 'Orders', path: '/orders', icon: OrderIcon },
  { label: 'Products', path: '/products', icon: ProductIcon },
  { label: 'Customers', path: '/customers', icon: TeamIcon },
  { label: 'Settings', path: '/settings', icon: SettingsIcon },
];

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { shop, user, logout, isLoading } = useAuth();

  const currentNavItem = navItems.find((item) =>
    location.pathname.startsWith(item.path),
  );

  const navigationMarkup = (
    <Navigation location="/">
      <Navigation.Section
        items={navItems.map((item) => ({
          label: item.label,
          icon: item.icon,
          selected: currentNavItem?.path === item.path,
          onClick: () => navigate(item.path),
        }))}
      />
    </Navigation>
  );

  const userMenuMarkup = (
    <TopBar.UserMenu
      actions={[
        {
          items: [{ content: 'Logout', onAction: logout }],
        },
      ]}
      name={user?.name || shop || 'Merchant'}
      detail={shop || ''}
      initials={user?.name?.charAt(0)?.toUpperCase() || 'M'}
      avatar={undefined}
    />
  );

  const topBarMarkup = (
    <TopBar
      showNavigationToggle={false}
      userMenu={userMenuMarkup}
    />
  );

  return (
    <Frame
      topBar={topBarMarkup}
      navigation={navigationMarkup}
    >
      {isLoading && <Loading />}
      <Outlet />
    </Frame>
  );
}
