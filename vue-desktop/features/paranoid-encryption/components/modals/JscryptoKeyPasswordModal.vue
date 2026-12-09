<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

const props = defineProps<{
  headingKey?: string
  infoKey?: string
  labelKey?: string
  inputLabelKey?: string
}>()

const { resolve, reject, registerEnterHandler } = useModalInstance()
const password = ref('')

function submit(): void {
  resolve(password.value)
}

function cancel(): void {
  reject(new Error('cancelled'))
}

onMounted(() => {
  registerEnterHandler(submit)
})
</script>

<template>
  <template v-if="props.inputLabelKey">
    <div class="row">
      <span class="label">{{ t(props.inputLabelKey) }}</span>
    </div>
    <br />
  </template>
  <span v-else-if="props.headingKey" class="popup_heading">
    {{ t(props.headingKey) }}
  </span>
  <div class="fields">
    <div v-if="infoKey" class="row hint">
      <span class="value">{{ t(infoKey) }}</span>
    </div>
    <div class="fieldset">
      <div class="row">
        <span class="label">{{
          t(props.labelKey ?? 'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_KEY_PASSWORD')
        }}</span>
        <input
          v-model="password"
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
