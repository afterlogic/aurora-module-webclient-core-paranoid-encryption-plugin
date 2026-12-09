<script setup lang="ts">
import { ref } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

import { useDontRemindMeMutation } from '../../queries/dontRemindMe.mutation'

const props = defineProps<{
  fileName: string
}>()

const { resolve, reject } = useModalInstance()
const dontRemindMeMutation = useDontRemindMeMutation()
const dontRemindMe = ref(false)

const message = t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/MESSAGE_OUTDATED_ENCRYPTION_METHOD', {
  FILENAME: props.fileName,
})

async function continueDownload(): Promise<void> {
  if (dontRemindMe.value) {
    try {
      await dontRemindMeMutation.mutateAsync()
    } catch {
      // handled by API wrapper
    }
  }

  resolve(true)
}

function cancel(): void {
  reject(new Error('cancelled'))
}
</script>

<template>
  <div class="fields">
    <div class="row">
      <div v-html="message"></div>
    </div>
    <div class="row">
      <span class="value">
        <label class="custom_checkbox" :class="{ checked: dontRemindMe }">
          <span class="icon"></span>
          <input id="dontRemindMe" v-model="dontRemindMe" type="checkbox" />
        </label>
        <label for="dontRemindMe">
          {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_DONT_REMIND_ME') }}
        </label>
      </span>
    </div>
    <div class="buttons">
      <span class="button" @click="continueDownload">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_CONTINUE') }}</span>
      </span>
      <span class="button secondary_button" @click="cancel">
        <span>{{ t('COREWEBCLIENT/ACTION_CANCEL') }}</span>
      </span>
    </div>
  </div>
</template>
