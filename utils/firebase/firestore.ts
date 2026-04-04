/**
 * Supabase-Compatible Query Builder for Firebase/Firestore
 * 
 * This module provides a drop-in replacement for the Supabase client,
 * translating Supabase-style queries into Firestore operations.
 * This allows the existing codebase to work with Firebase without
 * rewriting every component.
 */

import { db, auth } from './config';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
  getCountFromServer,
  type WhereFilterOp,
  type OrderByDirection,
  type QueryConstraint,
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';

// ============================================================
// SELECT QUERY BUILDER
// ============================================================

class SelectBuilder {
  private _collection: string;
  private _wheres: Array<{ field: string; op: WhereFilterOp; value: any }> = [];
  private _orderByClause: { field: string; direction: OrderByDirection } | null = null;
  private _limitCount: number | null = null;
  private _countOnly = false;
  private _headOnly = false;
  private _rangeFrom: number | null = null;
  private _rangeTo: number | null = null;
  private _orFilter: string | null = null;

  constructor(collectionName: string, _fields?: string, options?: { count?: string; head?: boolean }) {
    this._collection = collectionName;
    if (options?.count) this._countOnly = true;
    if (options?.head) this._headOnly = true;
  }

  eq(field: string, value: any): this {
    this._wheres.push({ field, op: '==', value });
    return this;
  }

  neq(field: string, value: any): this {
    this._wheres.push({ field, op: '!=', value });
    return this;
  }

  in(field: string, values: any[]): this {
    // Firestore 'in' queries support max 30 values
    if (values.length <= 30) {
      this._wheres.push({ field, op: 'in', value: values });
    }
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }): this {
    this._orderByClause = {
      field,
      direction: opts?.ascending === false ? 'desc' : 'asc',
    };
    return this;
  }

  limit(count: number): this {
    this._limitCount = count;
    return this;
  }

  range(from: number, to: number): this {
    this._rangeFrom = from;
    this._rangeTo = to;
    return this;
  }

  or(_filterString: string): this {
    // Firestore doesn't support OR with LIKE. Store for client-side filtering.
    this._orFilter = _filterString;
    return this;
  }

  // Make the builder thenable so `await` works
  then(
    resolve: (value: { data: any[] | null; error: any; count?: number }) => void,
    reject?: (reason: any) => void
  ) {
    return this._execute().then(resolve, reject);
  }

  async single(): Promise<{ data: any | null; error: any }> {
    const result = await this._execute();
    if (result.error) return result;
    if (!result.data || result.data.length === 0) {
      return { data: null, error: { message: 'No rows found', code: 'PGRST116' } };
    }
    return { data: result.data[0], error: null };
  }

  // Alias for single() that doesn't error on no results
  async maybeSingle(): Promise<{ data: any | null; error: any }> {
    const result = await this._execute();
    if (result.error) return result;
    if (!result.data || result.data.length === 0) {
      return { data: null, error: null };
    }
    return { data: result.data[0], error: null };
  }

  private async _execute(): Promise<{ data: any[] | null; error: any; count?: number }> {
    try {
      const constraints: QueryConstraint[] = [];

      for (const w of this._wheres) {
        // Special handling: if filtering by 'id', we need to handle it differently
        // since Firestore doc IDs aren't fields
        if (w.field === 'id' && w.op === '==') {
          // Direct doc fetch by ID
          const docRef = doc(db, this._collection, w.value);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            // Spread data first, then override with Firestore doc ID to prevent
            // any 'id' field in the data from clobbering the real document ID
            return { data: [{ ...docSnap.data(), id: docSnap.id }], error: null, count: 1 };
          }
          return { data: [], error: null, count: 0 };
        }
        constraints.push(where(w.field, w.op, w.value));
      }

      if (this._orderByClause) {
        constraints.push(orderBy(this._orderByClause.field, this._orderByClause.direction));
      }

      // For count-only queries
      if (this._countOnly && this._headOnly) {
        const q = query(collection(db, this._collection), ...constraints);
        try {
          const countSnap = await getCountFromServer(q);
          return { data: null, error: null, count: countSnap.data().count };
        } catch {
          // Fallback: get all docs and count
          const snap = await getDocs(q);
          return { data: null, error: null, count: snap.size };
        }
      }

      // Apply limit (but not if we need to count or range)
      if (this._limitCount && !this._countOnly && this._rangeFrom === null) {
        constraints.push(firestoreLimit(this._limitCount));
      }

      const q = query(collection(db, this._collection), ...constraints);
      let snap;
      try {
        snap = await getDocs(q);
      } catch (queryError: any) {
        // If the query fails due to missing composite index, retry without orderBy
        // and do client-side sorting instead. This is the #1 cause of errors.
        if (
          queryError.code === 'failed-precondition' ||
          queryError.message?.includes('index') ||
          queryError.message?.includes('requires an index')
        ) {
          console.warn(`⚠️ Composite index missing for '${this._collection}'. Falling back to client-side sorting.`);
          
          // Rebuild query without orderBy
          const fallbackConstraints: QueryConstraint[] = [];
          for (const w of this._wheres) {
            if (w.field !== 'id') {
              fallbackConstraints.push(where(w.field, w.op, w.value));
            }
          }
          
          const fallbackQ = query(collection(db, this._collection), ...fallbackConstraints);
          snap = await getDocs(fallbackQ);
          
          // We'll handle sorting below in data processing
        } else {
          throw queryError;
        }
      }
      
      let data = snap.docs.map(d => ({ ...d.data(), id: d.id }));

      // Client-side sorting if orderBy was specified (handles both index-missing fallback and normal case)
      if (this._orderByClause) {
        const field = this._orderByClause.field;
        const direction = this._orderByClause.direction;
        data.sort((a: any, b: any) => {
          const aVal = a[field] ?? '';
          const bVal = b[field] ?? '';
          if (aVal < bVal) return direction === 'asc' ? -1 : 1;
          if (aVal > bVal) return direction === 'asc' ? 1 : -1;
          return 0;
        });
      }

      // Apply client-side limit (since we may have removed it for the fallback query)
      if (this._limitCount && !this._countOnly) {
        const totalCount = data.length;
        data = data.slice(0, this._limitCount);
        if (this._countOnly) {
          return { data, error: null, count: totalCount };
        }
      }

      // Handle client-side range (pagination)
      const totalCount = data.length;
      if (this._rangeFrom !== null && this._rangeTo !== null) {
        data = data.slice(this._rangeFrom, this._rangeTo + 1);
      }

      return { data, error: null, count: this._countOnly ? totalCount : data.length };
    } catch (error: any) {
      console.error(`Firestore query error on '${this._collection}':`, error);
      
      // Provide more specific error messages
      if (error.code === 'permission-denied' || error.message?.includes('permission-denied')) {
        return { 
          data: null, 
          error: { message: `permission-denied: Access denied to '${this._collection}'. Deploy Firestore security rules.` }, 
          count: 0 
        };
      }
      
      return { data: null, error: { message: error.message }, count: 0 };
    }
  }
}

// ============================================================
// INSERT BUILDER
// ============================================================

class InsertResult {
  private _data: any[];
  private _error: any;

  constructor(data: any[], error: any = null) {
    this._data = data;
    this._error = error;
  }

  select(): this {
    return this;
  }

  async single(): Promise<{ data: any | null; error: any }> {
    if (this._error) return { data: null, error: this._error };
    return { data: this._data[0] || null, error: null };
  }

  then(
    resolve: (value: { data: any[] | null; error: any }) => void,
    reject?: (reason: any) => void
  ) {
    return Promise.resolve({ data: this._data, error: this._error }).then(resolve, reject);
  }
}

class InsertBuilder {
  private _collection: string;
  private _records: any[];

  constructor(collectionName: string, records: any[]) {
    this._collection = collectionName;
    this._records = records;
  }

  select(): InsertResult {
    // Execute the insert and return an InsertResult for chaining
    return new InsertResult([], null); // placeholder, actual insert happens in then()
  }

  // Make it thenable
  then(
    resolve: (value: { data: any[] | null; error: any }) => void,
    reject?: (reason: any) => void
  ) {
    return this._execute().then(resolve, reject);
  }

  private async _execute(): Promise<{ data: any[] | null; error: any }> {
    try {
      const results: any[] = [];
      for (const record of this._records) {
        const cleanRecord = { ...record };
        // Don't pass undefined values to Firestore
        Object.keys(cleanRecord).forEach(key => {
          if (cleanRecord[key] === undefined) {
            delete cleanRecord[key];
          }
        });

        if (!cleanRecord.created_at) {
          cleanRecord.created_at = new Date().toISOString();
        }
        cleanRecord.updated_at = new Date().toISOString();

        const docRef = await addDoc(collection(db, this._collection), cleanRecord);
        results.push({ id: docRef.id, ...cleanRecord });
      }
      return { data: results, error: null };
    } catch (error: any) {
      console.error(`Firestore insert error on '${this._collection}':`, error);
      return { data: null, error: { message: error.message } };
    }
  }
}

// Smarter InsertBuilder that handles .select().single() properly
class SmartInsertBuilder {
  private _collection: string;
  private _records: any[];
  private _insertedData: any[] | null = null;
  private _error: any = null;

  constructor(collectionName: string, records: any[]) {
    this._collection = collectionName;
    this._records = records;
  }

  select(): this {
    return this;
  }

  async single(): Promise<{ data: any | null; error: any }> {
    const result = await this._execute();
    if (result.error) return { data: null, error: result.error };
    return { data: result.data?.[0] || null, error: null };
  }

  then(
    resolve: (value: { data: any[] | null; error: any }) => void,
    reject?: (reason: any) => void
  ) {
    return this._execute().then(resolve, reject);
  }

  private async _execute(): Promise<{ data: any[] | null; error: any }> {
    if (this._insertedData !== null) {
      return { data: this._insertedData, error: this._error };
    }

    try {
      const results: any[] = [];
      for (const record of this._records) {
        const cleanRecord = { ...record };
        Object.keys(cleanRecord).forEach(key => {
          if (cleanRecord[key] === undefined) {
            delete cleanRecord[key];
          }
        });

        if (!cleanRecord.created_at) {
          cleanRecord.created_at = new Date().toISOString();
        }
        cleanRecord.updated_at = new Date().toISOString();

        const docRef = await addDoc(collection(db, this._collection), cleanRecord);
        results.push({ id: docRef.id, ...cleanRecord });
      }
      this._insertedData = results;
      this._error = null;
      return { data: results, error: null };
    } catch (error: any) {
      console.error(`Firestore insert error on '${this._collection}':`, error);
      this._error = { message: error.message };
      return { data: null, error: this._error };
    }
  }
}

// ============================================================
// UPDATE BUILDER
// ============================================================

class UpdateBuilder {
  private _collection: string;
  private _updateData: any;
  private _wheres: Array<{ field: string; op: WhereFilterOp; value: any }> = [];

  constructor(collectionName: string, data: any) {
    this._collection = collectionName;
    this._updateData = data;
  }

  eq(field: string, value: any): this {
    this._wheres.push({ field, op: '==', value });
    return this;
  }

  // Make it thenable
  then(
    resolve: (value: { data: any | null; error: any }) => void,
    reject?: (reason: any) => void
  ) {
    return this._execute().then(resolve, reject);
  }

  private async _execute(): Promise<{ data: any | null; error: any }> {
    try {
      const cleanData = { ...this._updateData };
      Object.keys(cleanData).forEach(key => {
        if (cleanData[key] === undefined) {
          delete cleanData[key];
        }
      });
      cleanData.updated_at = new Date().toISOString();

      // Check if we're updating by document ID
      const idFilter = this._wheres.find(w => w.field === 'id');
      if (idFilter) {
        const docRef = doc(db, this._collection, idFilter.value);
        try {
          await updateDoc(docRef, cleanData);
        } catch (updateErr: any) {
          // If doc not found, fall back to setDoc with merge (creates if missing)
          if (updateErr.code === 'not-found' || updateErr.message?.includes('No document to update')) {
            console.warn(`⚠️ Document ${idFilter.value} not found in '${this._collection}', creating with setDoc merge.`);
            await setDoc(docRef, cleanData, { merge: true });
          } else {
            throw updateErr;
          }
        }
        return { data: { id: idFilter.value, ...cleanData }, error: null };
      }

      // Otherwise, query for matching docs and update them
      const constraints: QueryConstraint[] = this._wheres.map(w =>
        where(w.field, w.op, w.value)
      );
      const q = query(collection(db, this._collection), ...constraints);
      const snap = await getDocs(q);

      for (const docSnap of snap.docs) {
        await updateDoc(docSnap.ref, cleanData);
      }

      return { data: null, error: null };
    } catch (error: any) {
      console.error(`Firestore update error on '${this._collection}':`, error);
      return { data: null, error: { message: error.message } };
    }
  }
}

// ============================================================
// DELETE BUILDER
// ============================================================

class DeleteBuilder {
  private _collection: string;
  private _wheres: Array<{ field: string; op: WhereFilterOp; value: any }> = [];

  constructor(collectionName: string) {
    this._collection = collectionName;
  }

  eq(field: string, value: any): this {
    this._wheres.push({ field, op: '==', value });
    return this;
  }

  in(field: string, values: any[]): this {
    this._wheres.push({ field, op: 'in', value: values });
    return this;
  }

  // Make it thenable
  then(
    resolve: (value: { data: any | null; error: any }) => void,
    reject?: (reason: any) => void
  ) {
    return this._execute().then(resolve, reject);
  }

  private async _execute(): Promise<{ data: any | null; error: any }> {
    try {
      // Check if we're deleting by document ID
      const idFilter = this._wheres.find(w => w.field === 'id');
      if (idFilter) {
        const docRef = doc(db, this._collection, idFilter.value);
        await deleteDoc(docRef);
        return { data: null, error: null };
      }

      // Otherwise, query for matching docs and delete them
      const constraints: QueryConstraint[] = this._wheres.map(w =>
        where(w.field, w.op, w.value)
      );
      const q = query(collection(db, this._collection), ...constraints);
      const snap = await getDocs(q);

      for (const docSnap of snap.docs) {
        await deleteDoc(docSnap.ref);
      }

      return { data: null, error: null };
    } catch (error: any) {
      console.error(`Firestore delete error on '${this._collection}':`, error);
      return { data: null, error: { message: error.message } };
    }
  }
}

// ============================================================
// UPSERT BUILDER
// ============================================================

class UpsertBuilder {
  private _collection: string;
  private _records: any | any[];

  constructor(collectionName: string, records: any | any[]) {
    this._collection = collectionName;
    this._records = Array.isArray(records) ? records : [records];
  }

  // Make it thenable
  then(
    resolve: (value: { data: any | null; error: any }) => void,
    reject?: (reason: any) => void
  ) {
    return this._execute().then(resolve, reject);
  }

  private async _execute(): Promise<{ data: any | null; error: any }> {
    try {
      for (const record of this._records) {
        const cleanRecord = { ...record };
        Object.keys(cleanRecord).forEach(key => {
          if (cleanRecord[key] === undefined) {
            delete cleanRecord[key];
          }
        });
        cleanRecord.updated_at = cleanRecord.updated_at || new Date().toISOString();

        // If the record has a 'key' field, use it as lookup (KV store pattern)
        if (cleanRecord.key) {
          const q = query(
            collection(db, this._collection),
            where('key', '==', cleanRecord.key)
          );
          const snap = await getDocs(q);

          if (!snap.empty) {
            // Update existing
            await updateDoc(snap.docs[0].ref, cleanRecord);
          } else {
            // Create new
            cleanRecord.created_at = cleanRecord.created_at || new Date().toISOString();
            await addDoc(collection(db, this._collection), cleanRecord);
          }
        } else if (cleanRecord.id) {
          // Use provided ID as doc ID
          const docId = cleanRecord.id;
          delete cleanRecord.id;
          await setDoc(doc(db, this._collection, docId), cleanRecord, { merge: true });
        } else {
          // Just insert
          cleanRecord.created_at = cleanRecord.created_at || new Date().toISOString();
          await addDoc(collection(db, this._collection), cleanRecord);
        }
      }
      return { data: this._records, error: null };
    } catch (error: any) {
      console.error(`Firestore upsert error on '${this._collection}':`, error);
      return { data: null, error: { message: error.message } };
    }
  }
}

// ============================================================
// TABLE BUILDER (from('table'))
// ============================================================

class TableBuilder {
  private _collection: string;

  constructor(collectionName: string) {
    this._collection = collectionName;
  }

  select(fields?: string, options?: { count?: string; head?: boolean }): SelectBuilder {
    return new SelectBuilder(this._collection, fields, options);
  }

  insert(records: any[]): SmartInsertBuilder {
    return new SmartInsertBuilder(this._collection, records);
  }

  update(data: any): UpdateBuilder {
    return new UpdateBuilder(this._collection, data);
  }

  delete(): DeleteBuilder {
    return new DeleteBuilder(this._collection);
  }

  upsert(records: any | any[]): UpsertBuilder {
    return new UpsertBuilder(this._collection, records);
  }
}

// ============================================================
// AUTH COMPATIBILITY LAYER
// ============================================================

const authCompat = {
  async getSession() {
    const user = auth.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        return {
          data: {
            session: {
              access_token: token,
              user: {
                id: user.uid,
                email: user.email,
                ...user,
              },
            },
          },
          error: null,
        };
      } catch (error: any) {
        return { data: { session: null }, error: { message: error.message } };
      }
    }
    return { data: { session: null }, error: null };
  },

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const token = await result.user.getIdToken();
      return {
        data: {
          user: {
            id: result.user.uid,
            email: result.user.email,
            ...result.user,
          },
          session: {
            access_token: token,
            user: {
              id: result.user.uid,
              email: result.user.email,
            },
          },
        },
        error: null,
      };
    } catch (error: any) {
      let message = error.message || 'Sign in failed';
      // Map Firebase error codes to Supabase-style messages
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        message = 'Invalid login credentials';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many login attempts. Please try again later.';
      } else if (error.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your internet connection.';
      }
      return { data: { user: null, session: null }, error: { message } };
    }
  },

  async signOut() {
    try {
      await firebaseSignOut(auth);
      return { error: null };
    } catch (error: any) {
      return { error: { message: error.message } };
    }
  },

  onAuthStateChange(callback: (event: string, session: any) => void) {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdToken();
          callback('SIGNED_IN', {
            access_token: token,
            user: {
              id: user.uid,
              email: user.email,
            },
          });
        } catch {
          callback('SIGNED_IN', { access_token: null, user: { id: user.uid, email: user.email } });
        }
      } else {
        callback('SIGNED_OUT', null);
      }
    });

    return {
      data: {
        subscription: {
          unsubscribe,
        },
      },
    };
  },

  // Firebase-specific: update password
  async updateUser({ password }: { password: string }) {
    const user = auth.currentUser;
    if (!user) {
      return { data: null, error: { message: 'No user logged in' } };
    }
    try {
      await updatePassword(user, password);
      return { data: { user }, error: null };
    } catch (error: any) {
      return { data: null, error: { message: error.message } };
    }
  },

  // Helper for password change (re-authenticate first)
  async reauthenticate(email: string, currentPassword: string) {
    const user = auth.currentUser;
    if (!user) {
      return { error: { message: 'No user logged in' } };
    }
    try {
      const credential = EmailAuthProvider.credential(email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      return { error: null };
    } catch (error: any) {
      return { error: { message: error.message } };
    }
  },
};

// ============================================================
// STORAGE COMPATIBILITY LAYER (basic)
// ============================================================

const storageCompat = {
  from(bucket: string) {
    return {
      async upload(path: string, file: File) {
        console.warn('Storage upload not yet migrated to Firebase Storage');
        return { data: null, error: { message: 'Storage not yet configured for Firebase' } };
      },
      getPublicUrl(path: string) {
        return { data: { publicUrl: '' } };
      },
    };
  },
};

// ============================================================
// MAIN SUPABASE-COMPATIBLE CLIENT
// ============================================================

export const firebaseClient = {
  from(collectionName: string): TableBuilder {
    return new TableBuilder(collectionName);
  },

  auth: authCompat,
  storage: storageCompat,
};

// Export for use as supabase replacement
export default firebaseClient;