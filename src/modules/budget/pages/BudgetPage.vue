<template>
  <div class="p-4 sm:p-6">
    <header class="mb-6">
      <h1 class="text-2xl font-bold sm:text-3xl">Orçamento</h1>
      <p class="text-sm text-ink-muted sm:text-base">
        Quanto você já usou do limite de cada categoria no mês.
      </p>
    </header>

    <MonthNavigator
      class="mb-6"
      :month="selectedMonth"
      :disabled="loading"
      @change="setMonth"
    />

    <BudgetCard
      :items="budgetItems"
      :loading="loading"
      @edit="openBudgetModal = true"
    />

    <BudgetModal
      v-model="openBudgetModal"
      :budgets="budgets"
      @saved="loadBudgets"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, ref, watch } from 'vue';
import MonthNavigator from '../../../components/ui/MonthNavigator.vue';
import { useSelectedMonth } from '../../../composables/useSelectedMonth';
import { useTransactions } from '../../../composables/useTransactions';
import { useToast } from '../../../composables/useToast';
import { getMonthRange } from '../../../shared/utils/date';
import type { ExpenseResponseDTO } from '../../expense/dto/ExpenseResponseDTO';
import BudgetCard from '../components/BudgetCard.vue';
import BudgetModal from '../components/BudgetModal.vue';
import { BudgetService } from '../services/budgetService';
import type { BudgetDTO } from '../dto/BudgetDTO';
import { buildBudgetProgress } from '../utils/budgetProgress';

const budgetService = new BudgetService();
const toast = useToast();
const { getTransactionsByDate, changes } = useTransactions();
const { selectedMonth, selectedKey, setMonth } = useSelectedMonth();

const budgets = ref<BudgetDTO[]>([]);
const expenses = ref<ExpenseResponseDTO[]>([]);
const loadingBudgets = ref(true);
const loadingExpenses = ref(true);
const openBudgetModal = ref(false);
let expensesRequest = 0;

const loading = computed(() => loadingBudgets.value || loadingExpenses.value);
const budgetItems = computed(() =>
  buildBudgetProgress(budgets.value, expenses.value),
);

async function loadBudgets() {
  try {
    budgets.value = await budgetService.list();
  } catch (err) {
    toast.fromError(err, 'Erro ao carregar o orçamento.');
  } finally {
    loadingBudgets.value = false;
  }
}

async function loadExpenses() {
  const request = ++expensesRequest;
  loadingExpenses.value = true;
  try {
    const { start, end } = getMonthRange(selectedMonth.value);
    const response = await getTransactionsByDate(start, end);
    if (request === expensesRequest) expenses.value = response;
  } catch (err) {
    if (request === expensesRequest)
      toast.fromError(err, 'Erro ao carregar os gastos do mês.');
  } finally {
    if (request === expensesRequest) loadingExpenses.value = false;
  }
}

onBeforeMount(() => {
  loadBudgets();
  loadExpenses();
});
watch(selectedKey, loadExpenses);
watch(changes, loadExpenses);
</script>
