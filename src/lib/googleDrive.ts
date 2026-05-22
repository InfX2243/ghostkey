/// <reference types="vite/client" />

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly'
const GOOGLE_IDENTITY_URL = 'https://accounts.google.com/gsi/client'

declare global {
  interface Window {
    google?: any
  }
}

let googleScriptLoaded = false
let tokenClient: any | null = null

async function loadGoogleIdentityScript() {
  if (googleScriptLoaded) return
  if (window.google?.accounts?.oauth2?.initTokenClient) {
    googleScriptLoaded = true
    return
  }

  await new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_IDENTITY_URL}"]`)
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        googleScriptLoaded = true
        resolve()
      })
      existingScript.addEventListener('error', () => reject(new Error('Google Identity script failed to load.')))
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_IDENTITY_URL
    script.async = true
    script.defer = true
    script.onload = () => {
      googleScriptLoaded = true
      resolve()
    }
    script.onerror = () => reject(new Error('Google Identity script failed to load.'))
    document.head.appendChild(script)
  })
}

function getTokenClient() {
  if (tokenClient) return tokenClient
  if (!CLIENT_ID) {
    throw new Error('Google Client ID is not configured. Set VITE_GOOGLE_CLIENT_ID in your .env file.')
  }

  if (!window.google?.accounts?.oauth2?.initTokenClient) {
    throw new Error('Google Identity Services is not loaded.')
  }

  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: DRIVE_SCOPE,
    callback: () => {
      // callback is handled in requestDriveAccessToken promise
    },
  })

  return tokenClient
}

export async function requestDriveAccessToken(): Promise<string> {
  await loadGoogleIdentityScript()
  const client = getTokenClient()

  return new Promise((resolve, reject) => {
    const callback = (response: { access_token?: string; error?: string; error_description?: string }) => {
      if (response.error || !response.access_token) {
        reject(new Error(response.error_description || response.error || 'Unable to retrieve Google Drive access token.'))
        return
      }
      resolve(response.access_token)
    }

    client.callback = callback
    client.requestAccessToken({ prompt: 'consent' })
  })
}

async function fetchDrive<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    throw new Error(`Google Drive API error (${response.status}): ${await response.text()}`)
  }

  return response.json() as Promise<T>
}

export async function getOrCreateVaulixFolderId(token: string): Promise<string> {
  const query = encodeURIComponent("name = 'Vaulix' and mimeType = 'application/vnd.google-apps.folder' and trashed = false")
  const metadata = await fetchDrive<{ files: Array<{ id: string }> }>(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id)`,
    token,
  )

  if (metadata.files?.length) {
    return metadata.files[0].id
  }

  const createResponse = await fetchDrive<{ id: string }>(
    'https://www.googleapis.com/drive/v3/files?fields=id',
    token,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Vaulix',
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
  )

  return createResponse.id
}

export async function uploadFileToDrive(token: string, file: File, folderId: string): Promise<{ id: string; name: string }> {
  const metadata = new Blob([JSON.stringify({ name: file.name, parents: [folderId], mimeType: 'application/octet-stream' })], {
    type: 'application/json',
  })

  const formData = new FormData()
  formData.append('metadata', metadata)
  formData.append('file', file)

  const response = await fetch(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Google Drive upload failed (${response.status})`) }

  return response.json()
}

export async function listDriveVlxFiles(token: string): Promise<Array<{ id: string; name: string; modifiedTime: string }>> {
  const query = encodeURIComponent("mimeType != 'application/vnd.google-apps.folder' and trashed = false and name contains '.vlx'")
  const result = await fetchDrive<{ files: Array<{ id: string; name: string; modifiedTime: string }> }>(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime)&pageSize=100`,
    token,
  )

  return result.files ?? []
}

export async function downloadDriveFile(token: string, fileId: string): Promise<Blob> {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Google Drive download failed (${response.status})`) }

  return response.blob()
}
