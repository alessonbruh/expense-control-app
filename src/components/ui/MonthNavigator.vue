<template>
  <nav class="flex flex-wrap items-center gap-2" aria-label="Selecionar mês">
    <button
      type="button"
      @click="emit('change', addMonths(month, -1))"
      :disabled="disabled"
      aria-label="Mês anterior"
      title="Mês anterior (←)"
      :class="arrowClass"
    >
      ←
    </button>

    <div ref="root" class="relative">
      <button
        type="button"
        @click="togglePicker"
        :aria-expanded="pickerOpen"
        aria-haspopup="dialog"
        :aria-controls="pickerId"
        title="Escolher mês"
        class="inline-flex h-9 min-w-44 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-lg font-semibold hover:bg-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
      >
        <Transition name="fade" mode="out-in">
          <span :key="label">{{ label }}</span>
        </Transition>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          :class="pickerOpen ? 'rotate-180' : ''"
          class="h-4 w-4 text-ink-muted transition-transform"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <Transition name="expand">
        <div
          v-if="pickerOpen"
          :id="pickerId"
          role="dialog"
          aria-label="Escolher mês"
          class="absolute left-1/2 top-full z-30 mt-2 w-72 -translate-x-1/2 rounded-xl border border-line bg-card p-3 shadow-xl"
        >
          <div class="mb-2 flex items-center justify-between">
            <button
              type="button"
              @click="pickerYear--"
              aria-label="Ano anterior"
              :class="arrowClass"
            >
              ‹
            </button>
            <span class="font-semibold tabular-nums">{{ pickerYear }}</span>
            <button
              type="button"
              @click="pickerYear++"
              aria-label="Próximo ano"
              :class="arrowClass"
            >
              ›
            </button>
          </div>

          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="(name, index) in monthNames"
              :key="name"
              type="button"
              @click="pick(index)"
              :aria-current="isSelected(index) ? 'date' : undefined"
              :class="monthClass(index)"
              class="h-9 cursor-pointer rounded-lg text-sm capitalize focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
            >
              {{ name }}
            </button>
          </div>
        </div>
      </Transition>
    </div>

    <button
      type="button"
      @click="emit('change', addMonths(month, 1))"
      :disabled="disabled"
      aria-label="Próximo mês"
      title="Próximo mês (→)"
      :class="arrowClass"
    >
      →
    </button>

    <Transition name="fade">
      <button
        v-if="!isSameMonth(month, today)"
        type="button"
        @click="emit('change', today)"
        :disabled="disabled"
        class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 text-sm font-medium text-accent hover:bg-emerald-500/20 hover:border-emerald-500/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span aria-hidden="true">↺</span>
        Mês atual
      </button>
    </Transition>
  </nav>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId } from 'vue';
import {
  addMonths,
  formatMonthLabel,
  isSameMonth,
  startOfMonth,
} from '../../shared/utils/date';
import { shouldIgnoreShortcut } from '../../shared/utils/keyboard';

const props = withDefaults(defineProps<{ month: Date; disabled?: boolean }>(), {
  disabled: false,
});
const emit = defineEmits<{ change: [month: Date] }>();

const arrowClass =
  'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-ink-soft hover:bg-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition disabled:opacity-50 disabled:cursor-not-allowed';

const today = startOfMonth(new Date());
const pickerId = useId();
const root = ref<HTMLElement | null>(null);
const pickerOpen = ref(false);
const pickerYear = ref(props.month.getFullYear());

const label = computed(() => formatMonthLabel(props.month));

const monthNames = Array.from({ length: 12 }, (_, index) =>
  new Date(2000, index, 1)
    .toLocaleDateString('pt-BR', { month: 'short' })
    .replace('.', ''),
);

function isSelected(index: number) {
  return (
    pickerYear.value === props.month.getFullYear() &&
    index === props.month.getMonth()
  );
}

function isToday(index: number) {
  return pickerYear.value === today.getFullYear() && index === today.getMonth();
}

function monthClass(index: number) {
  if (isSelected(index)) return 'bg-emerald-600 font-semibold text-white';
  if (isToday(index))
    return 'border border-emerald-500/50 text-accent hover:bg-hover';
  return 'text-ink-soft hover:bg-hover hover:text-ink';
}

function togglePicker() {
  if (pickerOpen.value) return closePicker();
  pickerYear.value = props.month.getFullYear();
  pickerOpen.value = true;
}

function closePicker(restoreFocus = false) {
  pickerOpen.value = false;
  if (restoreFocus) root.value?.querySelector<HTMLElement>('button')?.focus();
}

function pick(index: number) {
  emit('change', new Date(pickerYear.value, index, 1));
  closePicker(true);
}

function onDocumentPointer(e: PointerEvent) {
  if (pickerOpen.value && !root.value?.contains(e.target as Node))
    closePicker();
}

function onShortcut(e: KeyboardEvent) {
  if (pickerOpen.value) {
    if (e.key === 'Escape') closePicker(true);
    return;
  }
  if (props.disabled || shouldIgnoreShortcut(e)) return;
  if (e.key === 'ArrowLeft') emit('change', addMonths(props.month, -1));
  else if (e.key === 'ArrowRight') emit('change', addMonths(props.month, 1));
  else return;
  e.preventDefault();
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointer);
  window.addEventListener('keydown', onShortcut);
});

onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocumentPointer);
  window.removeEventListener('keydown', onShortcut);
});
</script>
