import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { Layout } from '@/components/layout';
import Home from '@/pages/home';
import Login from '@/pages/login';
import Register from '@/pages/register';
import GameDetail from '@/pages/game-detail';
import WalletPage from '@/pages/wallet';
import DepositPage from '@/pages/deposit';
import OrdersPage from '@/pages/orders';
import OrderDetail from '@/pages/order-detail';
import ProfilePage from '@/pages/profile';
import NotificationsPage from '@/pages/notifications';
import ProductDetail from '@/pages/product-detail';
import ContactPage from '@/pages/contact';
import PrivacyPage from '@/pages/privacy';
import TermsPage from '@/pages/terms';

import AdminDashboard from '@/pages/admin/dashboard';
import AdminUsers from '@/pages/admin/users';
import AdminGames from '@/pages/admin/games';
import AdminPackages from '@/pages/admin/packages';
import AdminOrders from '@/pages/admin/orders';
import AdminDeposits from '@/pages/admin/deposits';
import AdminPaymentMethods from '@/pages/admin/payment-methods';
import AdminSettings from '@/pages/admin/settings';
import AdminProducts from '@/pages/admin/products';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/games" component={AdminGames} />
      <Route path="/admin/packages/:gameId" component={AdminPackages} />
      <Route path="/admin/orders" component={AdminOrders} />
      <Route path="/admin/deposits" component={AdminDeposits} />
      <Route path="/admin/payment-methods" component={AdminPaymentMethods} />
      <Route path="/admin/settings" component={AdminSettings} />
      <Route path="/admin/products" component={AdminProducts} />

      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/login" component={Login} />
            <Route path="/register" component={Register} />
            <Route path="/games/:gameId" component={GameDetail} />
            <Route path="/products/:productId" component={ProductDetail} />
            <Route path="/wallet" component={WalletPage} />
            <Route path="/deposit" component={DepositPage} />
            <Route path="/orders" component={OrdersPage} />
            <Route path="/orders/:orderId" component={OrderDetail} />
            <Route path="/profile" component={ProfilePage} />
            <Route path="/notifications" component={NotificationsPage} />
            <Route path="/contact" component={ContactPage} />
            <Route path="/privacy" component={PrivacyPage} />
            <Route path="/terms" component={TermsPage} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
