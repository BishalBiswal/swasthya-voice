export interface ConversationTurn {
  id: string
  speaker: 'patient' | 'doctor'
  sourceLanguage: string
  targetLanguage: string
  originalText: string
  translatedText: string
  createdAt: string
}

export interface Visit {
  id: string
  patientName: string
  patientId: string
  age: string
  location: string
  originalLanguage: string
  originalSymptoms: string
  historyTranscript?: string
  conversationTurns?: ConversationTurn[]
  isDemo?: boolean
  englishTranslation: string
  translationKind: string
  conditions: string
  medications: string
  allergies: string
  surgeries: string
  priorDiagnoses: string
  reports: string
  doctorDiagnosis: string
  doctorDiagnosisTranslation?: string
  doctorTranslationLanguage?: string
  doctorNotes: string
  confirmedByPatient: boolean
  createdAt: string
  reviewedAt?: string
}

interface EncryptedVisit {
  id: string
  iv: Uint8Array<ArrayBuffer>
  ciphertext: ArrayBuffer
}

const DATABASE_NAME = 'swasthya-voice-private'
const DATABASE_VERSION = 1
const RECORDS_STORE = 'encrypted-visits'
const KEYS_STORE = 'device-keys'

let databasePromise: Promise<IDBDatabase> | undefined

function openDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable.'))
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(RECORDS_STORE)) db.createObjectStore(RECORDS_STORE, { keyPath: 'id' })
        if (!db.objectStoreNames.contains(KEYS_STORE)) db.createObjectStore(KEYS_STORE)
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Could not open local database.'))
      request.onblocked = () => reject(new Error('Close other Swasthya Voice tabs to update the local database.'))
    })
  }
  return databasePromise
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Local database request failed.'))
  })
}

async function getDeviceKey() {
  if (!globalThis.crypto?.subtle) throw new Error('Secure encryption is unavailable. Open this app on HTTPS or localhost.')
  const db = await openDatabase()
  const read = db.transaction(KEYS_STORE, 'readonly')
  const existing = await requestResult(read.objectStore(KEYS_STORE).get('aes-gcm-v1') as IDBRequest<CryptoKey | undefined>)
  if (existing) return existing

  const created = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  const write = db.transaction(KEYS_STORE, 'readwrite')
  write.objectStore(KEYS_STORE).put(created, 'aes-gcm-v1')
  await new Promise<void>((resolve, reject) => {
    write.oncomplete = () => resolve()
    write.onerror = () => reject(write.error ?? new Error('Could not save the device encryption key.'))
    write.onabort = () => reject(write.error ?? new Error('Saving the encryption key was cancelled.'))
  })
  return created
}

export async function saveVisit(visit: Visit) {
  const key = await getDeviceKey()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = new TextEncoder().encode(JSON.stringify(visit))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)
  const db = await openDatabase()
  const transaction = db.transaction(RECORDS_STORE, 'readwrite')
  transaction.objectStore(RECORDS_STORE).put({ id: visit.id, iv, ciphertext } satisfies EncryptedVisit)
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the encrypted visit.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Saving the visit was cancelled.'))
  })
}

export async function loadVisits(): Promise<Visit[]> {
  const db = await openDatabase()
  const transaction = db.transaction(RECORDS_STORE, 'readonly')
  const encrypted = await requestResult(transaction.objectStore(RECORDS_STORE).getAll() as IDBRequest<EncryptedVisit[]>)
  if (encrypted.length === 0) return []
  const key = await getDeviceKey()
  const visits = await Promise.all(encrypted.map(async ({ iv, ciphertext }) => {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
    return JSON.parse(new TextDecoder().decode(plain)) as Visit
  }))
  return visits.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function deleteVisit(id: string) {
  const db = await openDatabase()
  const transaction = db.transaction(RECORDS_STORE, 'readwrite')
  transaction.objectStore(RECORDS_STORE).delete(id)
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Could not delete the visit.'))
  })
}
