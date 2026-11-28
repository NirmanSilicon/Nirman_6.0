export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function badRequest(message: string, code = 'bad_request'): ApiError {
  return new ApiError(400, code, message)
}

export function unauthorized(message = 'Sign in required'): ApiError {
  return new ApiError(401, 'unauthorized', message)
}

export function forbidden(message = 'You do not have access to this resource'): ApiError {
  return new ApiError(403, 'forbidden', message)
}

export function notFound(message = 'Not found'): ApiError {
  return new ApiError(404, 'not_found', message)
}

export function conflict(message: string, code = 'conflict'): ApiError {
  return new ApiError(409, code, message)
}

/** Drives the `Secure` flag on session cookies. */
export function isSecureUrl(url: string): boolean {
  return new URL(url).protocol === 'https:'
}
