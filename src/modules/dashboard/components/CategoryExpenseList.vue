<template>
  <div class="flex h-full flex-col">
    <div
      role="tablist"
      aria-label="Tipo de lançamento"
      class="mb-4 grid grid-cols-2 gap-1 rounded-lg border border-line bg-page p-1"
    >
      <button
        v-for="option in tabs"
        :key="option.value"
        type="button"
        role="tab"
        :aria-selected="tab === option.value"
        @click="tab = option.value"
        :class="
          tab === option.value
            ? 'bg-card text-ink shadow-sm'
            : 'text-ink-muted hover:text-ink'
        "
        class="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
      >
        {{ option.label }}
        <span
          :class="tab === option.value ? option.countClass : 'text-ink-muted'"
          class="tabular-nums text-xs"
        >
          {{ option.count }}
        </span>
      </button>
    </div>

    <header class="mb-4 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="truncate font-semibold" :title="title">{{ title }}</h2>
        <p class="text-sm text-ink-muted">
          {{ rows.length }}
          {{ rows.length === 1 ? 'lançamento' : 'lançamentos' }} ·
          {{ formatCurrency(total) }}
        </p>
      </div>
      <Transition name="fade">
        <span
          v-if="isFiltered"
          class="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-accent"
        >
          Filtrado
        </span>
      </Transition>
    </header>

    <p
      v-if="tab === 'expense' && !categories.length && rows.length"
      class="mb-3 text-xs text-ink-muted"
    >
      Clique numa fatia do gráfico para ver só uma categoria.
    </p>

    <p
      v-if="rows.length === 0"
      class="flex flex-1 items-center justify-center py-10 text-ink-muted"
    >
      {{
        tab === 'income'
          ? 'Nenhuma receita neste mês.'
          : 'Nenhuma despesa neste mês.'
      }}
    </p>

    <TransitionGroup
      v-else
      tag="ul"
      name="list"
      class="-mx-1 max-h-[300px] divide-y divide-line overflow-y-auto overflow-x-hidden px-1"
    >
      <li
        v-for="row in rows"
        :key="row.id"
        class="flex items-center justify-between gap-3 py-2.5"
      >
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-ink">
            {{ row.description || 'Sem descrição' }}
          </p>
          <p class="truncate text-xs text-ink-muted">
            <span v-if="showCategory">{{ row.category }} · </span>
            {{ row.method }}
            <span v-if="row.installment"> · Parcela {{ row.installment }}</span>
            <span> · {{ row.when }}</span>
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <span
            :class="tab === 'income' ? 'text-accent' : 'text-negative'"
            class="text-sm font-semibold tabular-nums"
          >
            {{ tab === 'income' ? '+' : '' }}{{ formatCurrency(row.amount) }}
          </span>
          <button
            type="button"
            @click="emit('edit', row)"
            :aria-label="`Editar ${row.description || 'lançamento'}`"
            title="Editar lançamento"
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-emerald-500/10 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
          <button
            type="button"
            @click="emit('delete', row)"
            :aria-label="`Excluir ${row.description || 'lançamento'}`"
            title="Excluir lançamento"
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-red-500/10 hover:text-negative focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>
        </div>
      </li>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ExpenseResponseDTO } from '../../expense/dto/ExpenseResponseDTO';
import {
  isImmediatePayment,
  paymentMethodLabels,
} from '../../../shared/enums/payment-method';
import { formatCurrency } from '../../../shared/utils/format';
import { formatDueDay } from '../../../shared/utils/date';
import { monthAmount, type ExpenseRow } from '../utils/summarizeMonth';

const props = defineProps<{
  expenses: ExpenseResponseDTO[];
  // Categorias selecionadas no gráfico (vazio = todas)
  categories: string[];
}>();

const emit = defineEmits<{
  edit: [row: ExpenseRow];
  delete: [row: ExpenseRow];
}>();

type Tab = 'expense' | 'income';

const tab = ref<Tab>('expense');

watch(
  () => props.categories,
  categories => {
    if (categories.length) tab.value = 'expense';
  },
);

function describeDates(expense: ExpenseResponseDTO): string {
  const installment = expense.installments[0];
  if (isImmediatePayment(expense.paymentMethod) || !installment)
    return `dia ${formatDueDay(expense.date)}`;

  const verb = expense.category.type === 'income' ? 'recebe' : 'vence';
  const due = `${verb} ${formatDueDay(installment.dueDate)}`;
  return expense.creditCard
    ? `compra ${formatDueDay(expense.date)} · ${due}`
    : due;
}

const countByType = computed(() => {
  const counts: Record<Tab, number> = { expense: 0, income: 0 };
  for (const expense of props.expenses) counts[expense.category.type]++;
  return counts;
});

const tabs = computed(() => [
  {
    value: 'expense' as const,
    label: 'Despesas',
    count: countByType.value.expense,
    countClass: 'text-negative',
  },
  {
    value: 'income' as const,
    label: 'Receitas',
    count: countByType.value.income,
    countClass: 'text-accent',
  },
]);

const isFiltered = computed(
  () => tab.value === 'expense' && props.categories.length > 0,
);

const rows = computed(() =>
  props.expenses
    .filter(
      expense =>
        expense.category.type === tab.value &&
        (!isFiltered.value || props.categories.includes(expense.category.name)),
    )
    .map(expense => {
      const installment = expense.installments[0];
      return {
        id: expense.id,
        description: expense.description,
        category: expense.category.name,
        method: expense.creditCard
          ? `Cartão ${expense.creditCard.name}`
          : (paymentMethodLabels[expense.paymentMethod] ?? ''),
        amount: monthAmount(expense),
        totalInstallments: installment?.totalInstallments ?? 1,
        // Compra parcelada: mostra qual parcela vence neste mês (ex.: 2/5)
        installment:
          installment && installment.totalInstallments > 1
            ? `${installment.installmentNum}/${installment.totalInstallments}`
            : null,
        dueDate: installment?.dueDate ?? '',
        when: describeDates(expense),
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
);

const total = computed(() =>
  rows.value.reduce((sum, row) => sum + row.amount, 0),
);

// Com uma categoria só, repetir o nome em cada linha não acrescenta nada
const showCategory = computed(
  () => !isFiltered.value || props.categories.length !== 1,
);

const title = computed(() => {
  if (tab.value === 'income') return 'Receitas do mês';
  if (props.categories.length === 0) return 'Despesas do mês';
  if (props.categories.length <= 3) return props.categories.join(', ');
  return `${props.categories.length} categorias`;
});
</script>
