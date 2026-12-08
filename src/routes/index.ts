import { createRouter, createWebHistory } from 'vue-router';
import LoginPage from '../modules/auth/pages/LoginPage.vue';
import { getToken } from '../shared/auth/session';

// O login vai no pacote principal (é a porta de entrada). As outras páginas
// são baixadas só quando abertas: assim o login não carrega o ApexCharts,
// que fica no pacote do dashboard.
const RegisterPage = () => import('../modules/auth/pages/RegisterPage.vue');
const ForgotPasswordPage = () =>
  import('../modules/auth/pages/ForgotPasswordPage.vue');
const DashboardPage = () =>
  import('../modules/dashboard/pages/DashboardPage.vue');
const AccountPage = () => import('../modules/account/pages/AccountPage.vue');
const CreditCardsPage = () =>
  import('../modules/creditCard/pages/CreditCardsPage.vue');
const BudgetPage = () => import('../modules/budget/pages/BudgetPage.vue');
const AppLayout = () => import('../components/layout/AppLayout.vue');

const routes = [
  {
    path: '/auth',
    name: 'Auth',
    component: LoginPage,
  },
  {
    path: '/register',
    name: 'Register',
    component: RegisterPage,
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: ForgotPasswordPage,
  },
  {
    path: '/',
    component: AppLayout,
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      { path: 'dashboard', name: 'Dashboard', component: DashboardPage },
      { path: 'cards', name: 'Cards', component: CreditCardsPage },
      { path: 'budget', name: 'Budget', component: BudgetPage },
      { path: 'account', name: 'Account', component: AccountPage },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, _from, next) => {
  if (to.meta.requiresAuth && !getToken()) {
    next('/auth');
  } else {
    next();
  }
});

export default router;
