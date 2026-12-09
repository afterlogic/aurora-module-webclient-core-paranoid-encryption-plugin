<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { showError } from '@/commons/composables/useReportPanel'
import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

const { resolve, reject, registerEnterHandler } = useModalInstance()
const keyPassword = ref('')
const keyPasswordConfirm = ref('')

function submit(): void {
  const password = keyPassword.value.trim()
  const confirmPassword = keyPasswordConfirm.value.trim()

  if (password === '') {
    showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_PASSWORD_CANT_BE_BLANK'))
    return
  }

  if (password !== confirmPassword) {
    showError(t('COREWEBCLIENT/ERROR_PASSWORDS_DO_NOT_MATCH'))
    return
  }

  resolve(password)
}

function cancel(): void {
  reject(new Error('cancelled'))
}

onMounted(() => {
  registerEnterHandler(submit)
})
</script>

<template>
  <div class="fields">
    <div class="fieldset">
      <div class="row">
        <span class="label">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_ENCRYPT_YOU_KEY') }}</span>
      </div>
      <div class="row">
        <span class="label">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_KEY_PASSWORD') }}</span>
        <input
          v-model="keyPassword"
          class="value input"
          type="password"
          autocomplete="new-password"
          spellcheck="false"
          maxlength="255"
        />
      </div>
      <div class="row">
        <span class="label">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_KEY_PASSWORD_CONFIRM') }}</span>
        <input
          v-model="keyPasswordConfirm"
          class="value input"
          type="password"
          autocomplete="new-password"
          spellcheck="false"
          maxlength="255"
        />
      </div>
    </div>
    <div class="buttons">
      <span class="button" @click="submit">
        <span>{{ t('COREWEBCLIENT/ACTION_OK') }}</span>
      </span>
      <span class="button secondary_button" @click="cancel">
        <span>{{ t('COREWEBCLIENT/ACTION_CANCEL') }}</span>
      </span>
    </div>
  </div>
</template>
