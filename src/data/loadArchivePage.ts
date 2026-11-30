import type { NewsPayload } from "../types/news";

export const loadArchivePage = async (url: string, signal: AbortSignal): Promise<NewsPayload> => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Archive request failed (${response.status})`);
  const bytes = await response.arrayBuffer();
  const header = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  if (header[0] !== 0x1f || header[1] !== 0x8b) {
    return JSON.parse(new TextDecoder().decode(bytes)) as NewsPayload;
  }
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser cannot open compressed news archives.");
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json() as Promise<NewsPayload>;
};
