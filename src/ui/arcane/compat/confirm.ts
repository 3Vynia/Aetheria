import { shallowRef } from 'vue'

/* The confirmations of the game, with the same calls as PrimeVue's useConfirm(): require({ header, message, icon,
   acceptLabel, rejectLabel, acceptProps, rejectProps, accept, reject }) shows one; ConfirmDialog draws it */
export type ConfirmOptions = {
  header?: string, message?: string, icon?: string, acceptLabel?: string, rejectLabel?: string,
  acceptProps?: Record<string, unknown>, rejectProps?: Record<string, unknown>, accept?: () => void, reject?: () => void, onHide?: () => void,
}
export const current = shallowRef<ConfirmOptions | null>(null)
export function useConfirm() {
  return {
    require(opts: ConfirmOptions) { current.value = opts },
    close() { current.value = null },
  }
}
