<script setup lang="ts">
import { computed } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

const props = defineProps<{
  fileNames: string[]
  pendingCount: number
}>()

const { resolve, reject } = useModalInstance()

const message = computed(() =>
  String(
    t(
      'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/CONFIRM_ENCRYPT_PLURAL',
      { VALUE: props.pendingCount > 1 ? String(props.pendingCount) : `"${props.fileNames[0] ?? ''}"` },
      undefined,
      props.pendingCount,
    ),
  ),
)

const filesConfirmText = computed(() =>
  props.pendingCount > 1 ? props.fileNames.join('\n') : '',
)

function encrypt(): void {
  resolve('encrypt')
}

function uploadWithoutEncryption(): void {
  resolve('upload')
}

function cancelUpload(): void {
  reject(new Error('cancelled'))
}
</script>

<template>
  <span class="close" @click="cancelUpload"></span>
  <div class="fields">
    <div class="hint">{{ message }}</div>
    <div v-if="filesConfirmText" class="hint confirm-file-list">{{ filesConfirmText }}</div>
    <div class="buttons">
      <span class="button" data-test-id="files-upload-encrypt" @click="encrypt">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_ENCRYPT') }}</span>
      </span>
      <span class="button" @click="uploadWithoutEncryption">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_DONT_ENCRYPT') }}</span>
      </span>
      <span class="button secondary_button" @click="cancelUpload">
        <span>{{ t('COREWEBCLIENT/ACTION_CANCEL') }}</span>
      </span>
    </div>
  </div>
</template>
