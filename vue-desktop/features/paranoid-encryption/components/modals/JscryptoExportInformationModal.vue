<script setup lang="ts">
import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

const { resolve, reject } = useModalInstance()

function exportKey(): void {
  resolve(true)
}

function close(): void {
  reject(new Error('cancelled'))
}
</script>

<template>
  <div class="fields">
    <div class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HINT_ABOUT_KEY_EXPORT_POPUP') }}</div>
    <div class="buttons">
      <span class="button" @click="exportKey">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_EXPORT_KEY') }}</span>
      </span>
      <span class="button secondary_button" @click="close">
        <span>{{ t('COREWEBCLIENT/ACTION_CLOSE') }}</span>
      </span>
    </div>
  </div>
</template>
