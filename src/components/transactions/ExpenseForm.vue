<template>
  <form @submit.prevent="save" class="space-y-5">
    <div
      role="radiogroup"
      aria-label="Tipo de lançamento"
      class="grid grid-cols-2 gap-1 rounded-lg border border-line bg-page p-1"
    >
      <button
        v-for="option in typeOptions"
        :key="option.value"
        type="button"
        role="radio"
        :aria-checked="form.type === option.value"
        @click="form.type = option.value"
        :class="
          form.type === option.value
            ? option.activeClass
            : 'text-ink-muted hover:text-ink'
        "
        class="h-9 cursor-pointer rounded-md text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
      >
        {{ option.label }}
      </button>
    </div>

    <div class="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <label :for="`${fieldId}-amount`" :class="labelClass">Valor</label>
        <CurrencyInput :id="`${fieldId}-amount`" v-model="form.amount" />
      </div>

      <div>
        <label :for="`${fieldId}-description`" :class="labelClass">
          Descrição
          <span class="font-normal text-ink-muted">(opcional)</span>
        </label>
        <input
          :id="`${fieldId}-description`"
          v-model="form.description"
          :placeholder="
            form.type === 'income' ? 'Ex.: Salário' : 'Ex.: Supermercado'
          "
          :class="fieldClass"
        />
      </div>
    </div>

    <div>
      <label :for="`${fieldId}-category`" :class="labelClass">Categoria</label>

      <select
        :id="`${fieldId}-category`"
        v-model="form.categoryId"
        :disabled="loadingCategories"
        :class="fieldClass"
      >
        <option value="" disabled>
          {{
            loadingCategories
              ? 'Carregando categorias...'
              : filteredCategories.length
                ? 'Selecione uma categoria'
                : 'Nenhuma categoria deste tipo'
          }}
        </option>

        <option
          v-for="category in filteredCategories"
          :key="category.id"
          :value="category.id"
        >
          {{ category.name }}
        </option>
      </select>
    </div>

    <div>
      <label :for="`${fieldId}-method`" :class="labelClass">
        {{ form.type === 'income' ? 'Recebido via' : 'Forma de pagamento' }}
      </label>

      <select
        :id="`${fieldId}-method`"
        v-model="form.paymentMethod"
        :class="fieldClass"
      >
        <option :value="null" disabled>Selecione uma forma de pagamento</option>
        <option
          v-for="method in paymentMethods"
          :key="method.value"
          :value="method.value"
        >
          {{ method.label }}
        </option>
      </select>
    </div>
    <Transition name="expand">
      <div v-if="isCreditCard">
        <label :for="`${fieldId}-card`" :class="labelClass">Cartão</label>

        <select
          :id="`${fieldId}-card`"
          v-model="form.creditCardId"
          :disabled="loadingCategories"
          :class="fieldClass"
        >
          <option :value="null">Cartão não cadastrado</option>
          <option v-for="card in creditCards" :key="card.id" :value="card.id">
            {{ card.name }}
          </option>
        </select>

        <p
          v-if="!loadingCategories && creditCards.length === 0"
          class="text-xs text-ink-muted mt-2"
        >
          Cadastre seus cartões na página "Cartões" para lançar as compras
          direto na fatura.
        </p>
      </div>
    </Transition>
    <Transition name="expand">
      <div v-if="isCreditCard">
        <label :for="`${fieldId}-installments`" :class="labelClass">
          Parcelas
        </label>

        <select
          :id="`${fieldId}-installments`"
          v-model="form.installments"
          :class="fieldClass"
        >
          <option v-for="number in 12" :key="number" :value="number">
            {{ number }}x
          </option>
        </select>

        <Transition name="fade">
          <p v-if="installmentsPreview" class="text-sm text-ink-muted mt-2">
            {{ installmentsPreview }}
          </p>
        </Transition>
      </div>
    </Transition>
    <div>
      <div class="grid gap-3" :class="needsDueDate ? 'grid-cols-2' : ''">
        <div>
          <label :for="`${fieldId}-date`" :class="labelClass">
            {{ selectedCard ? 'Data da compra' : 'Data' }}
          </label>

          <input
            :id="`${fieldId}-date`"
            v-model="form.date"
            type="date"
            :class="fieldClass"
          />
        </div>

        <div v-if="needsDueDate">
          <label :for="`${fieldId}-due`" :class="labelClass">
            {{
              form.installments > 1 ? 'Vencimento da 1ª parcela' : 'Vencimento'
            }}
          </label>

          <input
            :id="`${fieldId}-due`"
            v-model="form.firstDueDate"
            type="date"
            :class="fieldClass"
          />
        </div>
      </div>

      <p v-if="dateHint" class="text-sm text-ink-muted mt-2">{{ dateHint }}</p>
    </div>

    <Transition name="expand">
      <p v-if="errorMessage" class="text-sm text-negative">
        {{ errorMessage }}
      </p>
    </Transition>

    <!-- Botões -->
    <div class="flex justify-end gap-3 pt-2">
      <button
        type="button"
        @click="$emit('cancel')"
        class="px-4 py-2 rounded-lg border border-line-strong text-ink-soft hover:bg-hover transition"
      >
        Cancelar
      </button>

      <button
        :disabled="saving || loadingCategories"
        type="submit"
        class="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span v-if="saving">Salvando...</span>
        <span v-else-if="isEditing">Salvar alterações</span>
        <span v-else>Salvar</span>
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, useId, watch } from 'vue';
import CurrencyInput from '../ui/CurrencyInput.vue';
import {
  getLastPayment,
  saveLastPayment,
} from '../../modules/expense/utils/lastPayment';
import type {
  ExpenseDTO,
  CreateExpensePayload,
  UpdateExpensePayload,
} from '../../modules/expense/dto/ExpenseDTO';
import { useTransactions } from '../../composables/useTransactions';
import { CategoryService } from '../../modules/category/services/categoryService';
import type { CategoryResponseDTO } from '../../modules/category/dtos/CategoryResponseDTO';
import { ExpenseService } from '../../modules/expense/services/ExpenseService';
import { useToast } from '../../composables/useToast';
import { getToken } from '../../shared/auth/session';
import {
  isImmediatePayment,
  PaymentMethod,
  paymentMethodLabels,
} from '../../shared/enums/payment-method';
import {
  formatDueDay,
  formatMonthLabel,
  parseMonthKey,
  toDateInput,
} from '../../shared/utils/date';
import { formatCurrency } from '../../shared/utils/format';
import { CreditCardService } from '../../modules/creditCard/services/creditCardService';
import type { CreditCardDTO } from '../../modules/creditCard/dto/CreditCardDTO';
import { invoiceForPurchase } from '../../modules/creditCard/utils/invoice';

const categoryService = new CategoryService();
const expenseService = new ExpenseService();
const creditCardService = new CreditCardService();
const creditCards = ref<CreditCardDTO[]>([]);
const props = defineProps<{ initial?: Partial<ExpenseDTO> }>();
const token = getToken();
const categories = ref<CategoryResponseDTO[]>([]);
const paymentMethods = Object.values(PaymentMethod).map(method => ({
  value: method,
  label: paymentMethodLabels[method],
}));
const emit = defineEmits<{
  (e: 'saved', data: ExpenseDTO): void;
  (e: 'cancel'): void;
}>();

const isEditing = computed(() => !!props.initial?.id);
const lastPayment = isEditing.value ? null : getLastPayment();

const fieldId = useId();
const labelClass = 'block mb-1.5 text-sm font-medium text-ink-soft';
const fieldClass =
  'w-full bg-field border border-line-strong text-ink rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-50';

type TransactionType = 'income' | 'expense';

const typeOptions: {
  value: TransactionType;
  label: string;
  activeClass: string;
}[] = [
  {
    value: 'expense',
    label: 'Despesa',
    activeClass: 'bg-red-500/15 text-negative ring-1 ring-red-500/40',
  },
  {
    value: 'income',
    label: 'Receita',
    activeClass: 'bg-emerald-500/15 text-accent ring-1 ring-emerald-500/40',
  },
];

const form = reactive({
  type: (props.initial?.category?.type ?? 'expense') as TransactionType,
  categoryId: props.initial?.categoryId ?? props.initial?.category?.id ?? '',
  amount: (props.initial?.amount != null
    ? Number(props.initial.amount)
    : null) as number | null,
  paymentMethod: (props.initial?.paymentMethod ??
    lastPayment?.paymentMethod ??
    null) as PaymentMethod | null,
  installments: 1,
  date: toDateInput(new Date()),
  firstDueDate: toDateInput(new Date()),
  creditCardId: null as string | null,
  description: props.initial?.description ?? '',
});

// Valores originais, para enviar no PUT apenas o que mudou
// (alterar valor, parcelas ou vencimento faz a API recriar as parcelas).
const original = ref<typeof form | null>(null);

function fillFromExpense(expense: ExpenseDTO) {
  const first = expense.installments.find(i => i.installmentNum === 1);
  form.type = expense.category.type ?? form.type;
  form.categoryId = expense.categoryId;
  form.amount = Number(expense.amount);
  form.paymentMethod = expense.paymentMethod;
  form.installments = first?.totalInstallments ?? 1;
  form.date = expense.date.split('T')[0]!;
  form.firstDueDate = first ? first.dueDate.split('T')[0]! : form.date;
  form.creditCardId = expense.creditCardId;
  form.description = expense.description;
  original.value = { ...form };
}

const saving = ref(false);
const loadingCategories = ref(true);
const errorMessage = ref('');
const toast = useToast();
const { createTransaction, updateTransaction } = useTransactions();

onMounted(async () => {
  try {
    const [categoryList, cardList] = await Promise.all([
      categoryService.listCategory(token),
      creditCardService.list().catch(err => {
        console.error(err);
        return [] as CreditCardDTO[];
      }),
    ]);
    categories.value = categoryList;
    creditCards.value = cardList;

    const lastCardId = lastPayment?.creditCardId;
    if (
      lastCardId &&
      form.paymentMethod === PaymentMethod.CREDIT_CARD &&
      cardList.some(card => card.id === lastCardId)
    )
      form.creditCardId = lastCardId;

    // Se for edição, busca o lançamento completo (com todas as parcelas)
    if (props.initial?.id) {
      const expense = await expenseService.findById(props.initial.id, token);
      fillFromExpense(expense);
    }
  } catch (err: any) {
    console.error(err);
    toast.fromError(err, 'Erro ao carregar dados do formulário.');
  } finally {
    loadingCategories.value = false;
  }
});

const filteredCategories = computed(() =>
  categories.value.filter(category => category.type === form.type),
);

watch(
  () => form.type,
  () => {
    const stillValid = filteredCategories.value.some(
      category => category.id === form.categoryId,
    );
    if (!stillValid) form.categoryId = '';
  },
);

const isCreditCard = computed(
  () => form.paymentMethod === PaymentMethod.CREDIT_CARD,
);

const isImmediate = computed(
  () => !!form.paymentMethod && isImmediatePayment(form.paymentMethod),
);

// Parcelamento só existe no cartão de crédito
watch(isCreditCard, value => {
  if (value) return;
  form.installments = 1;
  form.creditCardId = null;
});

const selectedCard = computed(
  () => creditCards.value.find(card => card.id === form.creditCardId) ?? null,
);

const needsDueDate = computed(
  () => !!form.paymentMethod && !isImmediate.value && !selectedCard.value,
);

const dateHint = computed(() => {
  if (isImmediate.value)
    return form.type === 'income'
      ? 'À vista: o lançamento já entra como recebido.'
      : 'À vista: o lançamento já entra como pago.';

  const card = selectedCard.value;
  if (!card || !form.date) return '';

  const invoice = invoiceForPurchase(form.date, card);
  const monthName = formatMonthLabel(
    parseMonthKey(invoice.month),
  ).toLowerCase();
  const subject =
    form.installments > 1 ? 'A 1ª parcela entra' : 'A compra entra';
  return `${subject} na fatura de ${monthName}, que vence em ${formatDueDay(invoice.dueDate)}.`;
});

// Mesma divisão da API: os centavos que sobram vão para as primeiras parcelas
const installmentsPreview = computed(() => {
  const amount = Number(form.amount);
  const total = form.installments;
  if (!amount || amount <= 0 || total <= 1) return '';

  const totalCents = Math.round(amount * 100);
  const baseCents = Math.floor(totalCents / total);
  const remainder = totalCents - baseCents * total;

  if (remainder === 0) return `${total}x de ${formatCurrency(baseCents / 100)}`;

  return (
    `${remainder}x de ${formatCurrency((baseCents + 1) / 100)} + ` +
    `${total - remainder}x de ${formatCurrency(baseCents / 100)}`
  );
});

function buildUpdatePayload(id: string): UpdateExpensePayload {
  const payload: UpdateExpensePayload = { id };
  const before = original.value;
  const amount = Number(form.amount);

  if (form.description !== before?.description)
    payload.description = form.description;
  if (form.categoryId !== before?.categoryId)
    payload.categoryId = form.categoryId;
  if (form.paymentMethod && form.paymentMethod !== before?.paymentMethod)
    payload.paymentMethod = form.paymentMethod;
  if (amount !== Number(before?.amount)) payload.amount = amount;
  if (form.installments !== before?.installments)
    payload.installments = form.installments;
  if (form.date !== before?.date) payload.date = form.date;
  if (form.creditCardId !== (before?.creditCardId ?? null))
    payload.creditCardId = form.creditCardId;
  if (needsDueDate.value && form.firstDueDate !== before?.firstDueDate)
    payload.firstDueDate = form.firstDueDate;

  return payload;
}

async function save() {
  errorMessage.value = '';
  if (!form.categoryId || !form.amount || !form.paymentMethod) {
    errorMessage.value = 'Preencha valor, forma de pagamento e categoria.';
    return;
  }
  if (!form.date || (needsDueDate.value && !form.firstDueDate)) {
    errorMessage.value = needsDueDate.value
      ? 'Informe a data e o vencimento.'
      : 'Informe a data.';
    return;
  }

  saving.value = true;
  try {
    let saved: ExpenseDTO;
    if (isEditing.value && props.initial?.id) {
      saved = await updateTransaction(buildUpdatePayload(props.initial.id));
    } else {
      const payload: CreateExpensePayload = {
        categoryId: form.categoryId,
        amount: Number(form.amount),
        description: form.description,
        installments: form.installments,
        paymentMethod: form.paymentMethod,
        date: form.date,
        ...(form.creditCardId && { creditCardId: form.creditCardId }),
        ...(needsDueDate.value && { firstDueDate: form.firstDueDate }),
      };
      saved = await createTransaction(payload);
      saveLastPayment({
        paymentMethod: form.paymentMethod,
        creditCardId: form.creditCardId,
      });
    }
    toast.success(
      isEditing.value
        ? 'Lançamento atualizado com sucesso!'
        : 'Lançamento criado com sucesso!',
    );
    emit('saved', saved); // Dashboard vai receber e atualizar UI
  } catch (err: any) {
    console.error(err);
    toast.fromError(err, 'Erro ao salvar lançamento.');
  } finally {
    saving.value = false;
  }
}
</script>
