/// <reference types="vite/client" />
import { type IStyleStore, type OnStyleChangedCallback } from "../definitions";
import { getStyleUrlFromAddressbarAndRemoveItIfNeeded } from "../urlopen";
import { ApiStyleStore } from "./apistore";
import { StyleStore } from "./stylestore";
import { loadBackendStyle } from "../terra-cognita";



export async function createStyleStore(onStyleChanged: OnStyleChangedCallback): Promise<IStyleStore> {
  getStyleUrlFromAddressbarAndRemoveItIfNeeded();
  let styleStore: IStyleStore;
  if (import.meta.env.MODE === "desktop") {
    const apiStyleStore = new ApiStyleStore({
      onLocalStyleChange: mapStyle => onStyleChanged(mapStyle, {save: false}),
    });
    try {
      await apiStyleStore.init();
      styleStore = apiStyleStore;
    } catch {
      styleStore = new StyleStore();
    }
  } else {
    styleStore = new StyleStore();
  }
  let styleToLoad;
  try {
    styleToLoad = await loadBackendStyle();
  } catch {
    styleToLoad = await styleStore.getLatestStyle();
  }


  onStyleChanged(styleToLoad, {initialLoad: true, save: false});
  return styleStore;
}

export type { IStyleStore };
