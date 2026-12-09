import { usePosSession } from './usePosSession'

export interface ApiError {
  statusCode: number
  message: string
  errors?: Record<string, string[]>
  sessionChanged?: boolean
}

export const useApi = () => {
  const config = useRuntimeConfig()
  const baseUrl = (config.public.apiBase as string) || 'http://localhost:4000/api/v1'
  const router = useRouter()
  const { sessionGeneration, clearSessionData } = usePosSession()

  const request = async <T>(
    path: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
      body?: any
      headers?: Record<string, string>
    } = {}
  ): Promise<T> => {
    const isPublicAuth = /^\/auth\/(login|register|logout)(?:$|\?)/.test(path)
    const generation = sessionGeneration.value
    const checkSession = () => {
      if (!isPublicAuth && generation !== sessionGeneration.value) {
        throw { statusCode: 401, message: 'The staff session changed.', sessionChanged: true } satisfies ApiError
      }
    }
    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    })

    checkSession()
    if (!res.ok) {
      if (import.meta.client && res.status === 401 && !isPublicAuth) {
        clearSessionData()
        if (!router.currentRoute.value.path.startsWith('/auth/')) {
          await router.replace('/auth/login')
        }
      }
      let errData: any = {}
      try {
        errData = await res.json()
      } catch {
        errData = { message: res.statusText }
      }
      const err: ApiError = {
        statusCode: res.status,
        message: Array.isArray(errData.message)
          ? errData.message.join(', ')
          : errData.message || 'Request failed',
        errors: errData.errors
      }
      throw err
    }

    const contentType = res.headers.get('content-type') || ''
    const data = contentType.includes('application/json') ? await res.json() : await res.text()
    checkSession()
    return data as T
  }

  return {
    baseUrl,
    get: <T>(path: string) => request<T>(path, { method: 'GET' }),
    post: <T>(path: string, body?: any, headers?: Record<string, string>) =>
      request<T>(path, { method: 'POST', body, headers }),
    put: <T>(path: string, body?: any) => request<T>(path, { method: 'PUT', body }),
    patch: <T>(path: string, body?: any) => request<T>(path, { method: 'PATCH', body }),
    del: <T>(path: string) => request<T>(path, { method: 'DELETE' })
  }
}
