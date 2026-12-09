import { markRaw } from 'vue'

import { registerSettingsTab } from '@/features/settings/utils/settingsTabsRegistry'

import ParanoidEncryptionSettingsForm from './components/settings/ParanoidEncryptionSettingsForm.vue'
import { isParanoidEncryptionSettingsAvailable } from './composables/useParanoidEncryptionSettingsForm'

export function registerParanoidEncryptionSettingsTabs(): void {
  if (!isParanoidEncryptionSettingsAvailable()) {
    return
  }

  registerSettingsTab({
    name: 'paranoid-encryption',
    titleKey: 'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_SETTINGS_TAB',
    component: markRaw(ParanoidEncryptionSettingsForm),
  })
}
