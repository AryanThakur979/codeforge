/**
 * Non-reversible FNV-1a dual-32-bit hashes of legacy starter templates and
 * reference solutions (normalized via CRLF->LF and trim) used to discard stale
 * pre-fix cached drafts without bundling any solution text into client JS.
 */
function fnv1aDual(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

export function normalizeDraftText(code: string): string {
  return String(code || "").replace(/\r\n/g, "\n").trim();
}

const LEGACY_LEAKED_HASHES = new Set<string>([
  "03a4904833406648",
  "04107e00e07b41ad",
  "047bb4b5808517b4",
  "07afcfce5c232b24",
  "0884a407aff569a3",
  "08f8bb2bf3c8c831",
  "0d07391df3969d72",
  "0e70d93e968e34d7",
  "0e8c843dffed1add",
  "0ec88b0c31a2005e",
  "132b8699542024de",
  "134d4bcadaf1ba61",
  "15dde80368561a4f",
  "16b18d9cf1c9f465",
  "17b2bd9d69ad93f9",
  "1c6c3938955e4da6",
  "1d235a2531a3dc73",
  "1d8f7167cd9133a4",
  "1de505e8e79850ef",
  "1dede5054386c1e8",
  "20e2c5c2afcca9ec",
  "26164efcdc606751",
  "271329a1f8a50d5f",
  "2756b9d6e7a7e08f",
  "28b464f09c87aa81",
  "2ff0b20897882a2d",
  "311960426226922c",
  "369186fbfdfa96b6",
  "3a37773ff62bb6c6",
  "3d6661238e430f18",
  "420c463bfaf4a4fb",
  "4280b0c645c10085",
  "44c0152bc0b619d4",
  "45498246e0558742",
  "512bf8fb2c9fe745",
  "549546021975db2e",
  "577b4d9e2e7ccaf3",
  "57f31e8e9cf0dbec",
  "5d79a84f756125d9",
  "5e19e46b61a6e2c7",
  "5e8ef41dbf8568bc",
  "6462215d5ad90988",
  "64fba73c7d7c384a",
  "66e777646485d12e",
  "6a4df61345c64db1",
  "6b1f15c4aba0558d",
  "6e1f0b8c05d2fd94",
  "72d31ab04e724e8c",
  "73f3dc8f0a484db1",
  "748ad1e2f4d55949",
  "787d0f811f84d753",
  "7da60986349276de",
  "81de76c3d17e10ea",
  "89f7ed1f426f4742",
  "8ca3d265e6b386a9",
  "922c74e405e6b14a",
  "92f73bb809ebb455",
  "955c2579589de654",
  "964a158911b1f2b7",
  "96dabb3099418308",
  "9721d9d917c9da49",
  "979440d415b07d1c",
  "9fd442988a97f6a7",
  "a0e330cc81d2f487",
  "a5986177985681bf",
  "aa3fcbde74ba02c3",
  "ab00036a28fed9f1",
  "af1cdbfca9653f63",
  "b211720fe078f852",
  "b234491bb6acc0aa",
  "b4325792fdef3e47",
  "b590c0b0b685116c",
  "b5aab535febb7420",
  "b90886d5bde5dd83",
  "bdb717f3a01f0914",
  "bddff5d2147e91c8",
  "bdfcee5716762aed",
  "be6bd9b539339570",
  "c2a716104e08c2a2",
  "c3686e69654b9ec9",
  "c4b04adc3c0d15f9",
  "c6a04c8e8180f18f",
  "c6c940c995cd35e6",
  "c7a922ab45d224e3",
  "c8cca3f37ec0bf27",
  "c9c7c9f79e7519a1",
  "caff6bf0101064a4",
  "cc2a8f89d5d5f831",
  "cd0124f38ca314a8",
  "cd32d12347fbaeb6",
  "cf3f88f080a2bd8b",
  "cfe6ba35c831babe",
  "d07dd0cecc7ef228",
  "d109515b53827161",
  "d21e7e825633612e",
  "d2a1c4cfa178edf5",
  "d379c95c1b4e17ac",
  "d4f6ab68325657e5",
  "d8fbf423b570e1b5",
  "da7e784dfed26ef3",
  "dbae418407009d72",
  "dd4f395ca59aff43",
  "ddb1741d03c7ca7b",
  "ddcb0c823c38516e",
  "dec8fe96c4aba219",
  "e163e7a15daf517e",
  "e25c1aafb2daaa04",
  "e382408beca28225",
  "e6c9eac9dcbebd5d",
  "e6d5d72e7003adca",
  "ea68637cd239adc8",
  "eb72a2f40dab743e",
  "eca34166942c51e4",
  "efa35e350f31c90d",
  "f2c5d02f4a078b47",
  "f5c27cf9804afbee",
  "f5cc313223a5ead3",
  "f6bf01a8816cfdbc",
  "f9c0ea0a3d94d9e5",
  "fc3915b1e861f892",
  "fea277543fd1da6b",
  "ff455d16e41e93ad"
]);

export function isLegacySolutionDraft(code: string): boolean {
  const norm = normalizeDraftText(code);
  if (!norm) return false;
  return LEGACY_LEAKED_HASHES.has(fnv1aDual(norm));
}
