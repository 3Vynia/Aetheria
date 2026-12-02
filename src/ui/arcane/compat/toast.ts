import { reactive } from 'vue'

/* The notices at the corner of the screen, with the same call as PrimeVue's useToast(): add({ severity, detail, life, icon }).
   Toast.vue draws them; each leaves on its own after its life, or when closed */
export type ToastMessage = { id: number, severity: string, summary?: string, detail: string, life: number, icon?: string }
export const toasts = reactive<ToastMessage[]>([])
const MAX = 6
let seq = 0
const timers = new Map<number, ReturnType<typeof setTimeout>>()
export function removeToast(id: number) {
  const i = toasts.findIndex(m => m.id === id)
  if (i >= 0) toasts.splice(i, 1)
  clearTimeout(timers.get(id)); timers.delete(id)
}
export function holdToast(id: number) { clearTimeout(timers.get(id)); timers.delete(id) }
export function releaseToast(id: number, life = 2500) { timers.set(id, setTimeout(() => removeToast(id), life)) }
export function useToast() {
  return {
    add(m: Omit<ToastMessage, 'id' | 'life'> & { life?: number }) {
      const msg = { id: ++seq, life: 3500, ...m }
      toasts.unshift(msg)
      while (toasts.length > MAX) removeToast(toasts[toasts.length - 1]!.id)
      if (msg.life > 0) releaseToast(msg.id, msg.life)
    },
    removeAllGroups() { [...toasts].forEach(m => removeToast(m.id)) },
  }
}
