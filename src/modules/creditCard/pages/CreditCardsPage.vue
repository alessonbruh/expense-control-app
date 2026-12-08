<template>
  <div class="p-4 sm:p-6">
    <header class="mb-6">
      <h1 class="text-2xl font-bold sm:text-3xl">Cartões</h1>
      <p class="text-sm text-ink-muted sm:text-base">
        Faturas do mês e cartões cadastrados.
      </p>
    </header>

    <MonthNavigator
      class="mb-6"
      :month="selectedMonth"
      :disabled="loading"
      @change="setMonth"
    />

    <CreditCardInvoicesCard
      :invoices="invoices"
      :has-cards="creditCards.length > 0"
      :loading="loading"
      @manage="openCardModal = true"
      @open="invoiceToShow = $event"
    />

    <CreditCardModal
      v-model="openCardModal"
      :cards="creditCards"
      @changed="loadInvoices"
    />

    <InvoiceModal
      :invoice="invoiceToShow"
      @close="invoiceToShow = null"
      @paid="onInvoicePaid"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeMount, ref, watch } from 'vue';
import MonthNavigator from '../../../components/ui/MonthNavigator.vue';
import { useSelectedMonth } from '../../../composables/useSelectedMonth';
import { useTransactions } from '../../../composables/useTransactions';
import { useToast } from '../../../composables/useToast';
import CreditCardInvoicesCard from '../components/CreditCardInvoicesCard.vue';
import CreditCardModal from '../components/CreditCardModal.vue';
import InvoiceModal from '../components/InvoiceModal.vue';
import { CreditCardService } from '../services/creditCardService';
import type { CreditCardDTO, InvoiceDTO } from '../dto/CreditCardDTO';

const creditCardService = new CreditCardService();
const toast = useToast();
const { changes } = useTransactions();
const { selectedMonth, selectedKey, setMonth } = useSelectedMonth();

const creditCards = ref<CreditCardDTO[]>([]);
const invoices = ref<InvoiceDTO[]>([]);
const loading = ref(true);
const openCardModal = ref(false);
const invoiceToShow = ref<InvoiceDTO | null>(null);
let request = 0;

async function loadInvoices() {
  const current = ++request;
  const month = selectedKey.value;
  loading.value = true;
  try {
    const cards = await creditCardService.list();
    const monthInvoices = await Promise.all(
      cards.map(card => creditCardService.getInvoice(card.id, month)),
    );
    if (current !== request) return;
    creditCards.value = cards;
    invoices.value = monthInvoices;
  } catch (err) {
    if (current === request)
      toast.fromError(err, 'Erro ao carregar as faturas.');
  } finally {
    if (current === request) loading.value = false;
  }
}

function onInvoicePaid(paid: InvoiceDTO) {
  invoiceToShow.value = paid;
  invoices.value = invoices.value.map(invoice =>
    invoice.creditCard.id === paid.creditCard.id ? paid : invoice,
  );
}

onBeforeMount(loadInvoices);
watch(selectedKey, loadInvoices);
watch(changes, loadInvoices);
</script>
