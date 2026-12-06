<template>
  <teleport to="body">
    <!-- duration: as transições ficam no fundo e no painel, não na raiz -->
    <Transition name="modal" :duration="{ enter: 200, leave: 200 }">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      >
        <div
          class="modal-backdrop fixed inset-0 bg-black/50"
          @click="close"
          aria-hidden="true"
        ></div>

        <!-- No celular vira "bottom sheet": fica ao alcance do polegar -->
        <div
          ref="panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
          tabindex="-1"
          :class="modalSizeClass"
          class="modal-panel relative z-50 rounded-t-2xl border border-line bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-ink shadow-xl focus:outline-none sm:mx-4 sm:rounded-xl sm:pb-6"
          @keydown="onPanelKeydown"
        >
          <header class="mb-4 flex items-center justify-between gap-3">
            <h3 :id="titleId" class="text-lg font-semibold text-ink">
              {{ title }}
            </h3>
            <button
              type="button"
              @click="close"
              aria-label="Fechar"
              class="-mr-2 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                class="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </header>

          <div class="max-h-[75vh] overflow-auto sm:max-h-[70vh]">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, useId, watch } from 'vue';

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  title: { type: String, default: '' },
  size: { type: String, default: 'md' }, // 'sm' | 'md' | 'lg'
});
const emit = defineEmits(['update:modelValue', 'close']);

const panel = ref<HTMLElement | null>(null);
const titleId = useId();
// Quem estava com o foco antes de abrir: recebe o foco de volta ao fechar
let previousFocus: HTMLElement | null = null;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const modalSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-full sm:max-w-md';
    case 'lg':
      return 'w-full sm:max-w-3xl';
    default:
      return 'w-full sm:max-w-xl';
  }
});

function close() {
  emit('update:modelValue', false);
  emit('close');
}

function onDocumentKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
}

// Tab fica preso dentro do modal
function onPanelKeydown(e: KeyboardEvent) {
  if (e.key !== 'Tab' || !panel.value) return;
  const items = [
    ...panel.value.querySelectorAll<HTMLElement>(FOCUSABLE),
  ].filter(el => el.offsetParent !== null);
  if (items.length === 0) {
    e.preventDefault();
    return;
  }
  const first = items[0]!;
  const last = items[items.length - 1]!;
  const active = document.activeElement;
  if (e.shiftKey && (active === first || active === panel.value)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

async function onOpen() {
  previousFocus = document.activeElement as HTMLElement | null;
  document.body.classList.add('overflow-hidden');
  document.addEventListener('keydown', onDocumentKeydown);
  await nextTick();
  // Foca o primeiro campo (formulários) ou o próprio painel. No toque, focar
  // um campo abriria o teclado virtual por cima do formulário.
  const field = window.matchMedia('(pointer: fine)').matches
    ? panel.value?.querySelector<HTMLElement>(
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])',
      )
    : null;
  (field ?? panel.value)?.focus({ preventScroll: true });
}

function onClose() {
  document.body.classList.remove('overflow-hidden');
  document.removeEventListener('keydown', onDocumentKeydown);
  previousFocus?.focus({ preventScroll: true });
  previousFocus = null;
}

watch(
  () => props.modelValue,
  open => (open ? onOpen() : onClose()),
  { immediate: true },
);

onUnmounted(() => {
  if (props.modelValue) onClose();
});
</script>
