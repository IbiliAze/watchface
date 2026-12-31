/** Web Crypto, in browsers and Node alike; named here because the package compiles without the DOM's types. */
const webCrypto = (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto;

/** An id for a layer or a document inside the editor. */
export const uid = () => webCrypto.randomUUID().slice(0, 12);

const PREFIX = 'cloud.watchface.f';
export const PACKAGE_ID = /^cloud\.watchface\.f[0-9a-f]{10}$/;

/**
 * The Android application id a face is installed under. Android treats two faces with one id as one app, so each face
 * gets its own when it is made and keeps it through every rename (ADR-0002).
 */
export const newPackageId = () => PREFIX + webCrypto.randomUUID().replace(/-/g, '').slice(0, 10);

/** The application id for a face saved before faces had one: always the same for the same document. */
export function packageIdFrom(documentId: string) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < documentId.length; i++) {
    a = Math.imul(a ^ documentId.charCodeAt(i), 0x01000193) >>> 0;
    b = Math.imul(b ^ documentId.charCodeAt(i), 0x5bd1e995) >>> 0;
  }
  const hex = (n: number) => n.toString(16).padStart(8, '0');
  return PREFIX + (hex(a) + hex(b)).slice(0, 10);
}
