import type { InjectionKey, Ref } from 'vue'

// What the tabs share: the chosen value, and how to choose another
export const TABS: InjectionKey<{ value: Ref<string | number | undefined>, set: (v: string | number) => void }> = Symbol('tabs')
export const STEPS: InjectionKey<{ value: Ref<string | number | undefined>, set: (v: string | number) => void, order: Ref<(string | number)[]> }> = Symbol('steps')
