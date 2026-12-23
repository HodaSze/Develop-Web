import {
  BrandGuidelineRecord,
  CREATIVE_ASSET_CATEGORIES,
  CREATIVE_CHANNELS,
  CREATIVE_STATUS_FLOW,
  CreativeAssetCategory,
  CreativeAssetRecord,
  CreativeAssetStatus,
  CreativeChannel,
  CreativeContentItem,
  CreativeContentStatus,
  CreativeOwnerDivision,
  DEFAULT_BRAND_GUIDELINE,
  STUDIO_DIVISIONS,
  STUDIO_MEMBER_DIVISIONS,
  StudioDivision,
  StudioMemberRecord,
  isValidAssetOrImageRef,
  isValidSafeHttpUrl,
} from '../data/creativeStudioData';
import { OperationType, handleFirestoreError } from '../firebase';
import { buildValidDocId } from './cateringFirestore';
import {
  RestFirestoreValue,
  buildRestDocName,
  fromRestString,
  fromRestTimestampMs,
  restCommitWrites,
  restDeleteDocument,
  restGetDocument,
  restListCollection,
  toRestStringFields,
} from './firestoreRestClient';

const VALID_CHANNELS = new Set<string>(CREATIVE_CHANNELS);
const VALID_STATUSES = new Set<string>(CREATIVE_STATUS_FLOW.map((s) => s.id));
const VALID_OWNER_DIVISIONS = new Set<string>(STUDIO_DIVISIONS);
const VALID_MEMBER_DIVISIONS = new Set<string>(STUDIO_MEMBER_DIVISIONS);
const VALID_ASSET_CATEGORIES = new Set<string>(CREATIVE_ASSET_CATEGORIES);
const VALID_ASSET_STATUSES = new Set<string>(['draft', 'approved', 'archived']);

function clamp(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function parseStudioMemberFromRest(
  id: string,
  f: Record<string, RestFirestoreValue>
): StudioMemberRecord {
  const div = fromRestString(f, 'division', 'Branding & Marketing');
  return {
    uid: fromRestString(f, 'uid', id),
    email: fromRestString(f, 'email'),
    displayName: fromRestString(f, 'displayName'),
    division: VALID_MEMBER_DIVISIONS.has(div)
      ? (div as StudioDivision)
      : 'Branding & Marketing',
  };
}

function parseCreativeContentFromRest(
  id: string,
  f: Record<string, RestFirestoreValue>
): CreativeContentItem {
  const ch = fromRestString(f, 'channel', 'Instagram Feed');
  const st = fromRestString(f, 'status', 'idea');
  const owner = fromRestString(f, 'divisionOwner', 'Branding & Marketing');
  return {
    id: fromRestString(f, 'id', id),
    title: fromRestString(f, 'title'),
    pillar: fromRestString(f, 'pillar'),
    channel: VALID_CHANNELS.has(ch)
      ? (ch as CreativeChannel)
      : 'Instagram Feed',
    format: fromRestString(f, 'format'),
    status: VALID_STATUSES.has(st) ? (st as CreativeContentStatus) : 'idea',
    publishDate: fromRestString(f, 'publishDate'),
    divisionOwner: VALID_OWNER_DIVISIONS.has(owner)
      ? (owner as CreativeOwnerDivision)
      : 'Branding & Marketing',
    assigneeName: fromRestString(f, 'assigneeName'),
    menuRefId: fromRestString(f, 'menuRefId'),
    menuRefLabel: fromRestString(f, 'menuRefLabel'),
    brief: fromRestString(f, 'brief'),
    hook: fromRestString(f, 'hook'),
    caption: fromRestString(f, 'caption'),
    cta: fromRestString(f, 'cta'),
    hashtags: fromRestString(f, 'hashtags'),
    designBrief: fromRestString(f, 'designBrief'),
    referenceAssetUrl: fromRestString(f, 'referenceAssetUrl'),
    assetUrl: fromRestString(f, 'assetUrl'),
    notes: fromRestString(f, 'notes'),
    createdByUid: fromRestString(f, 'createdByUid'),
    createdByName: fromRestString(f, 'createdByName'),
    updatedByUid: fromRestString(f, 'updatedByUid'),
    updatedByName: fromRestString(f, 'updatedByName'),
    createdAtMs: fromRestTimestampMs(f, 'createdAt'),
    updatedAtMs: fromRestTimestampMs(f, 'updatedAt'),
  };
}

function parseBrandGuidelineFromRest(
  f: Record<string, RestFirestoreValue>
): BrandGuidelineRecord {
  return {
    id: 'main',
    brandSummary: fromRestString(
      f,
      'brandSummary',
      DEFAULT_BRAND_GUIDELINE.brandSummary
    ),
    tagline: fromRestString(f, 'tagline', DEFAULT_BRAND_GUIDELINE.tagline),
    toneOfVoice: fromRestString(
      f,
      'toneOfVoice',
      DEFAULT_BRAND_GUIDELINE.toneOfVoice
    ),
    audience: fromRestString(f, 'audience', DEFAULT_BRAND_GUIDELINE.audience),
    keyMessages: fromRestString(
      f,
      'keyMessages',
      DEFAULT_BRAND_GUIDELINE.keyMessages
    ),
    dosText: fromRestString(f, 'dosText', DEFAULT_BRAND_GUIDELINE.dosText),
    dontsText: fromRestString(f, 'dontsText', DEFAULT_BRAND_GUIDELINE.dontsText),
    primaryColorHex: fromRestString(
      f,
      'primaryColorHex',
      DEFAULT_BRAND_GUIDELINE.primaryColorHex
    ),
    accentColorHex: fromRestString(
      f,
      'accentColorHex',
      DEFAULT_BRAND_GUIDELINE.accentColorHex
    ),
    surfaceColorHex: fromRestString(
      f,
      'surfaceColorHex',
      DEFAULT_BRAND_GUIDELINE.surfaceColorHex
    ),
    inkColorHex: fromRestString(
      f,
      'inkColorHex',
      DEFAULT_BRAND_GUIDELINE.inkColorHex
    ),
    displayFont: fromRestString(
      f,
      'displayFont',
      DEFAULT_BRAND_GUIDELINE.displayFont
    ),
    bodyFont: fromRestString(f, 'bodyFont', DEFAULT_BRAND_GUIDELINE.bodyFont),
    updatedByUid: fromRestString(f, 'updatedByUid'),
    updatedByName: fromRestString(f, 'updatedByName'),
    updatedAtMs: fromRestTimestampMs(f, 'updatedAt'),
  };
}

function parseCreativeAssetFromRest(
  id: string,
  f: Record<string, RestFirestoreValue>
): CreativeAssetRecord {
  const cat = fromRestString(f, 'category', 'Dokumen & Brief');
  const st = fromRestString(f, 'status', 'draft');
  return {
    id: fromRestString(f, 'id', id),
    title: fromRestString(f, 'title'),
    category: VALID_ASSET_CATEGORIES.has(cat)
      ? (cat as CreativeAssetCategory)
      : 'Dokumen & Brief',
    format: fromRestString(f, 'format'),
    url: fromRestString(f, 'url'),
    notes: fromRestString(f, 'notes'),
    status: VALID_ASSET_STATUSES.has(st) ? (st as CreativeAssetStatus) : 'draft',
    createdByUid: fromRestString(f, 'createdByUid'),
    createdByName: fromRestString(f, 'createdByName'),
    createdAtMs: fromRestTimestampMs(f, 'createdAt'),
    updatedAtMs: fromRestTimestampMs(f, 'updatedAt'),
  };
}

function sortContents(items: CreativeContentItem[]): CreativeContentItem[] {
  return items.sort((a, b) => {
    if (a.publishDate && b.publishDate) {
      return a.publishDate.localeCompare(b.publishDate);
    }
    if (a.publishDate) return -1;
    if (b.publishDate) return 1;
    return b.updatedAtMs - a.updatedAtMs;
  });
}

// Creative Studio uses one-time reads/writes (no onSnapshot listeners).
// Calling Firestore's authenticated HTTPS REST endpoints directly enforces
// identical firestore.rules while avoiding WebChannel Listen/channel drops
// ([code=unavailable]) in sandboxed preview/proxy environments.

export async function checkStudioMemberRecord(
  uid: string
): Promise<StudioMemberRecord | null> {
  const path = `studio_members/${uid}`;
  try {
    const restDoc = await restGetDocument('studio_members', uid);
    if (!restDoc) return null;
    return parseStudioMemberFromRest(restDoc.id, restDoc.fields);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchStudioMembers(): Promise<StudioMemberRecord[]> {
  const path = 'studio_members';
  try {
    const docs = await restListCollection(path, 100);
    return docs
      .map((d) => parseStudioMemberFromRest(d.id, d.fields))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudioMember(
  input: StudioMemberRecord
): Promise<StudioMemberRecord> {
  const uid = clamp(input.uid, 128);
  if (!uid || !/^[a-zA-Z0-9_-]+$/.test(uid)) {
    throw new Error('UID Firebase tidak valid (hanya huruf, angka, - atau _).');
  }
  const email = clamp(input.email, 200).toLowerCase();
  if (!email.includes('@') || email.length < 5) {
    throw new Error('Masukkan alamat email Google yang valid.');
  }
  const displayName = clamp(input.displayName, 120) || email.split('@')[0];
  const division: StudioDivision = VALID_MEMBER_DIVISIONS.has(input.division)
    ? input.division
    : 'Branding & Marketing';

  const path = `studio_members/${uid}`;
  try {
    const existing = await restGetDocument('studio_members', uid);
    const fields = toRestStringFields({ uid, email, displayName, division });
    const transforms: Array<{
      fieldPath: string;
      setToServerValue: 'REQUEST_TIME';
    }> = [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }];
    if (existing?.fields.createdAt?.timestampValue) {
      fields.createdAt = {
        timestampValue: existing.fields.createdAt.timestampValue,
      };
    } else {
      transforms.push({
        fieldPath: 'createdAt',
        setToServerValue: 'REQUEST_TIME',
      });
    }
    await restCommitWrites([
      {
        update: {
          name: buildRestDocName('studio_members', uid),
          fields,
        },
        updateTransforms: transforms,
      },
    ]);
    return { uid, email, displayName, division };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStudioMember(uid: string): Promise<void> {
  const path = `studio_members/${uid}`;
  try {
    await restDeleteDocument('studio_members', uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCreativeContents(): Promise<CreativeContentItem[]> {
  const path = 'creative_contents';
  try {
    const docs = await restListCollection(path, 200);
    return sortContents(
      docs.map((d) => parseCreativeContentFromRest(d.id, d.fields))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCreativeContent(
  input: Omit<CreativeContentItem, 'createdAtMs' | 'updatedAtMs'>,
  actor: { uid: string; displayName: string }
): Promise<CreativeContentItem> {
  const title = clamp(input.title, 140);
  if (!title) {
    throw new Error('Judul konten wajib diisi.');
  }

  const referenceAssetUrl = (input.referenceAssetUrl ?? '').trim();
  if (referenceAssetUrl && !isValidAssetOrImageRef(referenceAssetUrl)) {
    throw new Error(
      'Link aset referensi harus berupa URL https:// atau gambar JPG/PNG/WebP terkompresi.'
    );
  }

  const assetUrl = (input.assetUrl ?? '').trim();
  if (assetUrl && !isValidAssetOrImageRef(assetUrl)) {
    throw new Error(
      'Link aset final harus berupa URL https:// atau gambar JPG/PNG/WebP terkompresi.'
    );
  }

  const id = input.id
    ? buildValidDocId(input.id, 'cnt', 100)
    : buildValidDocId(`cnt-${title}-${Date.now().toString(36)}`, 'cnt', 100);

  const channel: CreativeChannel = VALID_CHANNELS.has(input.channel)
    ? input.channel
    : 'Instagram Feed';
  const status: CreativeContentStatus = VALID_STATUSES.has(input.status)
    ? input.status
    : 'idea';
  const divisionOwner: CreativeOwnerDivision = VALID_OWNER_DIVISIONS.has(
    input.divisionOwner
  )
    ? input.divisionOwner
    : 'Branding & Marketing';

  const actorUid = clamp(actor.uid, 128);
  const actorName = clamp(actor.displayName, 120) || 'Tim Kreatif';
  const baseFields = {
    id,
    title,
    pillar: clamp(input.pillar, 80),
    channel,
    format: clamp(input.format, 60),
    status,
    publishDate: clamp(input.publishDate, 20),
    divisionOwner,
    assigneeName: clamp(input.assigneeName, 80),
    menuRefId: clamp(input.menuRefId, 100),
    menuRefLabel: clamp(input.menuRefLabel, 160),
    brief: clamp(input.brief, 2000),
    hook: clamp(input.hook, 400),
    caption: clamp(input.caption, 3000),
    cta: clamp(input.cta, 300),
    hashtags: clamp(input.hashtags, 600),
    designBrief: clamp(input.designBrief, 2000),
    referenceAssetUrl,
    assetUrl,
    notes: clamp(input.notes, 1500),
  };

  const path = `creative_contents/${id}`;
  try {
    const existing = await restGetDocument('creative_contents', id);
    const createdByUid = existing
      ? fromRestString(existing.fields, 'createdByUid', actorUid)
      : actorUid;
    const createdByName = existing
      ? fromRestString(existing.fields, 'createdByName', actorName)
      : actorName;
    const fields = toRestStringFields({
      ...baseFields,
      createdByUid,
      createdByName,
      updatedByUid: actorUid,
      updatedByName: actorName,
    });
    const transforms: Array<{
      fieldPath: string;
      setToServerValue: 'REQUEST_TIME';
    }> = [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }];
    if (existing?.fields.createdAt?.timestampValue) {
      fields.createdAt = {
        timestampValue: existing.fields.createdAt.timestampValue,
      };
    } else {
      transforms.push({
        fieldPath: 'createdAt',
        setToServerValue: 'REQUEST_TIME',
      });
    }
    await restCommitWrites([
      {
        update: {
          name: buildRestDocName('creative_contents', id),
          fields,
        },
        updateTransforms: transforms,
      },
    ]);
    const nowMs = Date.now();
    return {
      ...baseFields,
      createdByUid,
      createdByName,
      updatedByUid: actorUid,
      updatedByName: actorName,
      createdAtMs: existing
        ? fromRestTimestampMs(existing.fields, 'createdAt') || nowMs
        : nowMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStarterCreativeContents(
  items: Omit<CreativeContentItem, 'createdAtMs' | 'updatedAtMs'>[],
  actor: { uid: string; displayName: string }
): Promise<number> {
  const path = 'creative_contents';
  const actorUid = clamp(actor.uid, 128);
  const actorName = clamp(actor.displayName, 120) || 'Tim Kreatif';
  const normalized = items.map((item) => {
    const id = buildValidDocId(item.id, 'cnt', 100);
    return {
      id,
      fields: {
        id,
        title: clamp(item.title, 140),
        pillar: clamp(item.pillar, 80),
        channel: item.channel,
        format: clamp(item.format, 60),
        status: item.status,
        publishDate: clamp(item.publishDate, 20),
        divisionOwner: item.divisionOwner,
        assigneeName: clamp(item.assigneeName, 80),
        menuRefId: clamp(item.menuRefId, 100),
        menuRefLabel: clamp(item.menuRefLabel, 160),
        brief: clamp(item.brief, 2000),
        hook: clamp(item.hook, 400),
        caption: clamp(item.caption, 3000),
        cta: clamp(item.cta, 300),
        hashtags: clamp(item.hashtags, 600),
        designBrief: clamp(item.designBrief, 2000),
        referenceAssetUrl:
          item.referenceAssetUrl &&
          isValidAssetOrImageRef(item.referenceAssetUrl)
            ? item.referenceAssetUrl.trim()
            : '',
        assetUrl:
          item.assetUrl && isValidAssetOrImageRef(item.assetUrl)
            ? item.assetUrl.trim()
            : '',
        notes: clamp(item.notes, 1500),
        createdByUid: actorUid,
        createdByName: actorName,
        updatedByUid: actorUid,
        updatedByName: actorName,
      },
    };
  });

  try {
    await restCommitWrites(
      normalized.map((entry) => ({
        update: {
          name: buildRestDocName('creative_contents', entry.id),
          fields: toRestStringFields(entry.fields),
        },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      }))
    );
    return items.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCreativeContent(contentId: string): Promise<void> {
  const path = `creative_contents/${contentId}`;
  try {
    await restDeleteDocument('creative_contents', contentId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBrandGuideline(): Promise<BrandGuidelineRecord> {
  const path = 'brand_guidelines/main';
  try {
    const restDoc = await restGetDocument('brand_guidelines', 'main');
    if (!restDoc) {
      return DEFAULT_BRAND_GUIDELINE;
    }
    return parseBrandGuidelineFromRest(restDoc.fields);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBrandGuideline(
  input: Omit<
    BrandGuidelineRecord,
    'updatedByUid' | 'updatedByName' | 'updatedAtMs'
  >,
  actor: { uid: string; displayName: string }
): Promise<BrandGuidelineRecord> {
  const path = 'brand_guidelines/main';
  const actorUid = clamp(actor.uid, 128);
  const actorName = clamp(actor.displayName, 120) || 'Tim Kreatif';
  const stringFields = {
    id: 'main',
    brandSummary: clamp(input.brandSummary, 1500),
    tagline: clamp(input.tagline, 200),
    toneOfVoice: clamp(input.toneOfVoice, 1500),
    audience: clamp(input.audience, 1000),
    keyMessages: clamp(input.keyMessages, 2000),
    dosText: clamp(input.dosText, 2000),
    dontsText: clamp(input.dontsText, 2000),
    primaryColorHex: clamp(input.primaryColorHex, 20) || '#1B6E3A',
    accentColorHex: clamp(input.accentColorHex, 20) || '#D8FF9E',
    surfaceColorHex: clamp(input.surfaceColorHex, 20) || '#F5F8F5',
    inkColorHex: clamp(input.inkColorHex, 20) || '#06140A',
    displayFont: clamp(input.displayFont, 120),
    bodyFont: clamp(input.bodyFont, 120),
    updatedByUid: actorUid,
    updatedByName: actorName,
  };
  try {
    await restCommitWrites([
      {
        update: {
          name: buildRestDocName('brand_guidelines', 'main'),
          fields: toRestStringFields(stringFields),
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);
    return {
      ...stringFields,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCreativeAssets(): Promise<CreativeAssetRecord[]> {
  const path = 'creative_assets';
  try {
    const docs = await restListCollection(path, 150);
    return docs
      .map((d) => parseCreativeAssetFromRest(d.id, d.fields))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCreativeAsset(
  input: Omit<CreativeAssetRecord, 'createdAtMs' | 'updatedAtMs'>,
  actor: { uid: string; displayName: string }
): Promise<CreativeAssetRecord> {
  const title = clamp(input.title, 140);
  if (!title) {
    throw new Error('Nama aset wajib diisi.');
  }
  const url = clamp(input.url, 500);
  if (!isValidSafeHttpUrl(url)) {
    throw new Error('Link aset wajib diisi dan diawali https:// atau http://.');
  }
  const id = input.id
    ? buildValidDocId(input.id, 'asset', 100)
    : buildValidDocId(`asset-${title}-${Date.now().toString(36)}`, 'asset', 100);
  const category: CreativeAssetCategory = VALID_ASSET_CATEGORIES.has(
    input.category
  )
    ? input.category
    : 'Dokumen & Brief';
  const status: CreativeAssetStatus = VALID_ASSET_STATUSES.has(input.status)
    ? input.status
    : 'draft';

  const actorUid = clamp(actor.uid, 128);
  const actorName = clamp(actor.displayName, 120) || 'Tim Kreatif';
  const baseFields = {
    id,
    title,
    category,
    format: clamp(input.format, 60),
    url,
    notes: clamp(input.notes, 1000),
    status,
  };
  const path = `creative_assets/${id}`;
  try {
    const existing = await restGetDocument('creative_assets', id);
    const createdByUid = existing
      ? fromRestString(existing.fields, 'createdByUid', actorUid)
      : actorUid;
    const createdByName = existing
      ? fromRestString(existing.fields, 'createdByName', actorName)
      : actorName;
    const fields = toRestStringFields({
      ...baseFields,
      createdByUid,
      createdByName,
    });
    const transforms: Array<{
      fieldPath: string;
      setToServerValue: 'REQUEST_TIME';
    }> = [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }];
    if (existing?.fields.createdAt?.timestampValue) {
      fields.createdAt = {
        timestampValue: existing.fields.createdAt.timestampValue,
      };
    } else {
      transforms.push({
        fieldPath: 'createdAt',
        setToServerValue: 'REQUEST_TIME',
      });
    }
    await restCommitWrites([
      {
        update: {
          name: buildRestDocName('creative_assets', id),
          fields,
        },
        updateTransforms: transforms,
      },
    ]);
    const nowMs = Date.now();
    return {
      ...baseFields,
      createdByUid,
      createdByName,
      createdAtMs: existing
        ? fromRestTimestampMs(existing.fields, 'createdAt') || nowMs
        : nowMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCreativeAsset(assetId: string): Promise<void> {
  const path = `creative_assets/${assetId}`;
  try {
    await restDeleteDocument('creative_assets', assetId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
