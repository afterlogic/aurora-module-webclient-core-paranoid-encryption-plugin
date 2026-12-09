import { useMutation } from '@tanstack/vue-query'

import { patchAppDataSection } from '@/commons/utils/storages/storages'

import { postParanoidEncryptionMethod } from '../utils/paranoidEncryptionApi'

export function useDontRemindMeMutation() {
  return useMutation({
    mutationFn: async () => {
      await postParanoidEncryptionMethod('DontRemindMe', {})
    },
    onSuccess: () => {
      patchAppDataSection('CoreParanoidEncryptionWebclientPlugin', {
        DontRemindMe: true,
      })
    },
  })
}
