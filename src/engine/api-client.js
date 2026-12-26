import { requestUrl } from "obsidian";
import { encodeWavFromChunks } from "../audio/wav-encoder.js";
import { TARGET_SAMPLE_RATE } from "../constants/app.js";
import { DEFAULT_API_PROFILES } from "../constants/defaults.js";

export function getActiveApiProfile(settings) {
  const profiles = Array.isArray(settings?.apiProfiles) && settings.apiProfiles.length
    ? settings.apiProfiles
    : DEFAULT_API_PROFILES;
  const activeId = settings?.activeApiProfileId || profiles[0]?.id;
  return profiles.find((p) => p.id === activeId) || profiles[0];
}

export function mapLanguageForWhisperApi(langCode) {
  if (!langCode || langCode === "en-fa") return "";
  return String(langCode).split("-")[0].trim();
}

export function buildMultipartFormData(fields, filePart) {
  const boundary = `----AvakBoundary${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const enc = new TextEncoder();
  const chunks = [];

  for (const [name, value] of Object.entries(fields || {})) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null || item === "") continue;
        chunks.push(
          enc.encode(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${String(item)}\r\n`)
        );
      }
      continue;
    }
    chunks.push(
      enc.encode(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${String(value)}\r\n`)
    );
  }

  if (filePart && filePart.data) {
    const fileName = String(filePart.fileName || "audio.wav").replace(/"/g, "");
    const mime = filePart.mimeType || "audio/wav";
    chunks.push(
      enc.encode(
        `--${boundary}\r\nContent-Disposition: form-data; name="${filePart.name || "file"}"; filename="${fileName}"\r\nContent-Type: ${mime}\r\n\r\n`
      )
    );
    chunks.push(new Uint8Array(filePart.data));
    chunks.push(enc.encode("\r\n"));
  }

  chunks.push(enc.encode(`--${boundary}--\r\n`));

  let totalLen = 0;
  for (const c of chunks) totalLen += c.byteLength;
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return {
    boundary,
    contentType: `multipart/form-data; boundary=${boundary}`,
    body: out.buffer,
  };
}

export class ApiTranscriptionClient {
  static async transcribeWav() { throw new Error("В Avak Local отправка аудио в API отключена."); }
  static async testProfile() { throw new Error("Avak Local: offline only."); }
}
