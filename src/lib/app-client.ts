import type { AppData } from "./app-model";
import type { AppAction } from "./app-schema";

export async function appRequest(action?: AppAction | { type: "guest" } | {
  type: "importBrowserData"; snapshot: unknown;
}, signal?: AbortSignal): Promise<AppData> {
  const response = await fetch("/api/app", action ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
    cache: "no-store", signal,
  } : { cache: "no-store", signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Không mở được dữ liệu ứng dụng.");
  return data;
}
