import {
  BoxParser,
  createFile,
  DataStream,
  Endianness,
  MP4BoxBuffer,
} from "mp4box";

export const INTRO_SECONDS = 3;

function parse(buffer: ArrayBuffer) {
  const file = createFile();
  file.appendBuffer(MP4BoxBuffer.fromArrayBuffer(buffer, 0));
  file.flush();
  if (!file.moov || file.moofs.length)
    throw new Error("본편 MP4 형식을 확인해 주세요.");
  return file;
}

type Movie = ReturnType<typeof parse>;
type Track = NonNullable<Movie["moov"]>["traks"][number];

function editList(track: Track) {
  const edits = track.edts ?? track.addBox(new BoxParser.box.edts());
  if (edits.elst) return edits.elst;
  const list = edits.addBox(new BoxParser.box.elst());
  list.entries = [
    {
      segment_duration: track.tkhd.duration,
      media_time: 0,
      media_rate_integer: 1,
      media_rate_fraction: 0,
    },
  ];
  return list;
}

/** Add one independently decodable title picture. Original AVC and AAC packets are copied verbatim. */
export function prependTitle(body: ArrayBuffer, title: ArrayBuffer): Blob {
  const file = parse(body);
  const prefix = parse(title);
  const moov = file.moov!;
  const video = moov.traks.find((t) => t.mdia.hdlr.handler === "vide");
  const picture = prefix.moov!.traks.find(
    (t) => t.mdia.hdlr.handler === "vide",
  );
  if (
    !video ||
    !picture ||
    picture.samples.length !== 1 ||
    video.tkhd.width !== picture.tkhd.width ||
    video.tkhd.height !== picture.tkhd.height ||
    video.mdia.minf.stbl.stsd.entries[0].type !== "avc1"
  ) {
    throw new Error("본편과 제목의 영상 형식이 맞지 않습니다.");
  }
  const still = picture.samples[0];
  const stillBytes = title.slice(still.offset, still.offset + still.size);
  const duration = INTRO_SECONDS * moov.mvhd.timescale;
  const ticks = INTRO_SECONDS * video.mdia.mdhd.timescale;
  const table = video.mdia.minf.stbl;
  const originalCount = video.samples.length;
  const sizes = table.stsz;
  sizes.sample_sizes = [
    still.size,
    ...(sizes.sample_size
      ? Array<number>(originalCount).fill(sizes.sample_size)
      : sizes.sample_sizes),
  ];
  sizes.sample_size = 0;
  sizes.sample_count = originalCount + 1;
  table.stsd.entries.push(picture.mdia.minf.stbl.stsd.entries[0]);
  table.stts.sample_counts = [1, ...table.stts.sample_counts];
  table.stts.sample_deltas = [ticks, ...table.stts.sample_deltas];
  if (table.ctts) {
    table.ctts.sample_counts = [1, ...table.ctts.sample_counts];
    table.ctts.sample_offsets = [0, ...table.ctts.sample_offsets];
  }
  if (table.stss)
    table.stss.sample_numbers = [
      1,
      ...table.stss.sample_numbers.map((n) => n + 1),
    ];
  const chunks = table.stsc;
  chunks.first_chunk = [1, ...chunks.first_chunk.map((n) => n + 1)];
  chunks.samples_per_chunk = [1, ...chunks.samples_per_chunk];
  chunks.sample_description_index = [
    table.stsd.entries.length,
    ...chunks.sample_description_index,
  ];
  const ftyp = file.ftyp!;
  const media = file.boxes.filter((box) => box.type === "mdat");
  if (!media.length) throw new Error("본편 영상이 비어 있습니다.");
  const tracks = moov.traks.map((track) => {
    const offsets = track.mdia.minf.stbl.stco ?? track.mdia.minf.stbl.co64;
    const original = Array.from(offsets.chunk_offsets);
    if (track === video) offsets.chunk_offsets = [0, ...original];
    const list = editList(track);
    if (
      track === video &&
      list.entries.length === 1 &&
      list.entries[0].media_time === 0
    ) {
      list.entries[0].segment_duration += duration;
    } else {
      if (track === video) {
        for (const entry of list.entries)
          if (entry.media_time >= 0) entry.media_time += ticks;
      }
      list.entries.unshift({
        segment_duration: duration,
        media_time: track === video ? 0 : -1,
        media_rate_integer: 1,
        media_rate_fraction: 0,
      });
    }
    track.tkhd.duration += duration;
    return { track, offsets, original };
  });
  video.mdia.mdhd.duration += ticks;
  moov.mvhd.duration += duration;
  function writeHeader() {
    const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
    moov.write(stream);
    return stream.buffer;
  }
  const headerLength = writeHeader().byteLength;
  const titleOffset = ftyp.size + headerLength + 8;
  let nextOffset = titleOffset + still.size;
  const locations = media.map((box) => {
    const start = box.start!;
    const shift = nextOffset - start;
    nextOffset += box.size;
    return { start, end: start + box.size, shift };
  });
  for (const { track, offsets, original } of tracks) {
    const moved = original.map((offset) => {
      const box = locations.find(
        (loc) => loc.start <= offset && offset < loc.end,
      );
      if (!box) throw new Error("본편 데이터 위치를 확인할 수 없습니다.");
      return offset + box.shift;
    });
    offsets.chunk_offsets = track === video ? [titleOffset, ...moved] : moved;
  }
  const header = writeHeader();
  if (header.byteLength !== headerLength)
    throw new Error("MP4 헤더를 작성하지 못했습니다.");
  const mdat = new Uint8Array([0, 0, 0, 0, 109, 100, 97, 116]);
  new DataView(mdat.buffer).setUint32(0, still.size + 8);
  return new Blob(
    [
      body.slice(ftyp.start!, ftyp.start! + ftyp.size),
      header,
      mdat,
      stillBytes,
      ...locations.map((loc) => body.slice(loc.start, loc.end)),
    ],
    { type: "video/mp4" },
  );
}
