import { useSyncExternalStore } from 'react'

type CartDrawerState = {
  isOpen: boolean
}

let state: CartDrawerState = { isOpen: false }
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

export const cartDrawerStore = {
  open() {
    if (state.isOpen) return
    state = { isOpen: true }
    emit()
  },
  close() {
    if (!state.isOpen) return
    state = { isOpen: false }
    emit()
  },
  toggle() {
    state = { isOpen: !state.isOpen }
    emit()
  },
  getSnapshot() {
    return state
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export function useCartDrawer() {
  const snapshot = useSyncExternalStore(
    cartDrawerStore.subscribe,
    cartDrawerStore.getSnapshot,
    cartDrawerStore.getSnapshot,
  )

  return {
    isOpen: snapshot.isOpen,
    open: cartDrawerStore.open,
    close: cartDrawerStore.close,
    toggle: cartDrawerStore.toggle,
  }
}
