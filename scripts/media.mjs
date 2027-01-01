import { execFileSync } from 'node:child_process';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import ffprobe from '@ffprobe-installer/ffprobe';

// Read presentation timestamps, not decode order (H.264 may contain B-frames).
export function inspectVideo(file) {
  const { streams, format, packets } = JSON.parse(execFileSync(ffprobe.path, [
    '-v', 'error', '-protocol_whitelist', 'file', '-show_entries',
    'format=format_name:stream=codec_name,width,height,duration,pix_fmt:packet=pts_time',
    '-of', 'json', file,
  ], { encoding: 'utf8' }));
  const [stream] = streams;
  if (!format.format_name.split(',').includes('mp4') || streams.length !== 1 ||
      stream.codec_name !== 'h264' || stream.pix_fmt !== 'yuv420p' || !(stream.duration > 0)) {
    throw new Error(`${file}: expected silent H.264 MP4 (yuv420p)`);
  }
  const times = packets.map(p => Math.round(Number(p.pts_time) * 1000)).sort((a, b) => a - b);
  if (!times.length || times.some((t, i) => !Number.isFinite(t) || t < 0 || (i && t <= times[i - 1]))) {
    throw new Error(`${file}: invalid MP4 timestamps`);
  }
  return { width: stream.width, height: stream.height, times, duration: Number(stream.duration) };
}

export function videoFrame(file, index = 0) {
  return execFileSync(ffmpeg.path, [
    '-v', 'error', '-protocol_whitelist', 'file', '-i', file, '-vf', `select=eq(n\\,${index})`,
    '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', 'pipe:1',
  ], { maxBuffer: 32 * 1024 * 1024 });
}
