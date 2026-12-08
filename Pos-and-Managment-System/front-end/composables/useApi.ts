export interface ApiError {
  statusCode: number
  message: string
  errors?: Record<string, string[]>
}

export const useApi = () => {
  const config = useRuntimeConfig()
  const baseUrl = (config.public.apiBase as string) || 'http://localhost:4000/api/v1'

  const request = async <T>(
    path: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
      body?: any
      headers?: Record<string, string>
    } = {}
  ): Promise<T> => {
    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    })

    if (!res.ok) {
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
    if (contentType.includes('application/json')) {
      return (await res.json()) as T
    }
    return (await res.text()) as unknown as T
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
