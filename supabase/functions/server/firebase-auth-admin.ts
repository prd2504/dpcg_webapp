/**
 * Firebase Auth Admin REST API Helper
 * 
 * Uses the Google Identity Toolkit REST API with service account credentials
 * to perform admin operations on Firebase Auth (lookup users, create users,
 * reset passwords) from the Deno server environment.
 * 
 * This avoids needing the firebase-admin npm package (which has Node.js
 * compatibility issues on Deno) by using the REST API directly.
 */

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
  private_key_id: string;
}

// ── Hardcoded service account (server-side only, never sent to browser) ───────
// Embedded directly to avoid Supabase secret storage encoding issues.
const HARDCODED_SERVICE_ACCOUNT: ServiceAccount = {
  project_id: "dpcg-club",
  private_key_id: "267b37b575134d141a136321ffb4c6582bf7645f",
  client_email: "firebase-adminsdk-fbsvc@dpcg-club.iam.gserviceaccount.com",
  private_key: `-----BEGIN PRIVATE KEY-----
MIIEuwIBADANBgkqhkiG9w0BAQEFAASCBKUwggShAgEAAoIBAQDx3TyXCdArdb1i
RJsF3K5D7rcHCvVPTgYNU4NNkEbbuUwdiRRWKulVVfFHe/vMcUuOc35WPNlCaYTL
xeACh9RToYvutq2t5gfELYcuwzBMKjkIMnKqQy7O5ESNXH+gfSw71/y21lvUoJne
sJco1ZmUJwnFUM6KmE0LhNexzbkLkuZ6pNmX2uvUm8/Ugdkwqf4LPHmv5lIOsPiA
4I4j1gg2GjxAztyZ3eE3dJqzrQDj1C7P/xfhv0bnSwgR2tgy6W8p1qJXez6Irztw
7Dl8lSwGBnhzfUseP02f8JHiw+yuhGgRVRfpbuulsjcW21EMHIzpebAfTKmdbTHD
pSgn2URrAgMBAAECgf9W0EtEliSwkT0Ts1N/xygbOiI/LAUaHMry4SN5CReCcVWn
7v3r7+ztQrMC2SiIVelXG+SSZQwIdSzf95hT+t8Cs/mitX2htNMU0F8nMOh6bjuY
mS2rtqqIQy4fHaKx3AM9d7shc8+7SXhjPXE9U24iFMSl8gX38kEKqIem9TCvS3UF
b4TklScVNSGamWZfZjvvG5AVzQU/ZtKhJHuEQ/P8et0E+ZA2t5eT+1cCUy7OiVkw
VypYcZwOQaG4QEhmtrUhRcCTGB8v4VM6grtZ9/FXRRxCx9OqUnPN4zBaGYg2Qh0N
Zv+u1JikPJbudLobOgCKAAnUBxH1W6eArWXGE3kCgYEA+jrMwSoDJeEfMGL1kLU2
D75gszv0YdYSTWZw3t6SyM5fjU307rQVGio6S+2kWv9oLfmjDDnMUoZwUEBtAE1E
07XEXXyhvF0habqwI+JyCW6iIQZrE8KqQGEi0weAoaSu+LnR1ZRbYfP/8ZzJ8GdG
6iZDeSmJ3eb7MtaL8ET4HycCgYEA93ENYX80M9h7GQEAqhHV6pXjrXYHAM1EZHBH
cMMGMgMoEJ0/E8G2vszKKzNPnrcUljARYpYntCXLLsC66jNZs7l3guHHKXk/ARR8
lOcfOFOgYCmVOObGj9WJqcJQTtA40sWDvF44N0a/P2+5zAowCFRiurA8u6eh0TDl
LpTKex0CgYBzFSnoSOcru665dTnVNNJJSVh19kP93xOJz2xnw9ukSO2/MjRMuDvg
Tb2EACaPx1llk6M+UzK6XaQ39HltIxxddgJ6sIA9/mMImli6GEI0PlKId8g1TVk5
xLLcdV3eebwTHnr4DIQ+t5Zly6NAUm9V7wUnK0iB6uJqziuL9FxdDwKBgCIgrpbG
451O+1Nshvnt8dIkED3pbHfY19j+f2v3ChC1zL3V4lBIRHs2ZZ/luNKML8OzJ4Kw
cRNwrwBoxp7srC+Uof4kQ8LdnSn5+GDVK8IqDpGUyqcJdVN7QTxvt4HXSC8R3OSL
HjfJgzEtqLOSqCNN+DwFeKrtKO1gUAvHq9GlAoGBALPsNLiOCgSpYyExTYfSKQ+0
M0U3PtKxNYtHqB3u1aX9OqFhVPVGx6PJn4hBskJhmNqd4ZjUn6kgfIjtb17RbyUQ
xqZ/3dLAqm6+fcxvrSp6IiSBogwGbLHYZmd4gR1abTS2fOZ6dZA9clf+st3u14+6
UdrZXkK3EwhhCxZrVzfY
-----END PRIVATE KEY-----
`,
};

interface FirebaseUserRecord {
  localId: string;       // Firebase UID
  email: string;
  emailVerified: boolean;
  displayName?: string;
  disabled?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
}

interface FixAccountResult {
  email: string;
  mbrCode: string;
  firestoreId: string;
  status: 'fixed' | 'created' | 'error';
  uid?: string;
  message: string;
}

// Cache the access token to avoid regenerating JWT for every call
let cachedAccessToken: string | null = null;
let tokenExpiry = 0;

/**
 * Base64url encode a string or Uint8Array
 */
function base64urlEncode(input: string | Uint8Array): string {
  let b64: string;
  if (typeof input === 'string') {
    b64 = btoa(input);
  } else {
    b64 = btoa(String.fromCharCode(...input));
  }
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Get a Google OAuth2 access token using a service account JWT
 */
async function getAccessToken(serviceAccount: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  // Return cached token if still valid (with 60s buffer)
  if (cachedAccessToken && now < tokenExpiry - 60) {
    return cachedAccessToken;
  }

  // Create JWT header and payload
  const header = { alg: 'RS256', typ: 'JWT', kid: serviceAccount.private_key_id };
  const payload = {
    iss: serviceAccount.client_email,
    sub: serviceAccount.client_email,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/firebase https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/cloud-platform',
  };

  const headerB64 = base64urlEncode(JSON.stringify(header));
  const payloadB64 = base64urlEncode(JSON.stringify(payload));
  const unsignedJwt = `${headerB64}.${payloadB64}`;

  // Import the RSA private key
  const pemContents = serviceAccount.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s/g, '');

  const binaryDer = Uint8Array.from(atob(pemContents), c => c.charCodeAt(0));

  const key = await crypto.subtle.importKey(
    'pkcs8',
    binaryDer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Sign the JWT
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsignedJwt)
  );

  const signatureB64 = base64urlEncode(new Uint8Array(signature));
  const jwt = `${unsignedJwt}.${signatureB64}`;

  // Exchange JWT for access token
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  if (!tokenResponse.ok) {
    const errBody = await tokenResponse.text();
    throw new Error(`Failed to get access token: ${tokenResponse.status} - ${errBody}`);
  }

  const tokenData = await tokenResponse.json();
  cachedAccessToken = tokenData.access_token;
  tokenExpiry = now + (tokenData.expires_in || 3600);

  return cachedAccessToken!;
}

/**
 * Look up a Firebase Auth user by email
 */
export async function getUserByEmail(
  serviceAccount: ServiceAccount,
  email: string
): Promise<FirebaseUserRecord | null> {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: [email] }),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    console.error(`Failed to lookup user ${email}: ${response.status} - ${errBody}`);
    return null;
  }

  const data = await response.json();
  if (data.users && data.users.length > 0) {
    return data.users[0];
  }
  return null;
}

/**
 * Create a new Firebase Auth user
 */
export async function createUser(
  serviceAccount: ServiceAccount,
  email: string,
  password: string,
  displayName?: string
): Promise<{ uid: string } | { error: string }> {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;

  const body: any = {
    email,
    password,
    emailVerified: true, // Auto-verify since no email server
  };
  if (displayName) {
    body.displayName = displayName;
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    console.error(`Failed to create user ${email}: ${response.status} - ${errBody}`);
    return { error: `Create failed: ${response.status} - ${errBody}` };
  }

  const data = await response.json();
  return { uid: data.localId };
}

/**
 * Update a Firebase Auth user's password
 */
export async function updateUserPassword(
  serviceAccount: ServiceAccount,
  uid: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:update`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        localId: uid,
        password: newPassword,
      }),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    console.error(`Failed to update password for ${uid}: ${response.status} - ${errBody}`);
    return { success: false, error: errBody };
  }

  return { success: true };
}

/**
 * Delete a Firebase Auth user
 */
export async function deleteUser(
  serviceAccount: ServiceAccount,
  uid: string
): Promise<{ success: boolean; error?: string }> {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:delete`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ localId: uid }),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    return { success: false, error: errBody };
  }

  return { success: true };
}

/**
 * Process a batch of members: look up, create if needed, reset passwords, return UIDs
 */
export async function fixFirebaseAccounts(
  members: Array<{
    email: string;
    password: string;
    mbrCode: string;
    firestoreId: string;
    displayName?: string;
  }>
): Promise<FixAccountResult[]> {
  const serviceAccount = HARDCODED_SERVICE_ACCOUNT;
  const results: FixAccountResult[] = [];

  for (const member of members) {
    try {
      const email = member.email.trim().toLowerCase();

      // Step 1: Look up user by email
      const existingUser = await getUserByEmail(serviceAccount, email);

      if (existingUser) {
        // User exists in Firebase Auth - get real UID and reset password
        const uid = existingUser.localId;

        // Reset password to the expected value
        const updateResult = await updateUserPassword(serviceAccount, uid, member.password);

        if (updateResult.success) {
          results.push({
            email,
            mbrCode: member.mbrCode,
            firestoreId: member.firestoreId,
            status: 'fixed',
            uid,
            message: `Found existing account, password reset to ${member.password}, UID: ${uid.slice(0, 8)}...`,
          });
          console.log(`✅ Fixed ${member.mbrCode} (${email}) - UID: ${uid}`);
        } else {
          results.push({
            email,
            mbrCode: member.mbrCode,
            firestoreId: member.firestoreId,
            status: 'error',
            uid,
            message: `Found user but password reset failed: ${updateResult.error}`,
          });
        }
      } else {
        // User does NOT exist - create new account
        const createResult = await createUser(
          serviceAccount,
          email,
          member.password,
          member.displayName
        );

        if ('uid' in createResult) {
          results.push({
            email,
            mbrCode: member.mbrCode,
            firestoreId: member.firestoreId,
            status: 'created',
            uid: createResult.uid,
            message: `Created new account, UID: ${createResult.uid.slice(0, 8)}...`,
          });
          console.log(`✅ Created ${member.mbrCode} (${email}) - UID: ${createResult.uid}`);
        } else {
          results.push({
            email,
            mbrCode: member.mbrCode,
            firestoreId: member.firestoreId,
            status: 'error',
            message: `Failed to create: ${createResult.error}`,
          });
        }
      }

      // Small delay to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 100));

    } catch (err: any) {
      results.push({
        email: member.email,
        mbrCode: member.mbrCode,
        firestoreId: member.firestoreId,
        status: 'error',
        message: `Unexpected error: ${err.message}`,
      });
      console.error(`❌ Error processing ${member.mbrCode}:`, err);
    }
  }

  return results;
}

/**
 * Update specific fields in a Firestore document using the REST API.
 * Uses the same service account credentials as Firebase Auth admin operations.
 */
export async function updateFirestoreDocument(
  serviceAccount: ServiceAccount,
  collectionPath: string,
  docId: string,
  fields: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;

  // Convert JS values to Firestore REST API wire format
  const firestoreFields: Record<string, any> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) {
      firestoreFields[key] = { nullValue: null };
    } else if (typeof value === 'string') {
      firestoreFields[key] = { stringValue: value };
    } else if (typeof value === 'boolean') {
      firestoreFields[key] = { booleanValue: value };
    } else if (typeof value === 'number') {
      if (Number.isInteger(value)) {
        firestoreFields[key] = { integerValue: String(value) };
      } else {
        firestoreFields[key] = { doubleValue: value };
      }
    }
  }

  // Build the updateMask query string (patch-only the provided fields)
  const maskParams = Object.keys(fields)
    .map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collectionPath}/${encodeURIComponent(docId)}?${maskParams}`;

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: firestoreFields }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    console.error(`[updateFirestoreDocument] Failed ${collectionPath}/${docId}: ${response.status} - ${errBody}`);
    return { success: false, error: `${response.status}: ${errBody}` };
  }

  return { success: true };
}

/**
 * List ALL document IDs in a Firestore collection using the REST API.
 * Handles pagination automatically.
 */
export async function listFirestoreCollectionIds(
  serviceAccount: ServiceAccount,
  collectionPath: string
): Promise<{ ids: string[]; error?: string }> {
  try {
    const accessToken = await getAccessToken(serviceAccount);
    const projectId = serviceAccount.project_id;
    const ids: string[] = [];
    let pageToken: string | undefined;

    do {
      // Note: do NOT add mask.fieldPaths=__name__ — it causes a 400 error.
      // The document name is always returned in d.name regardless of mask.
      let url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collectionPath}?pageSize=300`;
      if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        const errBody = await response.text();
        // 404 means collection is empty — not an error
        if (response.status === 404) break;
        console.error(`[listFirestoreCollectionIds] ${response.status} - ${errBody}`);
        return { ids, error: `${response.status}: ${errBody.slice(0, 300)}` };
      }

      const data = await response.json();
      if (data.documents && Array.isArray(data.documents)) {
        for (const d of data.documents) {
          // d.name = "projects/PROJECT/databases/(default)/documents/COLLECTION/DOC_ID"
          const id = d.name.split('/').pop();
          if (id) ids.push(id);
        }
      }
      pageToken = data.nextPageToken;
    } while (pageToken);

    return { ids };
  } catch (err: any) {
    return { ids: [], error: err.message };
  }
}

/**
 * Batch-delete Firestore documents by ID using the Commit REST API.
 * Processes in batches of 500 (Firestore limit per commit).
 */
export async function batchDeleteFirestoreDocuments(
  serviceAccount: ServiceAccount,
  collectionPath: string,
  docIds: string[]
): Promise<{ deleted: number; errors: number; errorMessages: string[] }> {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;
  const BATCH_SIZE = 500;
  let deleted = 0;
  let errors = 0;
  const errorMessages: string[] = [];

  for (let i = 0; i < docIds.length; i += BATCH_SIZE) {
    const batch = docIds.slice(i, i + BATCH_SIZE);
    const writes = batch.map(id => ({
      delete: `projects/${projectId}/databases/(default)/documents/${collectionPath}/${id}`,
    }));

    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:commit`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ writes }),
      }
    );

    if (!response.ok) {
      const errBody = await response.text();
      console.error(`[batchDeleteFirestoreDocuments] Batch ${Math.floor(i / BATCH_SIZE) + 1} failed: ${response.status} - ${errBody}`);
      errors += batch.length;
      errorMessages.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${response.status} - ${errBody.slice(0, 200)}`);
    } else {
      deleted += batch.length;
      console.log(`[batchDeleteFirestoreDocuments] Deleted batch of ${batch.length} (total: ${deleted})`);
    }

    // Small pause between batches
    if (i + BATCH_SIZE < docIds.length) {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }

  return { deleted, errors, errorMessages };
}

/**
 * Returns the Firebase service account.
 * Uses the hardcoded constant directly — avoids all Supabase secret encoding issues.
 * Falls back to the FIREBASE_SERVICE_ACCOUNT_KEY env var if present and valid.
 */
export function parseServiceAccount(): ServiceAccount {
  // Try env var first (optional override)
  const raw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_KEY');
  if (raw && raw.trim().startsWith('{') && raw.length > 200) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        if (parsed.private_key.includes('\\n') && !parsed.private_key.includes('\n')) {
          parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
        }
        console.log('[parseServiceAccount] Using env var service account');
        return parsed;
      }
    } catch { /* fall through to hardcoded */ }
  }

  // Always fall back to hardcoded — guaranteed to work
  console.log('[parseServiceAccount] Using hardcoded service account for dpcg-club');
  return HARDCODED_SERVICE_ACCOUNT;
}