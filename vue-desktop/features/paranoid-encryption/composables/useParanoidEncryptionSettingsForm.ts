import { computed, ref } from 'vue'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { getBoolSetting, getRawSetting, isClientModuleAvailable } from '@/commons/utils/settings'
import { patchAppDataSection } from '@/commons/utils/storages/storages'
import { useSettingsTabLifecycle } from '@/features/settings/composables/useSettingsTabLifecycle'

import JscryptoDeleteKeyModal from '../components/modals/JscryptoDeleteKeyModal.vue'
import JscryptoExportInformationModal from '../components/modals/JscryptoExportInformationModal.vue'
import JscryptoGenerateKeyModal from '../components/modals/JscryptoGenerateKeyModal.vue'
import JscryptoImportKeyStringModal from '../components/modals/JscryptoImportKeyStringModal.vue'
import { useUpdateParanoidEncryptionSettingsMutation } from '../queries/updateParanoidEncryptionSettings.mutation'
import { FILES_STORAGES_QUERY_KEY } from '@/features/files/queries/getStorages.query'
import { jscryptoKey } from '../utils/jscryptoKey'
import {
  openParanoidModal,
  promptJscryptoDecryptPassword,
  promptJscryptoEncryptPassword,
} from '../utils/paranoidKeyPrompts'

const PARANOID_ENCRYPTION_TAB_NAME = 'paranoid-encryption'

function readSection(): Record<string, unknown> {
  const raw = getRawSetting('CoreParanoidEncryptionWebclientPlugin')

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }

  return {}
}

export function isParanoidEncryptionSettingsAvailable(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  const hasBlobSupport =
    typeof window.Blob !== 'undefined' &&
    typeof window.URL !== 'undefined' &&
    typeof window.URL.createObjectURL === 'function'

  return (
    hasBlobSupport &&
    Boolean(window.crypto?.subtle) &&
    isClientModuleAvailable('CoreParanoidEncryptionWebclientPlugin')
  )
}

export function useParanoidEncryptionSettingsForm() {
  const updateSettingsMutation = useUpdateParanoidEncryptionSettingsMutation()
  const modal = useModal()
  const { showReport, showError } = useReportPanel()

  const enableJscrypto = ref(getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableModule', false))
  const enableInPersonalStorage = ref(
    getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableInPersonalStorage', false),
  )
  const allowChangeSettings = getBoolSetting(
    'CoreParanoidEncryptionWebclientPlugin.AllowChangeSettings',
    true,
  )
  const allowBackwardCompatibility = getBoolSetting(
    'CoreParanoidEncryptionWebclientPlugin.AllowBackwardCompatibility',
    true,
  )
  const allowKeysManagement = ref(
    allowBackwardCompatibility || jscryptoKey.loadKeyName() !== '',
  )
  const showKeysManagement = ref(jscryptoKey.loadKeyName() !== '')
  const keyName = ref('')
  const isPgpKeysAvailable = ref(true)
  const isImporting = ref(false)

  const isHttps = window.location.protocol === 'https:'
  const isSaving = computed(() => updateSettingsMutation.isPending.value)

  async function promptEncryptPassword(): Promise<string> {
    return promptJscryptoEncryptPassword(modal)
  }

  async function promptDecryptPassword(): Promise<string> {
    return promptJscryptoDecryptPassword(modal)
  }

  function revert(): void {
    enableJscrypto.value = getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableModule', false)
    enableInPersonalStorage.value = getBoolSetting(
      'CoreParanoidEncryptionWebclientPlugin.EnableInPersonalStorage',
      false,
    )
  }

  function hasUnsavedChanges(): boolean {
    return (
      enableJscrypto.value !==
        getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableModule', false) ||
      enableInPersonalStorage.value !==
        getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableInPersonalStorage', false)
    )
  }

  async function refreshKeyState(): Promise<void> {
    keyName.value = jscryptoKey.loadKeyName()
    showKeysManagement.value = keyName.value !== ''
    allowKeysManagement.value = allowBackwardCompatibility || keyName.value !== ''
    isPgpKeysAvailable.value = await jscryptoKey.isPrivatePgpKeyAvailable()
  }

  async function onShow(): Promise<void> {
    revert()
    await refreshKeyState()
  }

  async function save(): Promise<void> {
    if (!hasUnsavedChanges()) {
      return
    }

    try {
      await updateSettingsMutation.mutateAsync({
        EnableModule: enableJscrypto.value,
        EnableInPersonalStorage: enableInPersonalStorage.value,
      })

      patchAppDataSection('CoreParanoidEncryptionWebclientPlugin', {
        EnableModule: enableJscrypto.value,
        EnableInPersonalStorage: enableInPersonalStorage.value,
      })

      void queryClient.invalidateQueries({ queryKey: FILES_STORAGES_QUERY_KEY })
      showReport(t('COREWEBCLIENT/REPORT_SETTINGS_UPDATE_SUCCESS'))
    } catch {
      // handled by API wrapper
    }
  }

  function enableBackwardCompatibility(): void {
    showKeysManagement.value = true
  }

  async function generateNewKey(): Promise<void> {
    try {
      const keyName = await openParanoidModal<string>(modal, JscryptoGenerateKeyModal)

      if (!keyName) {
        return
      }

      await jscryptoKey.generateAndStoreKey(keyName, promptEncryptPassword)
      await refreshKeyState()

      const shouldExport = await openParanoidModal<boolean>(
        modal,
        JscryptoExportInformationModal,
      )

      if (shouldExport) {
        await exportKey()
      }
    } catch {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_GENERATE_KEY'))
    }
  }

  async function importStringKey(): Promise<void> {
    try {
      const result = await modal.openModal<{ keyName: string; keyData: string }>(
        JscryptoImportKeyStringModal,
      ).promise

      if (!result) {
        return
      }

      isImporting.value = true
      await jscryptoKey.importKeyFromString(result.keyName, result.keyData, promptEncryptPassword)
      await refreshKeyState()
    } catch {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_IMPORT_KEY'))
    } finally {
      isImporting.value = false
    }
  }

  function importFileKey(): void {
    const input = document.getElementById('import-jscrypto-key-file') as HTMLInputElement | null

    input?.click()
  }

  async function readKeyFromFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]

    input.value = ''

    if (!file) {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_IMPORT_KEY'))
      return
    }

    isImporting.value = true

    try {
      await jscryptoKey.importKeyFromFile(file, promptEncryptPassword)
      await refreshKeyState()
    } catch {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_IMPORT_KEY'))
    } finally {
      isImporting.value = false
    }
  }

  async function exportKey(): Promise<void> {
    try {
      await jscryptoKey.exportKey(promptDecryptPassword)
    } catch {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_LOAD_KEY'))
    }
  }

  async function removeJscryptoKey(): Promise<void> {
    try {
      const decision = await openParanoidModal<'export' | 'delete'>(
        modal,
        JscryptoDeleteKeyModal,
      )

      if (decision === 'export') {
        await exportKey()
        return
      }

      if (decision === 'delete') {
        jscryptoKey.deleteKey()
        await refreshKeyState()
      }
    } catch {
      // dismissed
    }
  }

  useSettingsTabLifecycle(PARANOID_ENCRYPTION_TAB_NAME, {
    hasUnsavedChanges,
    revert,
    onShow: () => {
      void onShow()
    },
  })

  return {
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
  }
}
