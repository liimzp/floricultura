
 // Caminho: api/src/firebaseAdmin.js
import 'dotenv/config';

import {
  applicationDefault,
  getApp,
  getApps,
  initializeApp,
} from 'firebase-admin/app';

import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;

if (!projectId) {
  throw new Error(
    'Configure FIREBASE_PROJECT_ID no arquivo api/.env.'
  );
}

const firebaseApp = getApps().length
  ? getApp()
  : initializeApp({
      credential: applicationDefault(),
      projectId,
    });

export const adminAuth = getAuth(firebaseApp);
export const adminDb = getFirestore(firebaseApp);
