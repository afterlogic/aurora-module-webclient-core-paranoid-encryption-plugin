<script setup lang="ts">
import { t } from '@/commons/i18n/i18n'

import { useParanoidEncryptionSettingsForm } from '../../composables/useParanoidEncryptionSettingsForm'

const {
  enableJscrypto,
  enableInPersonalStorage,
  allowChangeSettings,
  allowKeysManagement,
  showKeysManagement,
  keyName,
  isPgpKeysAvailable,
  isHttps,
  isImporting,
  isSaving,
  save,
  enableBackwardCompatibility,
  generateNewKey,
  importStringKey,
  importFileKey,
  readKeyFromFile,
  exportKey,
  removeJscryptoKey,
} = useParanoidEncryptionSettingsForm()
</script>

<template>
  <div class="paranoid-encryption-settings">
    <div class="panel_top">
      <h2 class="settings_heading">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HEADING_SETTINGS_TAB') }}</h2>
    </div>

    <div class="panel_center" data-test-id="settings-paranoid">
      <div class="fields">
        <div class="fieldset">
          <div v-if="!isHttps" class="row">
            <span class="value" style="color: red">
              {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_HTTPS_NEEDED') }}
            </span>
          </div>
          <div class="row">
            <label class="custom_checkbox" :class="{ checked: enableJscrypto }">
              <span class="icon"></span>
              <input
                id="enableJscrypto"
                v-model="enableJscrypto"
                type="checkbox"
                data-test-id="settings-paranoid-enable"
              />
            </label>
            <label for="enableJscrypto">
              {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_ENABLE_JSCRYPTO') }}
            </label>
          </div>
          <div
            v-show="!isPgpKeysAvailable"
            class="hint yellow-warning"
          >
            {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/WARNING_PGP_KEYS_REQUIREMENT') }}
          </div>
          <div class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HINT_ABOUT_JSCRYPTO') }}</div>
          <div class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HINT_ENCRYPTED_FOLDER') }}</div>
          <div v-show="allowChangeSettings" class="row">
            <label class="custom_checkbox" :class="{ checked: enableInPersonalStorage }">
              <span class="icon"></span>
              <input id="enableInPersonalStorage" v-model="enableInPersonalStorage" type="checkbox" />
            </label>
            <label for="enableInPersonalStorage">
              {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_ALLOW_ENCRYPT_IN_PERSONAL_STORAGE') }}
            </label>
          </div>
          <div class="hint">
            {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HINT_ENCRYPT_IN_PERSONAL_STORAGE') }}
          </div>
        </div>

        <div class="buttons">
          <span v-if="!isSaving" class="button" @click="save()">
            <span>{{ t('COREWEBCLIENT/ACTION_SAVE') }}</span>
          </span>
          <span v-else class="button">
            <span>{{ t('COREWEBCLIENT/ACTION_SAVE_IN_PROGRESS') }}</span>
          </span>
        </div>

        <div v-if="allowKeysManagement" v-show="enableJscrypto" class="fieldset keys">
          <template v-if="showKeysManagement">
            <div v-if="!keyName" class="row">
              <span class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/INFO_EMPTY_JSCRYPTO_KEY') }}</span>
            </div>
            <div v-else class="row">
              <span class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HINT_ABOUT_KEY_EXPORT') }}</span>
              <br /><br />
              <div class="items_list folders">
                <div class="item">
                  <span class="controls">
                    <span
                      class="button delete"
                      :title="t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_DELETE_KEY')"
                      @click="removeJscryptoKey()"
                    ></span>
                  </span>
                  <span class="name">
                    <span class="text">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_KEY') }}:</span>
                    <span class="text">{{ keyName }}</span>
                  </span>
                </div>
              </div>
            </div>
            <div class="buttons">
              <span
                v-if="keyName"
                class="button"
                :class="{ disabled: !isHttps || !enableJscrypto || isImporting }"
                @click="isHttps && enableJscrypto && keyName ? exportKey() : undefined"
              >
                <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_EXPORT_KEY') }}</span>
              </span>
              <span
                v-if="!keyName"
                class="button"
                :class="{ disabled: !isHttps || !enableJscrypto || isImporting }"
                @click="isHttps && enableJscrypto && !isImporting ? importFileKey() : undefined"
              >
                <span v-if="!isImporting">
                  {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_IMPORT_FILE_KEY') }}
                </span>
                <span v-else>
                  {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_IMPORT_KEY_IN_PROGRESS') }}
                </span>
              </span>
              <span
                v-if="!keyName"
                class="button"
                :class="{ disabled: !isHttps || !enableJscrypto || isImporting }"
                @click="isHttps && enableJscrypto && !isImporting ? importStringKey() : undefined"
              >
                <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_IMPORT_STRING_KEY') }}</span>
              </span>
              <span
                v-if="!keyName"
                class="button"
                :class="{ disabled: !isHttps || !enableJscrypto || isImporting }"
                @click="isHttps && enableJscrypto && !isImporting ? generateNewKey() : undefined"
              >
                <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_GENERATE_NEW_KEY') }}</span>
              </span>
              <div style="height: 0; overflow: hidden">
                <input
                  id="import-jscrypto-key-file"
                  type="file"
                  name="import-key-file"
                  @change="readKeyFromFile"
                />
              </div>
            </div>
          </template>
          <div v-else class="buttons">
            <span class="button" @click="enableBackwardCompatibility()">
              <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_ENABLE_BACKWARD_COMPATIBILITY') }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
