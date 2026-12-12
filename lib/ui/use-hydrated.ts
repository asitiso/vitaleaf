"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

// Mark JS-only controls ready on the client without waiting for auth or data.
export function useHydrated() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}
