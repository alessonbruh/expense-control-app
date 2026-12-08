import { readonly, ref } from 'vue';
import { ExpenseService } from '../modules/expense/services/ExpenseService';
import type {
  ExpenseDTO,
  CreateExpensePayload,
  UpdateExpensePayload,
} from '../modules/expense/dto/ExpenseDTO';

import { getToken } from '../shared/auth/session';

const service = new ExpenseService();
const changes = ref(0);

export function useTransactions() {
  const loading = ref(false);

  async function createTransaction(
    payload: CreateExpensePayload,
  ): Promise<ExpenseDTO> {
    const token = getToken();
    const created = await service.createExpense(payload, token);
    changes.value++;
    return created;
  }

  async function updateTransaction(
    payload: UpdateExpensePayload,
  ): Promise<ExpenseDTO> {
    const token = getToken();
    const updated = await service.updateExpense(payload, token);
    changes.value++;
    return updated;
  }

  async function getTransactionsByDate(start: string, end: string) {
    const token = getToken();
    return service.getExpenseByDate(start, end, token);
  }

  async function deleteTransaction(id: string): Promise<void> {
    const token = getToken();
    await service.deleteExpense(id, token);
    changes.value++;
  }

  return {
    createTransaction,
    updateTransaction,
    deleteTransaction,
    getTransactionsByDate,
    changes: readonly(changes),
    loading,
  };
}
