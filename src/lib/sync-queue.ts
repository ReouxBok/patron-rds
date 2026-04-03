export interface QueueItem {
  id: string;
  type: "facture" | "devis" | "scan" | "client";
  payload: unknown;
  createdAt: string;
  retries: number;
}

const STORAGE_KEY = "patron-sync-queue";

export function getQueue(): QueueItem[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveQueue(queue: QueueItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
}

export function addToQueue(item: Omit<QueueItem, "id" | "createdAt" | "retries">) {
  const queue = getQueue();
  queue.push({
    ...item,
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    retries: 0,
  });
  saveQueue(queue);
}

export function removeFromQueue(id: string) {
  saveQueue(getQueue().filter((q) => q.id !== id));
}

export function incrementRetries(id: string) {
  const queue = getQueue();
  const item = queue.find((q) => q.id === id);
  if (item) item.retries++;
  saveQueue(queue);
}

const ENDPOINTS: Record<QueueItem["type"], { method: string; url: string }> = {
  facture: { method: "PUT", url: "/api/bleez/factures" },
  devis: { method: "PUT", url: "/api/bleez/devis" },
  scan: { method: "POST", url: "/api/bleez/scans" },
  client: { method: "PUT", url: "/api/bleez/clients" },
};

export async function processQueue(): Promise<{
  success: number;
  failed: number;
}> {
  const queue = getQueue();
  let success = 0;
  let failed = 0;

  for (const item of queue) {
    if (item.retries >= 3) continue;

    const endpoint = ENDPOINTS[item.type];
    try {
      const res = await fetch(endpoint.url, {
        method: endpoint.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });

      if (res.ok) {
        removeFromQueue(item.id);
        success++;
      } else {
        incrementRetries(item.id);
        failed++;
      }
    } catch {
      incrementRetries(item.id);
      failed++;
    }
  }

  return { success, failed };
}

export function isOnline(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}
