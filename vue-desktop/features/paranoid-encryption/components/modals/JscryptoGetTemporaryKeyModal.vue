<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { showError } from '@/commons/composables/useReportPanel'
import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

const { resolve, reject, registerEnterHandler } = useModalInstance()
const key = ref('')

function submit(): void {
  if (key.value.trim() === '') {
    showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_KEY_CANT_BE_BLANK'))
    return
  }

  resolve(key.value.trim())
}

function cancel(): void {
  reject(new Error('cancelled'))
}

onMounted(() => {
  registerEnterHandler(submit)
})
</script>

<template>
  <span class="popup_heading">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_INPUT_KEY') }}</span>
  <div class="fields">
    <div class="fieldset">
      <div class="row">
        <span class="label">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_YOUR_KEY') }}</span>
        <input
          v-model="key"
          class="value input"
          type="text"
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
