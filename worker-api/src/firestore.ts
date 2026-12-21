import type { TrackingResult } from "./types";

const FIRESTORE_BASE =
  "https://firestore.googleapis.com/v1/projects/octopusperfumes/databases/(default)/documents";

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export interface FirestoreDoc {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

export function decodeValue(val: FirestoreValue | undefined): unknown {
  if (!val || typeof val !== "object") return undefined;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("stringValue" in val) return val.stringValue;
  if ("arrayValue" in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map(decodeValue)
      : [];
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeValue(v);
    }
    return out;
  }
  return undefined;
}

export function decodeFields(
  fields?: Record<string, FirestoreValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeValue(v);
  }
  return out;
}

export function encodeValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return { integerValue: "0" };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(encodeValue) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = encodeValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export async function fsGetDoc(
  docPath: string
): Promise<{ exists: boolean; data: Record<string, unknown>; name?: string }> {
  const cleanPath = docPath.replace(/^\/+/, "");
  const res = await fetch(`${FIRESTORE_BASE}/${cleanPath}`, { method: "GET" });
  if (res.status === 404) return { exists: false, data: {} };
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore GET ${cleanPath} failed (${res.status}): ${errText.slice(0, 150)}`);
  }
  const json = (await res.json()) as FirestoreDoc;
  return {
    exists: true,
    data: decodeFields(json.fields),
    name: json.name,
  };
}

export async function fsSetMerge(
  docPath: string,
  payload: Record<string, unknown>
): Promise<void> {
  const cleanPath = docPath.replace(/^\/+/, "");
  const entries = Object.entries(payload).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return;

  const params = new URLSearchParams();
  const fields: Record<string, FirestoreValue> = {};
  for (const [key, value] of entries) {
    params.append("updateMask.fieldPaths", key);
    fields[key] = encodeValue(value);
  }

  const res = await fetch(`${FIRESTORE_BASE}/${cleanPath}?${params.toString()}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore PATCH ${cleanPath} failed (${res.status}): ${errText.slice(0, 150)}`);
  }
}

export async function fsRunQuery(
  parentDocPath: string,
  structuredQuery: Record<string, unknown>
): Promise<Array<{ id: string; docPath: string; data: Record<string, unknown> }>> {
  const base = parentDocPath
    ? `${FIRESTORE_BASE}/${parentDocPath.replace(/^\/+/, "")}:runQuery`
    : `${FIRESTORE_BASE}:runQuery`;

  const res = await fetch(base, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore runQuery failed (${res.status}): ${errText.slice(0, 150)}`);
  }

  const rows = (await res.json()) as Array<{ document?: FirestoreDoc }>;
  const results: Array<{ id: string; docPath: string; data: Record<string, unknown> }> = [];
  const prefix = "projects/octopusperfumes/databases/(default)/documents/";
  for (const row of rows) {
    if (!row.document?.name) continue;
    const relPath = row.document.name.startsWith(prefix)
      ? row.document.name.slice(prefix.length)
      : row.document.name;
    const parts = relPath.split("/");
    results.push({
      id: parts[parts.length - 1] || "",
      docPath: relPath,
      data: decodeFields(row.document.fields),
    });
  }
  return results;
}

export async function fsListCollection(
  collectionPath: string,
  pageSize = 300,
  maxPages = 4
): Promise<Array<{ id: string; docPath: string; data: Record<string, unknown>; createTime?: string; updateTime?: string }>> {
  const cleanCol = collectionPath.replace(/^\/+|\/+$/g, "");
  const out: Array<{ id: string; docPath: string; data: Record<string, unknown>; createTime?: string; updateTime?: string }> = [];
  const prefix = "projects/octopusperfumes/databases/(default)/documents/";
  let pageToken = "";

  for (let page = 0; page < maxPages; page++) {
    const params = new URLSearchParams({ pageSize: String(pageSize) });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(`${FIRESTORE_BASE}/${cleanCol}?${params.toString()}`, {
      method: "GET",
    });
    if (!res.ok) {
      if (res.status === 404) return out;
      const errText = await res.text().catch(() => "");
      throw new Error(`Firestore LIST ${cleanCol} failed (${res.status}): ${errText.slice(0, 150)}`);
    }
    const json = (await res.json()) as {
      documents?: Array<FirestoreDoc & { createTime?: string; updateTime?: string }>;
      nextPageToken?: string;
    };

    for (const doc of json.documents || []) {
      if (!doc.name) continue;
      const relPath = doc.name.startsWith(prefix) ? doc.name.slice(prefix.length) : doc.name;
      const parts = relPath.split("/");
      out.push({
        id: parts[parts.length - 1] || "",
        docPath: relPath,
        data: decodeFields(doc.fields),
        createTime: doc.createTime,
        updateTime: doc.updateTime,
      });
    }

    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }

  return out;
}

export function computeOrderTracking(createdAt: Date, now?: Date): TrackingResult {
  const currentDate = now || new Date();
  const diffDays = (currentDate.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays < 10) {
    const eddDate = new Date(createdAt.getTime() + 26 * 86400000);
    return {
      status: "Processing at Warehouse",
      statusDetail: "Order processing at warehouse, waiting for being packed.",
      stepIndex: 1,
      phase: "processing",
      courier: "Pending Assignment",
      awb: "",
      edd: eddDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  if (diffDays < 28) {
    const eddDate = new Date(createdAt.getTime() + 26 * 86400000);
    return {
      status: "Order Shipped",
      statusDetail: "Order shipped via Maruti Couriers.",
      stepIndex: 2,
      phase: "shipped",
      courier: "Maruti Couriers",
      awb: "",
      edd: eddDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  const refundByDate = new Date(currentDate.getTime() + 28 * 86400000);
  return {
    status: "Delivery Failed",
    statusDetail:
      "Delivery agent tried to reach customer but customer was unable, package returning to seller, refund will be initiated in next 28 days.",
    stepIndex: 3,
    phase: "failed",
    courier: "Maruti Couriers",
    awb: "",
    edd: "—",
    trackingUrl: undefined,
    refundNote: `Refund will be initiated within next 28 days (by ${refundByDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}). Amount will be credited to original payment source.`,
  };
}
