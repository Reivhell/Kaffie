import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, inMemoryPersistence, setPersistence, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

function createFirestoreDb(firebaseApp: FirebaseApp): Firestore {
  try {
    return initializeFirestore(
      firebaseApp,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
  }
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = createFirestoreDb(app);
export const auth = getAuth(app);

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();
  return (
    code === 'unavailable' ||
    lower.includes('the client is offline') ||
    lower.includes('could not reach cloud firestore backend') ||
    lower.includes('network-request-failed') ||
    lower.includes('failed to get document because the client is offline')
  );
}

const CREATOR_APP_NAME = 'kafiee-staff-creator';

export async function getStaffCreatorAuth(): Promise<Auth> {
  const existing = getApps().find((item) => item.name === CREATOR_APP_NAME);
  const secondaryApp = existing ?? initializeApp(firebaseConfig, CREATOR_APP_NAME);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    await setPersistence(secondaryAuth, inMemoryPersistence);
  } catch {
    // Fallback to default persistence if memory persistence is unsupported
  }
  return secondaryAuth;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  const check = () => getDocFromServer(doc(db, 'meta_settings', 'seed_state'));
  try {
    await check();
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      // Allow Firestore time to switch transport (WebChannel -> long-polling) before warning
      await new Promise((resolve) => setTimeout(resolve, 1500));
      try {
        await check();
        return true;
      } catch (retryError) {
        if (isFirestoreOfflineError(retryError)) {
          console.warn(
            'Koneksi ke Cloud Firestore sedang terganggu. Memastikan jaringan atau firewall tidak memblokir firestore.googleapis.com.'
          );
          return false;
        }
      }
    }
    return true;
  }
}
