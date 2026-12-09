import { isClientModuleAvailable } from '@/commons/utils/settings'

export function isParanoidEncryptionModuleEnabled(): boolean {
  return isClientModuleAvailable('CoreParanoidEncryptionWebclientPlugin')
}
