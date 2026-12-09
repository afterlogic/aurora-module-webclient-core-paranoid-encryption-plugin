<script setup lang="ts">
import { useModalInstance } from '@/commons/composables/useModalInstance'
import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'
import { ModalDismissedError } from '@/commons/store/modal.types'

const { resolve, reject } = useModalInstance()
const modal = useModal()

function exportKey(): void {
  resolve('export')
}

async function deleteKey(): Promise<void> {
  try {
    await modal.confirm({
      message: t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/CONFIRM_DELETE_KEY'),
      okText: t('COREWEBCLIENT/ACTION_DELETE'),
    })
    resolve('delete')
  } catch (error) {
    if (error instanceof ModalDismissedError) {
      return
    }

    throw error
  }
}

function close(): void {
  reject(new Error('cancelled'))
}
</script>

<template>
  <div class="fields">
    <div class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/CONFIRM_DELETE_KEY') }}</div>
    <div class="buttons">
      <span class="button" @click="exportKey">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_EXPORT_KEY') }}</span>
      </span>
      <span class="button" @click="deleteKey">
        <span>{{ t('COREWEBCLIENT/ACTION_DELETE') }}</span>
      </span>
      <span class="button secondary_button" @click="close">
        <span>{{ t('COREWEBCLIENT/ACTION_CLOSE') }}</span>
      </span>
    </div>
  </div>
</template>
