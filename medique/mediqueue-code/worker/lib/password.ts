/**
 * Password hashing for accounts registered inside MediQueue.
 *
 * PBKDF2-SHA256 with a per-account random salt, implemented with WebCrypto so
 * it runs in the Workers runtime. The encoded hash is safe to store and never
 * contains the plain password.
 */

const ITERATIONS = 100_000
const KEY_BITS = 256
const SALT_BYTES = 16

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    KEY_BITS,
  )
  return new Uint8Array(bits)
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const hash = await derive(password, salt, ITERATIONS)
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`
}

/** Constant-time-ish comparison; PBKDF2 makes guessing impractical either way. */
export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [scheme, iterationsRaw, saltRaw, hashRaw] = encoded.split('$')
  if (scheme !== 'pbkdf2' || !iterationsRaw || !saltRaw || !hashRaw) return false
  const iterations = Number(iterationsRaw)
  if (!Number.isInteger(iterations) || iterations <= 0) return false

  try {
    const expected = fromBase64(hashRaw)
    const actual = await derive(password, fromBase64(saltRaw), iterations)
    if (actual.length !== expected.length) return false
    let difference = 0
    for (let index = 0; index < actual.length; index += 1) {
      difference |= actual[index]! ^ expected[index]!
    }
    return difference === 0
  } catch {
    return false
  }
}
