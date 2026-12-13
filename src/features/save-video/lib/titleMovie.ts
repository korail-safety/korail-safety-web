import type { createH264MP4Encoder } from "h264-mp4-encoder";
import { apiClient } from "@/shared/api";
import { prependTitle } from "./prependTitle";

type EncoderLibrary = { createH264MP4Encoder: typeof createH264MP4Encoder };
declare global {
  interface Window {
    HME?: EncoderLibrary;
  }
}
let library: Promise<EncoderLibrary> | undefined;
function loadEncoder() {
  if (!library) {
    library = new Promise<EncoderLibrary>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL(
        "h264-mp4-encoder/embuild/dist/h264-mp4-encoder.web.js",
        import.meta.url,
      ).href;
      script.onload = () => {
        if (window.HME) resolve(window.HME);
        else {
          library = undefined;
          reject(new Error("인트로 인코더를 열 수 없습니다."));
        }
      };
      script.onerror = () => {
        library = undefined;
        script.remove();
        reject(new Error("인트로 인코더를 불러올 수 없습니다."));
      };
      document.head.append(script);
    });
  }
  return library;
}

export async function titledMovie(
  videoId: string,
  generationId: number,
  title: string,
) {
  const asset = (name: string) =>
    apiClient.get<ArrayBuffer>(`/videos/${videoId}/body-assets/${name}`, {
      params: { generation_id: generationId },
      responseType: "arraybuffer",
      timeout: 120_000,
    });
  const [body, template, encoderLib] = await Promise.all([
    asset("body"),
    asset("intro"),
    loadEncoder(),
  ]);
  const image = await createImageBitmap(
    new Blob([template.data], { type: "image/png" }),
  );
  const canvas = document.createElement("canvas");
  canvas.width = 864;
  canvas.height = 1536;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("제목 인트로를 만들 수 없습니다.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  context.fillStyle = "white";
  context.textAlign = "left";
  context.textBaseline = "middle";
  const family = getComputedStyle(document.body).fontFamily;
  await document.fonts.ready;
  let lines: string[] = [];
  let size = 66;
  for (; size >= 30; size -= 2) {
    context.font = `700 ${size}px ${family}`;
    lines = [""];
    for (const word of title.trim().split(/\s+/)) {
      const last = lines.length - 1;
      const candidate = lines[last] ? lines[last] + " " + word : word;
      if (context.measureText(candidate).width <= 790) {
        lines[last] = candidate;
        continue;
      }
      if (lines[last]) lines.push("");
      for (const char of word) {
        const i = lines.length - 1;
        if (context.measureText(lines[i] + char).width > 790) lines.push(char);
        else lines[i] += char;
      }
    }
    if (lines.length * size * 1.3 <= 320) break;
  }
  const blockWidth = Math.max(
    ...lines.map((line) => context.measureText(line).width),
  );
  lines.forEach((line, i) =>
    context.fillText(
      line.trim(),
      (canvas.width - blockWidth) / 2,
      768 + (i - (lines.length - 1) / 2) * size * 1.3,
    ),
  );
  const encoder = await encoderLib.createH264MP4Encoder();
  try {
    encoder.width = canvas.width;
    encoder.height = canvas.height;
    encoder.frameRate = 1;
    encoder.quantizationParameter = 18;
    encoder.initialize();
    encoder.addFrameRgba(
      context.getImageData(0, 0, canvas.width, canvas.height).data,
    );
    encoder.finalize();
    const sample = Uint8Array.from(encoder.FS.readFile(encoder.outputFilename));
    return prependTitle(body.data, sample.buffer);
  } finally {
    encoder.delete();
  }
}
