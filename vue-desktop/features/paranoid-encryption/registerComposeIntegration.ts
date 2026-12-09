import { isParanoidEncryptionModuleEnabled } from './utils/isParanoidEncryptionEnabled'

let paranoidComposeIntegrationRegistered = false

/**
 * Marks Paranoid Encryption compose integration as active when the client module is available.
 * Encrypted-file confirmation is handled in `sendStorageFilesToCompose`.
 * FilesWebclient should map selections with `mapParanoidAwareFilesForComposeSend`.
 */
export function registerParanoidEncryptionComposeIntegration(): void {
  if (paranoidComposeIntegrationRegistered || !isParanoidEncryptionModuleEnabled()) {
    return
  }

  paranoidComposeIntegrationRegistered = true
}

export function isParanoidEncryptionComposeIntegrationRegistered(): boolean {
  return paranoidComposeIntegrationRegistered
}
