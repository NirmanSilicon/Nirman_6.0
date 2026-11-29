import type { Role } from '@shared/api'

export const ROLE_LABELS: Record<Role, string> = {
  patient: 'Patient',
  doctor: 'Doctor',
}

/** Where each role lands after a successful sign-in or registration. */
export function roleHome(role: Role | null | undefined): string {
  return role === 'doctor' ? '/app/doctor' : '/app'
}

export function roleFromParam(value: string | null | undefined): Role | null {
  return value === 'patient' || value === 'doctor' ? value : null
}

/**
 * A protected path already belongs to one side of the app, so a sign-in deep
 * link such as `/signin?next=/app/doctor` can infer the role without asking.
 */
export function roleFromPath(path: string | null | undefined): Role | null {
  if (!path) return null
  if (path.startsWith('/app/doctor')) return 'doctor'
  if (path.startsWith('/app')) return 'patient'
  return null
}

const PENDING_ROLE_KEY = 'mediqueue:role'

/**
 * Remembers the role picked on the selection screen so it survives the
 * role chosen on the selection screen and is preselected during registration. It is a UI hint
 * only: the server decides and locks the real role.
 */
export function rememberRole(role: Role): void {
  try {
    window.sessionStorage.setItem(PENDING_ROLE_KEY, role)
  } catch {
    // Storage can be unavailable (private mode); the role still travels in the URL.
  }
}

export function readRememberedRole(): Role | null {
  try {
    return roleFromParam(window.sessionStorage.getItem(PENDING_ROLE_KEY))
  } catch {
    return null
  }
}

export function forgetRole(): void {
  try {
    window.sessionStorage.removeItem(PENDING_ROLE_KEY)
  } catch {
    // Nothing to clean up.
  }
}
