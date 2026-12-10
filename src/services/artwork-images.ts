const imagePrefix = 'atelier-image:'

function openImageDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('atelier-artwork-images', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('images')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export function isStoredArtworkImage(source: string): boolean {
  return source.startsWith(imagePrefix)
}

export async function storeArtworkImages(files: File[]): Promise<string[]> {
  if (files.length === 0) return []
  const database = await openImageDatabase()
  const sources = files.map(() => imagePrefix + crypto.randomUUID())
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('images', 'readwrite')
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
      const images = transaction.objectStore('images')
      files.forEach((file, index) => images.put(file, sources[index]))
    })
    return sources
  } finally {
    database.close()
  }
}

export async function readArtworkImage(source: string): Promise<Blob | undefined> {
  const database = await openImageDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction('images').objectStore('images').get(source)
      request.onsuccess = () => resolve(request.result as Blob | undefined)
      request.onerror = () => reject(request.error)
    })
  } finally {
    database.close()
  }
}
