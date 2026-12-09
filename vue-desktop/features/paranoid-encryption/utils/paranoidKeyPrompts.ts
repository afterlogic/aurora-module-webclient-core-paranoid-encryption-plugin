import type { Component } from 'vue'

import type { useModal } from '@/commons/composables/useModal'

import JscryptoEncryptKeyPasswordModal from '../components/modals/JscryptoEncryptKeyPasswordModal.vue'
import JscryptoGetTemporaryKeyModal from '../components/modals/JscryptoGetTemporaryKeyModal.vue'
import JscryptoKeyPasswordModal from '../components/modals/JscryptoKeyPasswordModal.vue'
import ParanoidOutdatedEncryptionMethodModal from '../components/modals/ParanoidOutdatedEncryptionMethodModal.vue'

type ModalApi = ReturnType<typeof useModal>

export async function promptJscryptoDecryptPassword(modal: ModalApi): Promise<string> {
  const password = await modal.openModal<string>(JscryptoKeyPasswordModal, {
    headingKey: 'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HEADING_DECRYPT_KEY_PASSWORD',
    infoKey: 'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/INFO_DECRYPT_KEY_PASSWORD',
    labelKey: 'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_KEY_PASSWORD',
    inputLabelKey: 'COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_INPUT_PASSWORD',
  }).promise

  if (!password) {
    throw new Error('cancelled')
  }

  return password
}

export async function promptJscryptoEncryptPassword(modal: ModalApi): Promise<string> {
  const password = await modal.openModal<string>(JscryptoEncryptKeyPasswordModal).promise

  if (!password) {
    throw new Error('cancelled')
  }

  return password
}

export async function promptJscryptoTemporaryKey(modal: ModalApi): Promise<string> {
  const key = await modal.openModal<string>(JscryptoGetTemporaryKeyModal).promise

  if (!key) {
    throw new Error('cancelled')
  }

  return key
}

export async function confirmOutdatedEncryptionMethod(
  modal: ModalApi,
  fileName: string,
): Promise<boolean> {
  try {
    const confirmed = await modal.openModal<boolean>(ParanoidOutdatedEncryptionMethodModal, {
      fileName,
    }).promise

    return confirmed === true
  } catch {
    return false
  }
}

export async function openParanoidModal<T>(
  modal: ModalApi,
  component: Component,
  props: Record<string, unknown> = {},
  rootClass = 'popup paranoid_encryption_popup',
): Promise<T | null> {
  try {
    return (await modal.openModal<T>(component, props, {
      rootClass,
      closeOnBackdropClick: true,
      closeOnEscape: true,
    }).promise) ?? null
  } catch {
    return null
  }
}
