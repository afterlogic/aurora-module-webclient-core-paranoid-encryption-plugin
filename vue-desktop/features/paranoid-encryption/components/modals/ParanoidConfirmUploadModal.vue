<script setup lang="ts">
import { computed } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

const props = defineProps<{
  fileNames: string[]
  pendingCount: number
  errorText?: string
}>()

const { resolve, reject } = useModalInstance()

const message = computed(() =>
  String(
    t(
      'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/CONFIRM_UPLOAD_PLURAL',
      { VALUE: props.pendingCount > 1 ? String(props.pendingCount) : `"${props.fileNames[0] ?? ''}"` },
      undefined,
      props.pendingCount,
    ),
  ),
)

const filesConfirmText = computed(() =>
  props.pendingCount > 1 ? props.fileNames.join('\n') : '',
)

function upload(): void {
  resolve('upload')
}

function cancelUpload(): void {
  reject(new Error('cancelled'))
}
</script>

<template>
  <span class="close" @click="cancelUpload"></span>
  <div class="fields">
    <div v-if="errorText" class="hint" style="color: red">{{ errorText }}</div>
    <div class="hint">{{ message }}</div>
    <div v-if="filesConfirmText" class="hint confirm-file-list">{{ filesConfirmText }}</div>
    <div class="buttons">
      <span class="button" @click="upload">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_UPLOAD') }}</span>
      </span>
      <span class="button secondary_button" @click="cancelUpload">
        <span>{{ t('COREWEBCLIENT/ACTION_CANCEL') }}</span>
      </span>
    </div>
  </div>
</template>
