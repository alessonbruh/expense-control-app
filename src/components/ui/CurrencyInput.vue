<template>
  <div class="relative">
    <span
      class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
      aria-hidden="true"
      >R$</span
    >
    <input
      v-bind="$attrs"
      :value="display"
      @input="onInput"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      placeholder="0,00"
      class="w-full bg-field border border-line-strong text-ink rounded-lg py-2.5 pl-10 pr-3 text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const MAX_DIGITS = 10;

const model = defineModel<number | null>({ required: true });

const formatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const display = computed(() =>
  model.value === null ? '' : formatter.format(model.value),
);

function onInput(e: Event) {
  const input = e.target as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(0, MAX_DIGITS);
  const cents = Number(digits);
  model.value = digits && cents > 0 ? cents / 100 : null;
  input.value = display.value;
  input.setSelectionRange(input.value.length, input.value.length);
}
</script>
