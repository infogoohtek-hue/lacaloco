import type { AppData } from "./app-model";
import { appRequest } from "./app-client";

export async function migrateBrowserData(data: AppData, profileId: string) {
  if (data.legacyImported || !globalThis.indexedDB?.databases) return data;
  const databases = await indexedDB.databases();
  if (!databases.some(({ name }) => name === "lacalo")) return data;

  const record = await new Promise<Record<string, unknown> | undefined>((resolve, reject) => {
    const request = indexedDB.open("lacalo");
    request.onupgradeneeded = () => request.transaction?.abort();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("accounts")) {
        db.close();
        resolve(undefined);
        return;
      }
      const transaction = db.transaction("accounts", "readonly");
      const read = transaction.objectStore("accounts").get(profileId);
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      transaction.oncomplete = transaction.onabort = () => db.close();
    };
  });
  if (!record) return data;

  const { displayName, saved, following, answers, groups, plans } = record;
  return appRequest({ type: "importBrowserData", snapshot: { displayName, saved, following, answers, groups, plans } });
}
