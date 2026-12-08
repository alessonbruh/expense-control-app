import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, type LocationQueryValue } from 'vue-router';
import {
  addMonths,
  isSameMonth,
  monthKey,
  parseMonthKey,
  startOfMonth,
} from '../shared/utils/date';

export const MONTH_QUERY = 'm';

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

function parseQuery(
  value: LocationQueryValue | LocationQueryValue[] | undefined,
): Date {
  return typeof value === 'string' && MONTH_KEY.test(value)
    ? parseMonthKey(value)
    : startOfMonth(new Date());
}

export function useSelectedMonth() {
  const route = useRoute();
  const router = useRouter();
  const ownRoute = route.name;

  const selectedMonth = ref(parseQuery(route.query[MONTH_QUERY]));

  watch(
    () => route.query[MONTH_QUERY],
    value => {
      if (route.name !== ownRoute) return;
      const month = parseQuery(value);
      if (!isSameMonth(month, selectedMonth.value)) selectedMonth.value = month;
    },
  );

  const selectedKey = computed(() => monthKey(selectedMonth.value));
  const isCurrentMonth = computed(() =>
    isSameMonth(selectedMonth.value, new Date()),
  );

  function setMonth(month: Date) {
    const query = { ...route.query };
    if (isSameMonth(month, new Date())) delete query[MONTH_QUERY];
    else query[MONTH_QUERY] = monthKey(month);
    router.replace({ query });
  }

  function changeMonth(months: number) {
    setMonth(addMonths(selectedMonth.value, months));
  }

  function goToCurrentMonth() {
    setMonth(new Date());
  }

  return {
    selectedMonth,
    selectedKey,
    isCurrentMonth,
    setMonth,
    changeMonth,
    goToCurrentMonth,
  };
}
