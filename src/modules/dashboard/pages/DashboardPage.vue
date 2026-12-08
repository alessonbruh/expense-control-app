<template>
  <div class="p-4 sm:p-6">
    <header class="mb-6 flex min-w-0 items-center gap-3">
      <router-link
        :to="{ name: 'Account' }"
        class="flex h-12 w-12 shrink-0 select-none items-center justify-center rounded-full bg-emerald-600 text-lg font-semibold text-white hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-page transition"
        :title="
          user ? `Minha conta: ${user.name} (${user.email})` : 'Minha conta'
        "
        aria-label="Minha conta"
      >
        <span v-if="initials">{{ initials }}</span>
        <svg
          v-else
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="h-6 w-6"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </router-link>
      <div class="min-w-0">
        <h1 class="truncate text-2xl font-bold sm:text-3xl">
          {{ displayName ? `Olá, ${displayName}!` : 'Olá!' }}
        </h1>
        <p class="truncate text-sm text-ink-muted sm:text-base">
          Bem-vindo ao seu painel de controle financeiro!
        </p>
      </div>
    </header>

    <!-- Aviso: sem códigos não há como recuperar a senha -->
    <Transition name="expand">
      <div
        v-if="recoveryRemaining !== null && recoveryRemaining <= 2"
        class="mb-6 flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        role="status"
      >
        <p class="text-sm text-ink-soft">
          <strong class="text-ink">
            {{ recoveryWarning }}
          </strong>
          Sem eles, não será possível redefinir sua senha se você esquecê-la.
        </p>
        <button
          type="button"
          @click="openRecoveryModal = true"
          class="h-9 shrink-0 cursor-pointer rounded-lg bg-amber-500 px-4 text-sm font-medium text-slate-950 hover:bg-amber-400 transition"
        >
          Gerar códigos
        </button>
      </div>
    </Transition>

    <MonthNavigator
      class="mb-6"
      :month="selectedMonth"
      :disabled="loading"
      @change="setMonth"
    />

    <!-- No celular: Receitas e Despesas lado a lado, Saldo na linha toda -->
    <div class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
      <div
        v-for="(card, index) in cards"
        :key="card.label"
        :class="card.label === 'Saldo' ? 'col-span-2 md:col-span-1' : ''"
        class="min-w-0 rounded-xl border border-line bg-card p-3 sm:p-4"
      >
        <h2 class="text-ink-muted text-sm">{{ card.label }}</h2>
        <div
          v-if="loading"
          class="mt-2 h-8 w-28 max-w-full rounded bg-skeleton animate-pulse"
        ></div>
        <p
          v-else
          :class="card.color"
          :style="{ animationDelay: `${index * 60}ms` }"
          class="animate-fade-up truncate text-lg font-semibold tabular-nums sm:text-2xl"
        >
          {{ formatCurrency(card.value) }}
        </p>
        <!-- Altura fixa: a linha aparece sem empurrar o layout -->
        <p class="mt-0.5 h-4 truncate text-xs text-ink-muted">
          <Transition name="fade">
            <span v-if="!loading && card.delta" :title="card.delta.title">
              <span :class="deltaToneClass[card.delta.tone]">
                <span aria-hidden="true">{{ card.delta.arrow }}</span>
                {{ card.delta.text }}
              </span>
              vs {{ comparisonLabel }}
            </span>
          </Transition>
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-card border border-line rounded-xl p-4">
        <h2 class="font-semibold mb-4">Distribuição de Despesas do Mês</h2>

        <div
          v-if="loading"
          class="mx-auto h-[300px] w-[300px] max-w-full rounded-full bg-skeleton animate-pulse"
        ></div>
        <p
          v-else-if="slices.length === 0"
          class="animate-fade-up flex h-[300px] items-center justify-center text-ink-muted"
        >
          Nenhuma despesa neste mês.
        </p>
        <ExpenseDonutChart
          v-else
          class="animate-fade-up"
          :slices="slices"
          :total="expenseTotal"
          @select="selectedCategories = $event"
        />
      </div>

      <!-- Lançamentos do mês, filtrados pelas fatias selecionadas no gráfico -->
      <div class="bg-card border border-line rounded-xl p-4">
        <div v-if="loading" class="space-y-3">
          <div class="h-5 w-40 rounded bg-skeleton animate-pulse"></div>
          <div
            v-for="n in 5"
            :key="n"
            class="h-10 rounded bg-skeleton animate-pulse"
          ></div>
        </div>
        <CategoryExpenseList
          v-else
          class="animate-fade-up"
          style="animation-delay: 80ms"
          :expenses="expenses"
          :categories="selectedCategories"
          @edit="expenseToEdit = $event"
          @delete="expenseToDelete = $event"
        />
      </div>
    </div>

    <MonthlyEvolutionCard
      class="mt-4"
      :months="evolutionMonths"
      :selected-month="selectedKey"
      :loading="loadingEvolution"
      @select="openMonth"
    />

    <Modal
      :model-value="expenseToEdit !== null"
      title="Editar Lançamento"
      @update:model-value="expenseToEdit = null"
    >
      <ExpenseForm
        v-if="expenseToEdit"
        :key="expenseToEdit.id"
        :initial="{ id: expenseToEdit.id }"
        @saved="expenseToEdit = null"
        @cancel="expenseToEdit = null"
      />
    </Modal>

    <DeleteExpenseModal
      :expense="expenseToDelete"
      @close="expenseToDelete = null"
      @deleted="expenseToDelete = null"
    />

    <RecoveryCodesModal
      v-model="openRecoveryModal"
      :remaining="recoveryRemaining"
      @generated="recoveryRemaining = $event"
    />

    <footer class="mt-8 pb-2 text-center text-xs text-ink-muted">
      © {{ new Date().getFullYear() }} Desenvolvido por
      <a
        href="https://github.com/alessonbruh"
        target="_blank"
        rel="noopener noreferrer"
        class="font-medium text-ink-soft hover:underline"
        >Alesson Bruno</a
      >
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, ref, watch } from 'vue';
import Modal from '../../../components/ui/Modal.vue';
import MonthNavigator from '../../../components/ui/MonthNavigator.vue';
import ExpenseForm from '../../../components/transactions/ExpenseForm.vue';
import { useTransactions } from '../../../composables/useTransactions';
import { useToast } from '../../../composables/useToast';
import { useCurrentUser } from '../../../composables/useCurrentUser';
import { useAnimatedNumber } from '../../../composables/useAnimatedNumber';
import { useSelectedMonth } from '../../../composables/useSelectedMonth';
import RecoveryCodesModal from '../../auth/components/RecoveryCodesModal.vue';
import { AuthService } from '../../auth/services/authService';
import { getToken } from '../../../shared/auth/session';
import {
  formatShortMonth,
  getMonthRange,
  lastMonthKeys,
  parseMonthKey,
  toDateInput,
} from '../../../shared/utils/date';
import { formatCurrency } from '../../../shared/utils/format';
import ExpenseDonutChart from '../components/ExpenseDonutChart.vue';
import CategoryExpenseList from '../components/CategoryExpenseList.vue';
import DeleteExpenseModal from '../components/DeleteExpenseModal.vue';
import MonthlyEvolutionCard from '../components/MonthlyEvolutionCard.vue';
import {
  buildMonthlyTotals,
  type MonthTotals,
} from '../utils/monthlyEvolution';
import type { ExpenseResponseDTO } from '../../expense/dto/ExpenseResponseDTO';
import {
  summarizeMonth,
  type ChartSlice,
  type ExpenseRow,
} from '../utils/summarizeMonth';

const { getTransactionsByDate, changes } = useTransactions();
const toast = useToast();
const { user, displayName, initials, ensureLoaded } = useCurrentUser();
const { selectedMonth, selectedKey, setMonth } = useSelectedMonth();

const EVOLUTION_MONTHS = 12;

const openRecoveryModal = ref(false);
const evolutionMonths = ref<MonthTotals[]>([]);
const loadingEvolution = ref(true);
// null enquanto carrega (ou se falhar): o aviso só aparece com o valor real
const recoveryRemaining = ref<number | null>(null);
const recoveryWarning = computed(() => {
  if (recoveryRemaining.value === 0)
    return 'Você não tem códigos de recuperação.';
  if (recoveryRemaining.value === 1) return 'Resta só 1 código de recuperação.';
  return `Restam só ${recoveryRemaining.value} códigos de recuperação.`;
});
const loading = ref(true);
const expenseTotal = ref(0);
const incomeTotal = ref(0);
const balance = computed(() => incomeTotal.value - expenseTotal.value);

const slices = ref<ChartSlice[]>([]);
const expenses = ref<ExpenseResponseDTO[]>([]);
const selectedCategories = ref<string[]>([]);
const expenseToDelete = ref<ExpenseRow | null>(null);
const expenseToEdit = ref<ExpenseRow | null>(null);

let monthRequest = 0;
let evolutionRequest = 0;

const animatedIncome = useAnimatedNumber(incomeTotal);
const animatedExpense = useAnimatedNumber(expenseTotal);
const animatedBalance = useAnimatedNumber(balance);

// Comparação com o mês anterior, a partir da evolução (que já termina no mês
// selecionado): não precisa de outra requisição.
type DeltaTone = 'good' | 'bad' | 'neutral';
interface CardDelta {
  arrow: string;
  text: string;
  tone: DeltaTone;
  title: string;
}

const deltaToneClass: Record<DeltaTone, string> = {
  good: 'text-accent',
  bad: 'text-negative',
  neutral: 'text-ink-soft',
};

const comparison = computed(() => {
  if (loadingEvolution.value) return null;
  const months = evolutionMonths.value;
  const current = months[months.length - 1];
  const previous = months[months.length - 2];
  if (!current || !previous || current.month !== selectedKey.value) return null;
  return { current, previous };
});

const comparisonLabel = computed(() =>
  comparison.value ? formatShortMonth(comparison.value.previous.month) : '',
);

function toneFor(diff: number, higherIsGood: boolean): DeltaTone {
  if (diff === 0) return 'neutral';
  return diff > 0 === higherIsGood ? 'good' : 'bad';
}

function arrowFor(diff: number): string {
  if (diff === 0) return '=';
  return diff > 0 ? '▲' : '▼';
}

function percentDelta(
  current: number,
  previous: number,
  higherIsGood: boolean,
): CardDelta | null {
  // Sem base no mês anterior a porcentagem não faz sentido
  if (previous <= 0) return null;
  const percent = Math.round(((current - previous) / previous) * 100);
  return {
    arrow: arrowFor(percent),
    text: percent === 0 ? 'igual' : `${Math.abs(percent)}%`,
    tone: toneFor(percent, higherIsGood),
    title: `${formatShortMonth(comparison.value!.previous.month)}: ${formatCurrency(previous)}`,
  };
}

// Saldo pode ser negativo: a diferença em reais é mais clara que porcentagem
function amountDelta(current: number, previous: number): CardDelta {
  const diff = Math.round((current - previous) * 100) / 100;
  return {
    arrow: arrowFor(diff),
    text: diff === 0 ? 'igual' : formatCurrency(Math.abs(diff)),
    tone: toneFor(diff, true),
    title: `${formatShortMonth(comparison.value!.previous.month)}: ${formatCurrency(previous)}`,
  };
}

const cards = computed(() => {
  const c = comparison.value;
  return [
    {
      label: 'Receitas',
      value: animatedIncome.value,
      color: 'text-accent',
      delta: c ? percentDelta(c.current.income, c.previous.income, true) : null,
    },
    {
      label: 'Despesas',
      value: animatedExpense.value,
      color: 'text-negative',
      delta: c
        ? percentDelta(c.current.expense, c.previous.expense, false)
        : null,
    },
    {
      label: 'Saldo',
      value: animatedBalance.value,
      color: balance.value < 0 ? 'text-negative' : 'text-info',
      delta: c ? amountDelta(c.current.balance, c.previous.balance) : null,
    },
  ];
});

const authService = new AuthService();

async function loadRecoveryStatus() {
  try {
    const { remaining } = await authService.getRecoveryCodesStatus(getToken());
    recoveryRemaining.value = remaining;
  } catch (err) {
    // Não bloqueia o dashboard: sem o status, o aviso apenas não aparece
    console.error(err);
  }
}

onBeforeMount(() => {
  loadDashboard();
  loadRecoveryStatus();
  ensureLoaded();
});

watch(selectedKey, loadDashboard);
watch(changes, loadDashboard);

function openMonth(key: string) {
  if (key === selectedKey.value) return;
  setMonth(parseMonthKey(key));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadEvolution() {
  const request = ++evolutionRequest;
  loadingEvolution.value = true;
  try {
    const months = lastMonthKeys(selectedMonth.value, EVOLUTION_MONTHS);
    const start = toDateInput(parseMonthKey(months[0]!));
    const { end } = getMonthRange(selectedMonth.value);
    const response = await getTransactionsByDate(start, end);
    if (request !== evolutionRequest) return;
    evolutionMonths.value = buildMonthlyTotals(response, months);
  } catch (err) {
    console.error(err);
    if (request === evolutionRequest)
      toast.fromError(err, 'Erro ao carregar a evolução dos meses.');
  } finally {
    if (request === evolutionRequest) loadingEvolution.value = false;
  }
}

async function loadDashboard() {
  loadEvolution();
  const request = ++monthRequest;
  loading.value = true;
  try {
    const { start, end } = getMonthRange(selectedMonth.value);
    const response = await getTransactionsByDate(start, end);
    if (request !== monthRequest) return;

    const summary = summarizeMonth(response);
    incomeTotal.value = summary.incomeTotal;
    expenseTotal.value = summary.expenseTotal;
    slices.value = summary.slices;
    expenses.value = response;
    // Dados novos: o gráfico limpa a seleção, então a lista volta a mostrar tudo
    selectedCategories.value = [];
  } catch (err) {
    console.error(err);
    if (request === monthRequest)
      toast.fromError(err, 'Erro ao carregar o dashboard.');
  } finally {
    if (request === monthRequest) loading.value = false;
  }
}
</script>
