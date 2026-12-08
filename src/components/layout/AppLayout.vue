<template>
  <div class="min-h-screen bg-page text-ink">
    <aside
      class="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-card p-4 md:flex"
      aria-label="Menu principal"
    >
      <router-link
        :to="{ name: 'Dashboard', query: monthQuery }"
        class="mb-6 flex items-center gap-2.5 rounded-lg px-2 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <span
          class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white"
          aria-hidden="true"
          >R$</span
        >
        <span class="font-semibold">Expense Control</span>
      </router-link>

      <button
        type="button"
        @click="openNew = true"
        title="Novo lançamento (N)"
        class="mb-6 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card transition"
      >
        <svg v-bind="iconAttrs" class="h-4 w-4" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Novo lançamento
      </button>

      <nav class="flex flex-1 flex-col gap-1">
        <router-link
          v-for="item in navItems"
          :key="item.name"
          :to="item.to"
          :aria-current="isActive(item.name) ? 'page' : undefined"
          :class="
            isActive(item.name)
              ? 'bg-emerald-500/10 text-accent'
              : 'text-ink-soft hover:bg-hover hover:text-ink'
          "
          class="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
        >
          <svg v-bind="iconAttrs" class="h-5 w-5" aria-hidden="true">
            <path v-for="d in item.icon" :key="d" :d="d" />
          </svg>
          {{ item.label }}
        </router-link>
      </nav>

      <div class="flex items-center gap-2 border-t border-line pt-4">
        <ThemeToggle />
        <button
          type="button"
          @click="logout()"
          :disabled="loggingOut"
          title="Sair da conta"
          class="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line-strong px-3 text-sm font-medium text-ink-soft hover:border-red-500/60 hover:text-negative focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg v-bind="iconAttrs" class="h-4 w-4" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
          </svg>
          {{ loggingOut ? 'Saindo...' : 'Sair' }}
        </button>
      </div>
    </aside>

    <main class="pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-60">
      <router-view v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </router-view>
    </main>

    <nav
      class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Menu principal"
    >
      <template v-for="(item, index) in navItems" :key="item.name">
        <div v-if="index === 2" class="flex items-start justify-center">
          <button
            type="button"
            @click="openNew = true"
            aria-label="Novo lançamento"
            class="-mt-5 inline-flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/30 hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card transition"
          >
            <svg
              v-bind="iconAttrs"
              stroke-width="2.5"
              class="h-6 w-6"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
        <router-link
          :to="item.to"
          :aria-current="isActive(item.name) ? 'page' : undefined"
          :class="isActive(item.name) ? 'text-accent' : 'text-ink-muted'"
          class="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium focus:outline-none focus-visible:bg-hover"
        >
          <svg v-bind="iconAttrs" class="h-5 w-5" aria-hidden="true">
            <path v-for="d in item.icon" :key="d" :d="d" />
          </svg>
          {{ item.label }}
        </router-link>
      </template>
    </nav>

    <Modal v-model="openNew" title="Novo Lançamento">
      <ExpenseForm @saved="openNew = false" @cancel="openNew = false" />
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, type RouteLocationRaw } from 'vue-router';
import Modal from '../ui/Modal.vue';
import ThemeToggle from '../ui/ThemeToggle.vue';
import ExpenseForm from '../transactions/ExpenseForm.vue';
import { useAuth } from '../../composables/useAuth';
import { MONTH_QUERY } from '../../composables/useSelectedMonth';
import { shouldIgnoreShortcut } from '../../shared/utils/keyboard';

const route = useRoute();
const { logout, loggingOut } = useAuth();
const openNew = ref(false);

const iconAttrs = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

const monthQuery = computed(() => {
  const month = route.query[MONTH_QUERY];
  return typeof month === 'string' ? { [MONTH_QUERY]: month } : {};
});

interface NavItem {
  name: string;
  label: string;
  to: RouteLocationRaw;
  icon: string[];
}

const navItems = computed<NavItem[]>(() => [
  {
    name: 'Dashboard',
    label: 'Painel',
    to: { name: 'Dashboard', query: monthQuery.value },
    icon: ['M3 12 12 3l9 9', 'M5 10v10h14V10', 'M10 20v-6h4v6'],
  },
  {
    name: 'Cards',
    label: 'Cartões',
    to: { name: 'Cards', query: monthQuery.value },
    icon: [
      'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
      'M3 10h18',
      'M7 15h3',
    ],
  },
  {
    name: 'Budget',
    label: 'Orçamento',
    to: { name: 'Budget', query: monthQuery.value },
    icon: [
      'M21 12a9 9 0 1 1-9-9',
      'M21 12h-9V3',
      'M15 3.5A9 9 0 0 1 20.5 9H15Z',
    ],
  },
  {
    name: 'Account',
    label: 'Conta',
    to: { name: 'Account' },
    icon: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4 21a8 8 0 0 1 16 0'],
  },
]);

function isActive(name: string) {
  return route.name === name;
}

function onShortcut(e: KeyboardEvent) {
  if (openNew.value || shouldIgnoreShortcut(e)) return;
  if (e.key !== 'n' && e.key !== 'N') return;
  e.preventDefault();
  openNew.value = true;
}

onMounted(() => window.addEventListener('keydown', onShortcut));
onUnmounted(() => window.removeEventListener('keydown', onShortcut));
</script>
