<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'
import { getUserPublicId } from '@/commons/utils/user'

const { resolve, reject, registerEnterHandler } = useModalInstance()
const keyName = ref(getUserPublicId())

function submit(): void {
  if (keyName.value.trim() === '') {
    return
  }

  resolve(keyName.value.trim())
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
        <span class="label">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_KEY_NAME') }}</span>
        <input
          v-model="keyName"
          class="value input"
          type="text"
          spellcheck="false"
          maxlength="255"
        />
      </div>
    </div>
    <div class="buttons">
      <span class="button" @click="submit">
        <span>{{ t('COREWEBCLIENT/ACTION_SAVE') }}</span>
      </span>
      <span class="button secondary_button" @click="cancel">
        <span>{{ t('COREWEBCLIENT/ACTION_CANCEL') }}</span>
      </span>
    </div>
  </div>
</template>
