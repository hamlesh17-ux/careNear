import { type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  type HealthcareProvider,
  type Language,
  type ProviderType,
} from '../types/healthcare';
import { type ProviderReport, type ReportStatus } from './reports';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned && VALID_ID_RE.test(cleaned)
    ? cleaned
    : `${fallbackPrefix}_${Date.now()}`;
}

function formatTs(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export interface CloudHistoryItem {
  id: string;
  query: string;
  createdAt: string;
}

export async function syncUserProfile(
  user: User,
  preferredLanguage: Language
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'CareNear User')
    .trim()
    .slice(0, 120);

  const baseData: Record<string, unknown> = {
    uid: user.uid,
    displayName,
    preferredLanguage,
    updatedAt: serverTimestamp(),
  };
  if (user.email) baseData.email = user.email.slice(0, 200);
  if (user.photoURL && /^https?:\/\//i.test(user.photoURL)) {
    baseData.photoURL = user.photoURL.slice(0, 500);
  }

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseData);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadCloudFavorites(uid: string): Promise<{
  ids: string[];
  providers: HealthcareProvider[];
}> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    const ids: string[] = [];
    const providers: HealthcareProvider[] = [];

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const providerId = String(data.providerId || docSnap.id);
      ids.push(providerId);
      const validTypes: ProviderType[] = [
        'hospital',
        'clinic',
        'doctor',
        'pharmacy',
        'diagnostic',
      ];
      const pType: ProviderType = validTypes.includes(data.type as ProviderType)
        ? (data.type as ProviderType)
        : 'clinic';

      providers.push({
        id: providerId,
        placeId: typeof data.placeId === 'string' ? data.placeId : null,
        name: String(data.name || 'Saved Provider'),
        type: pType,
        specialty: 'multispecialty',
        specialtyLabel: String(data.specialtyLabel || 'Healthcare Facility'),
        districtId: 'cloud-saved',
        city: String(data.city || 'Tamil Nadu'),
        area: typeof data.area === 'string' && data.area ? data.area : String(data.city || ''),
        address:
          typeof data.area === 'string' && data.area
            ? `${data.area}, ${String(data.city || '')}`
            : String(data.city || 'Information not available'),
        coordinates: {
          lat: typeof data.lat === 'number' ? data.lat : 13.0827,
          lng: typeof data.lng === 'number' ? data.lng : 80.2707,
        },
        rating: null,
        reviewCount: null,
        openNow: false,
        openStatusKnown: false,
        is24Hours: false,
        openingHours: 'Information not available',
        phone: null,
        website: null,
        emergencyAvailable: false,
        services: [],
        languages: ['Information not available'],
        sourceLabel: String(data.sourceLabel || 'Saved'),
        isDevelopmentData: Boolean(data.isDevelopmentData),
      });
    });

    return { ids, providers };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudFavorite(
  uid: string,
  provider: HealthcareProvider
): Promise<void> {
  const safeId = sanitizeId(provider.id, 'prov');
  const path = `users/${uid}/favorites/${safeId}`;

  const payload: Record<string, unknown> = {
    ownerId: uid,
    providerId: safeId,
    name: provider.name.trim().slice(0, 160) || 'Healthcare Provider',
    type: provider.type,
    specialtyLabel: provider.specialtyLabel.trim().slice(0, 100) || 'Healthcare Facility',
    city: provider.city.trim().slice(0, 100) || 'Tamil Nadu',
    sourceLabel: provider.sourceLabel.trim().slice(0, 60) || 'CareNear',
    isDevelopmentData: Boolean(provider.isDevelopmentData),
    lat: Math.max(-90, Math.min(90, Number(provider.coordinates.lat) || 0)),
    lng: Math.max(-180, Math.min(180, Number(provider.coordinates.lng) || 0)),
    createdAt: serverTimestamp(),
  };

  if (provider.area?.trim()) {
    payload.area = provider.area.trim().slice(0, 140);
  }
  if (provider.placeId?.trim()) {
    payload.placeId = provider.placeId.trim().slice(0, 160);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'favorites', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeCloudFavorite(
  uid: string,
  providerId: string
): Promise<void> {
  const safeId = sanitizeId(providerId, 'prov');
  const path = `users/${uid}/favorites/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadCloudHistory(uid: string): Promise<CloudHistoryItem[]> {
  const path = `users/${uid}/history`;
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        query: String(data.query || ''),
        createdAt: formatTs(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudHistoryEntry(
  uid: string,
  rawQuery: string
): Promise<CloudHistoryItem | null> {
  const trimmed = rawQuery.trim().slice(0, 300);
  if (!trimmed) return null;
  const searchId = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `users/${uid}/history/${searchId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', searchId), {
      ownerId: uid,
      query: trimmed,
      createdAt: serverTimestamp(),
    });
    return { id: searchId, query: trimmed, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function clearCloudHistory(
  uid: string,
  itemIds: string[]
): Promise<void> {
  if (itemIds.length === 0) return;
  const path = `users/${uid}/history`;
  try {
    const batch = writeBatch(db);
    itemIds.slice(0, 50).forEach((id) => {
      batch.delete(doc(db, 'users', uid, 'history', sanitizeId(id, 'q')));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function mapReportDoc(id: string, data: Record<string, unknown>): ProviderReport {
  const validStatuses: ReportStatus[] = [
    'pending_review',
    'in_review',
    'resolved',
    'dismissed',
  ];
  const status: ReportStatus = validStatuses.includes(data.status as ReportStatus)
    ? (data.status as ReportStatus)
    : 'pending_review';

  return {
    id: String(data.reportId || id),
    providerId: String(data.providerId || ''),
    providerName: String(data.providerName || 'Healthcare Provider'),
    sourceLabel: String(data.sourceLabel || 'CareNear'),
    reason: String(data.reason || 'Listing correction'),
    note: String(data.note || ''),
    status,
    adminNote: String(data.adminNote || ''),
    ownerId: String(data.ownerId || ''),
    reporterName:
      typeof data.reporterName === 'string' ? data.reporterName : undefined,
    createdAt: formatTs(data.createdAt),
    updatedAt: formatTs(data.updatedAt),
    isCloudSynced: true,
  };
}

export async function submitCloudReport(
  user: User,
  report: ProviderReport
): Promise<ProviderReport> {
  const reportId = sanitizeId(report.id, 'CN');
  const safeProviderId = sanitizeId(report.providerId, 'prov');
  const path = `reports/${reportId}`;

  const payload: Record<string, unknown> = {
    reportId,
    ownerId: user.uid,
    reporterName: (user.displayName || 'CareNear User').trim().slice(0, 120),
    providerId: safeProviderId,
    providerName: report.providerName.trim().slice(0, 160) || 'Healthcare Provider',
    sourceLabel: report.sourceLabel.trim().slice(0, 60) || 'CareNear',
    reason: report.reason.trim().slice(0, 80) || 'Other listing issue',
    note: report.note.trim().slice(0, 400),
    status: 'pending_review',
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reports', reportId), payload);
    return {
      ...report,
      id: reportId,
      ownerId: user.uid,
      reporterName: String(payload.reporterName),
      status: 'pending_review',
      adminNote: '',
      isCloudSynced: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadUserCloudReports(uid: string): Promise<ProviderReport[]> {
  const path = 'reports';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapReportDoc(docSnap.id, docSnap.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadAllAdminReports(): Promise<ProviderReport[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapReportDoc(docSnap.id, docSnap.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateAdminReport(
  reportId: string,
  status: ReportStatus,
  adminNote: string
): Promise<void> {
  const safeId = sanitizeId(reportId, 'CN');
  const path = `reports/${safeId}`;
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      status,
      adminNote: adminNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudReport(reportId: string): Promise<void> {
  const safeId = sanitizeId(reportId, 'CN');
  const path = `reports/${safeId}`;
  try {
    await deleteDoc(doc(db, 'reports', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
