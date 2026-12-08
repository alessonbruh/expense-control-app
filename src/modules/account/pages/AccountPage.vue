<template>
  <div class="min-h-screen bg-page p-4 pb-10 text-ink sm:p-6">
    <div class="mx-auto max-w-2xl">
      <header class="mb-6 flex items-center justify-between gap-3">
        <router-link
          to="/dashboard"
          class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-card px-3 text-sm font-medium text-ink-soft hover:bg-hover hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
        >
          <span aria-hidden="true">←</span>
          Painel
        </router-link>
        <ThemeToggle />
      </header>

      <div class="mb-6 flex min-w-0 items-center gap-4">
        <div
          class="flex h-16 w-16 shrink-0 select-none items-center justify-center rounded-full bg-emerald-600 text-2xl font-semibold text-white"
          aria-hidden="true"
        >
          {{ initials || '?' }}
        </div>
        <div class="min-w-0">
          <h1 class="truncate text-2xl font-bold sm:text-3xl">Minha conta</h1>
          <p class="truncate text-sm text-ink-muted sm:text-base">
            {{ user?.email ?? 'Carregando...' }}
          </p>
        </div>
      </div>

      <div class="space-y-4">
        <section :class="cardClass" aria-labelledby="profile-title">
          <h2 id="profile-title" class="font-semibold">Dados pessoais</h2>
          <p class="mb-4 text-sm text-ink-muted">
            Seu nome aparece no painel. O e-mail é usado para entrar.
          </p>

          <form @submit.prevent="saveProfile" class="space-y-4" novalidate>
            <div>
              <label for="name" :class="labelClass">Nome</label>
              <input
                v-model.trim="profile.name"
                id="name"
                type="text"
                autocomplete="name"
                :disabled="!user"
                :aria-invalid="!!profileErrors.name"
                :class="inputClass(profileErrors.name)"
              />
              <p v-if="profileErrors.name" class="mt-1 text-sm text-negative">
                {{ profileErrors.name }}
              </p>
            </div>

            <div>
              <label for="email" :class="labelClass">E-mail</label>
              <input
                v-model.trim="profile.email"
                id="email"
                type="email"
                autocomplete="email"
                :disabled="!user"
                :aria-invalid="!!profileErrors.email"
                :class="inputClass(profileErrors.email)"
              />
              <p v-if="profileErrors.email" class="mt-1 text-sm text-negative">
                {{ profileErrors.email }}
              </p>
            </div>

            <Transition name="expand">
              <div v-if="emailChanged">
                <label for="profile-password" :class="labelClass"
                  >Senha atual</label
                >
                <input
                  v-model="profile.currentPassword"
                  id="profile-password"
                  type="password"
                  autocomplete="current-password"
                  placeholder="••••••••"
                  :aria-invalid="!!profileErrors.currentPassword"
                  aria-describedby="profile-password-hint"
                  :class="inputClass(profileErrors.currentPassword)"
                />
                <p
                  v-if="profileErrors.currentPassword"
                  class="mt-1 text-sm text-negative"
                >
                  {{ profileErrors.currentPassword }}
                </p>
                <p
                  v-else
                  id="profile-password-hint"
                  class="mt-1 text-sm text-ink-muted"
                >
                  Para trocar o e-mail, confirme sua senha.
                </p>
              </div>
            </Transition>

            <div class="flex justify-end">
              <button
                type="submit"
                :disabled="!profileDirty || savingProfile"
                :class="primaryButtonClass"
              >
                {{ savingProfile ? 'Salvando...' : 'Salvar dados' }}
              </button>
            </div>
          </form>
        </section>

        <section :class="cardClass" aria-labelledby="password-title">
          <h2 id="password-title" class="font-semibold">Senha</h2>
          <p class="mb-4 text-sm text-ink-muted">
            Depois de trocar a senha, você precisará entrar de novo em todos os
            dispositivos.
          </p>

          <form @submit.prevent="savePassword" class="space-y-4" novalidate>
            <input
              type="email"
              autocomplete="username"
              :value="user?.email ?? ''"
              class="hidden"
              tabindex="-1"
              aria-hidden="true"
              readonly
            />
            <div>
              <label for="current-password" :class="labelClass"
                >Senha atual</label
              >
              <input
                v-model="passwordForm.current"
                id="current-password"
                type="password"
                autocomplete="current-password"
                placeholder="••••••••"
                :aria-invalid="!!passwordErrors.current"
                :class="inputClass(passwordErrors.current)"
              />
              <p
                v-if="passwordErrors.current"
                class="mt-1 text-sm text-negative"
              >
                {{ passwordErrors.current }}
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="new-password" :class="labelClass">Nova senha</label>
                <input
                  v-model="passwordForm.next"
                  id="new-password"
                  type="password"
                  autocomplete="new-password"
                  placeholder="••••••••"
                  :aria-invalid="!!passwordErrors.next"
                  aria-describedby="new-password-hint"
                  :class="inputClass(passwordErrors.next)"
                />
                <p
                  v-if="passwordErrors.next"
                  class="mt-1 text-sm text-negative"
                >
                  {{ passwordErrors.next }}
                </p>
                <p
                  v-else
                  id="new-password-hint"
                  class="mt-1 text-sm text-ink-muted"
                >
                  Mínimo de {{ PASSWORD_MIN_LENGTH }} caracteres.
                </p>
              </div>

              <div>
                <label for="confirm-password" :class="labelClass"
                  >Confirmar nova senha</label
                >
                <input
                  v-model="passwordForm.confirm"
                  id="confirm-password"
                  type="password"
                  autocomplete="new-password"
                  placeholder="••••••••"
                  :aria-invalid="!!passwordErrors.confirm"
                  :class="inputClass(passwordErrors.confirm)"
                />
                <p
                  v-if="passwordErrors.confirm"
                  class="mt-1 text-sm text-negative"
                >
                  {{ passwordErrors.confirm }}
                </p>
              </div>
            </div>

            <div class="flex justify-end">
              <button
                type="submit"
                :disabled="savingPassword"
                :class="primaryButtonClass"
              >
                {{ savingPassword ? 'Alterando...' : 'Alterar senha' }}
              </button>
            </div>
          </form>
        </section>

        <section :class="cardClass" aria-labelledby="recovery-title">
          <div
            class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <h2 id="recovery-title" class="font-semibold">
                Códigos de recuperação
              </h2>
              <p class="text-sm text-ink-muted">
                Servem para redefinir a senha se você esquecê-la.
                <template v-if="recoveryRemaining !== null">
                  Você tem
                  <strong
                    :class="
                      recoveryRemaining <= 2 ? 'text-negative' : 'text-ink'
                    "
                  >
                    {{ recoveryRemaining }}
                    {{ recoveryRemaining === 1 ? 'código' : 'códigos' }}
                  </strong>
                  {{ recoveryRemaining === 1 ? 'disponível' : 'disponíveis' }}.
                </template>
              </p>
            </div>
            <button
              type="button"
              @click="openRecoveryModal = true"
              :class="secondaryButtonClass"
            >
              Gerar novos códigos
            </button>
          </div>
        </section>

        <section
          class="rounded-xl border border-red-500/30 bg-card p-4 sm:p-6"
          aria-labelledby="sessions-title"
        >
          <div
            class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <h2 id="sessions-title" class="font-semibold">Sessões</h2>
              <p class="text-sm text-ink-muted">
                Perdeu um aparelho ou entrou num computador de outra pessoa?
                Encerre o acesso em todos eles, inclusive neste.
              </p>
            </div>
            <button
              type="button"
              @click="openLogoutAll = true"
              class="h-9 shrink-0 cursor-pointer rounded-lg border border-red-500/50 px-4 text-sm font-medium text-negative hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition"
            >
              Sair de todos os dispositivos
            </button>
          </div>
        </section>
      </div>
    </div>

    <RecoveryCodesModal
      v-model="openRecoveryModal"
      :remaining="recoveryRemaining"
      @generated="recoveryRemaining = $event"
    />

    <Modal
      v-model="openLogoutAll"
      title="Sair de todos os dispositivos"
      size="sm"
    >
      <div class="space-y-4">
        <p class="text-sm text-ink-soft">
          Todas as sessões abertas serão encerradas, inclusive esta. Você
          precisará entrar de novo em cada dispositivo.
        </p>
        <div class="flex justify-end gap-3 pt-2">
          <button
            type="button"
            @click="openLogoutAll = false"
            :disabled="loggingOut"
            class="px-4 py-2 cursor-pointer rounded-lg border border-line-strong text-ink-soft hover:bg-hover transition disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            @click="logout(true)"
            :disabled="loggingOut"
            class="px-4 py-2 cursor-pointer rounded-lg bg-red-600 text-white hover:bg-red-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ loggingOut ? 'Saindo...' : 'Sair de todos' }}
          </button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import Modal from '../../../components/ui/Modal.vue';
import ThemeToggle from '../../../components/ui/ThemeToggle.vue';
import RecoveryCodesModal from '../../auth/components/RecoveryCodesModal.vue';
import {
  AuthService,
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
} from '../../auth/services/authService';
import {
  clearSession,
  getToken,
  setSessionUser,
} from '../../../shared/auth/session';
import { useAuth } from '../../../composables/useAuth';
import { useCurrentUser } from '../../../composables/useCurrentUser';
import { useToast } from '../../../composables/useToast';

const authService = new AuthService();
const router = useRouter();
const toast = useToast();
const { logout, loggingOut } = useAuth();
const { user, initials } = useCurrentUser();

const cardClass = 'rounded-xl border border-line bg-card p-4 sm:p-6';
const labelClass = 'block text-sm font-medium text-ink-soft';
const primaryButtonClass =
  'h-9 cursor-pointer rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card transition disabled:cursor-not-allowed disabled:opacity-50';
const secondaryButtonClass =
  'h-9 shrink-0 cursor-pointer rounded-lg border border-line-strong px-4 text-sm font-medium text-ink-soft hover:bg-hover hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition';

function inputClass(error?: string) {
  return [
    'w-full mt-1 px-4 py-3 bg-field border text-ink rounded-lg focus:outline-none focus:ring-2 disabled:opacity-50',
    error
      ? 'border-red-500 focus:ring-red-500/60'
      : 'border-line-strong focus:ring-emerald-500 focus:border-emerald-500',
  ];
}

const openRecoveryModal = ref(false);
const openLogoutAll = ref(false);
const recoveryRemaining = ref<number | null>(null);

const profile = reactive({ name: '', email: '', currentPassword: '' });
const profileErrors = reactive<{
  name?: string;
  email?: string;
  currentPassword?: string;
}>({});
const savingProfile = ref(false);

function fillProfile() {
  profile.name = user.value?.name ?? '';
  profile.email = user.value?.email ?? '';
  profile.currentPassword = '';
}

watch(user, fillProfile, { immediate: true });

const emailChanged = computed(
  () =>
    !!user.value &&
    profile.email.toLowerCase() !== user.value.email.toLowerCase(),
);

const profileDirty = computed(
  () =>
    !!user.value && (profile.name !== user.value.name || emailChanged.value),
);

function validateProfile(): boolean {
  profileErrors.name = profile.name ? undefined : 'Informe seu nome.';
  profileErrors.email = EMAIL_REGEX.test(profile.email)
    ? undefined
    : 'Informe um e-mail válido.';
  profileErrors.currentPassword =
    emailChanged.value && !profile.currentPassword
      ? 'Informe sua senha atual.'
      : undefined;
  return (
    !profileErrors.name &&
    !profileErrors.email &&
    !profileErrors.currentPassword
  );
}

async function saveProfile() {
  if (!user.value || !validateProfile()) return;
  savingProfile.value = true;
  try {
    const { user: saved } = await authService.updateProfile(getToken(), {
      ...(profile.name !== user.value.name && { name: profile.name }),
      ...(emailChanged.value && {
        email: profile.email,
        currentPassword: profile.currentPassword,
      }),
    });
    user.value = { name: saved.name, email: saved.email };
    setSessionUser(user.value);
    toast.success('Dados atualizados.');
  } catch (err) {
    toast.fromError(err, 'Erro ao salvar seus dados.');
  } finally {
    savingProfile.value = false;
  }
}

const passwordForm = reactive({ current: '', next: '', confirm: '' });
const passwordErrors = reactive<{
  current?: string;
  next?: string;
  confirm?: string;
}>({});
const savingPassword = ref(false);

function validatePassword(): boolean {
  passwordErrors.current = passwordForm.current
    ? undefined
    : 'Informe sua senha atual.';
  if (passwordForm.next.length < PASSWORD_MIN_LENGTH)
    passwordErrors.next = `A senha deve ter no mínimo ${PASSWORD_MIN_LENGTH} caracteres.`;
  else if (passwordForm.next === passwordForm.current)
    passwordErrors.next = 'A nova senha deve ser diferente da atual.';
  else passwordErrors.next = undefined;
  passwordErrors.confirm =
    passwordForm.confirm === passwordForm.next
      ? undefined
      : 'As senhas não conferem.';
  return (
    !passwordErrors.current && !passwordErrors.next && !passwordErrors.confirm
  );
}

async function savePassword() {
  if (!validatePassword()) return;
  savingPassword.value = true;
  try {
    const { message } = await authService.changePassword(getToken(), {
      currentPassword: passwordForm.current,
      newPassword: passwordForm.next,
    });
    clearSession();
    toast.success(message);
    router.replace('/auth');
  } catch (err) {
    toast.fromError(err, 'Erro ao alterar a senha.');
  } finally {
    savingPassword.value = false;
  }
}

async function loadUser() {
  try {
    const { name, email } = await authService.me(getToken());
    user.value = { name, email };
    setSessionUser(user.value);
  } catch (err) {
    toast.fromError(err, 'Erro ao carregar seus dados.');
  }
}

async function loadRecoveryStatus() {
  try {
    const { remaining } = await authService.getRecoveryCodesStatus(getToken());
    recoveryRemaining.value = remaining;
  } catch (err) {
    console.error(err);
  }
}

onBeforeMount(() => {
  loadUser();
  loadRecoveryStatus();
});
</script>
