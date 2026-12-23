import {
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  auth,
} from '../firebase';

export interface RestFirestoreValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: null;
}

export interface RestFirestoreDoc {
  name: string;
  id: string;
  fields: Record<string, RestFirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents`;

export function buildRestDocName(collectionId: string, docId: string): string {
  return `projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/${collectionId}/${docId}`;
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    const idToken = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${idToken}`;
  }
  return headers;
}

async function readRestErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as {
      error?: { message?: string; status?: string };
    };
    if (body?.error?.message) {
      return body.error.status
        ? `${body.error.status}: ${body.error.message}`
        : body.error.message;
    }
  } catch {
    // ignore JSON parse failure
  }
  return `Firestore REST HTTP ${res.status}`;
}

export function fromRestString(
  fields: Record<string, RestFirestoreValue>,
  key: string,
  fallback = ''
): string {
  const val = fields[key]?.stringValue;
  return typeof val === 'string' ? val : fallback;
}

export function fromRestTimestampMs(
  fields: Record<string, RestFirestoreValue>,
  key: string
): number {
  const raw = fields[key]?.timestampValue;
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function toRestStringFields(
  obj: Record<string, string>
): Record<string, RestFirestoreValue> {
  const fields: Record<string, RestFirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    fields[k] = { stringValue: v };
  }
  return fields;
}

export async function restGetDocument(
  collectionId: string,
  docId: string
): Promise<RestFirestoreDoc | null> {
  const headers = await buildAuthHeaders();
  const url = `${FIRESTORE_REST_BASE}/${encodeURIComponent(collectionId)}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, { method: 'GET', headers });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(await readRestErrorMessage(res));
  }
  const data = (await res.json()) as {
    name?: string;
    fields?: Record<string, RestFirestoreValue>;
    createTime?: string;
    updateTime?: string;
  };
  return {
    name: data.name ?? buildRestDocName(collectionId, docId),
    id: (data.name ?? docId).split('/').pop() ?? docId,
    fields: data.fields ?? {},
    createTime: data.createTime,
    updateTime: data.updateTime,
  };
}

export async function restListCollection(
  collectionId: string,
  maxLimit: number
): Promise<RestFirestoreDoc[]> {
  const headers = await buildAuthHeaders();
  const res = await fetch(`${FIRESTORE_REST_BASE}:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        limit: maxLimit,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(await readRestErrorMessage(res));
  }
  const rows = (await res.json()) as Array<{
    document?: {
      name?: string;
      fields?: Record<string, RestFirestoreValue>;
      createTime?: string;
      updateTime?: string;
    };
  }>;
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row) => Boolean(row.document?.name))
    .map((row) => {
      const d = row.document!;
      const name = d.name ?? '';
      return {
        name,
        id: name.split('/').pop() ?? '',
        fields: d.fields ?? {},
        createTime: d.createTime,
        updateTime: d.updateTime,
      };
    });
}

export interface RestCommitWrite {
  update?: {
    name: string;
    fields: Record<string, RestFirestoreValue>;
  };
  updateTransforms?: Array<{
    fieldPath: string;
    setToServerValue: 'REQUEST_TIME';
  }>;
  delete?: string;
}

export async function restCommitWrites(
  writes: RestCommitWrite[]
): Promise<void> {
  if (writes.length === 0) return;
  const headers = await buildAuthHeaders();
  const res = await fetch(`${FIRESTORE_REST_BASE}:commit`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ writes }),
  });
  if (!res.ok) {
    throw new Error(await readRestErrorMessage(res));
  }
}

export async function restDeleteDocument(
  collectionId: string,
  docId: string
): Promise<void> {
  const headers = await buildAuthHeaders();
  const url = `${FIRESTORE_REST_BASE}/${encodeURIComponent(collectionId)}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, { method: 'DELETE', headers });
  if (res.status === 404) return;
  if (!res.ok) {
    throw new Error(await readRestErrorMessage(res));
  }
}
