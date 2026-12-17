import { useSyncExternalStore } from "react";
import { getState, subscribe, type GoldState } from "../lib/goldStore";

/** Subscribes a component to the shared live gold price store. */
export function useGold(): GoldState {
  return useSyncExternalStore(subscribe, getState, getState);
}
