import { BadRequestException } from '@nestjs/common';
import { MAX_PHOTO_BYTES } from '../../common/constants';

const MAGIC: Record<string, (b: Buffer) => boolean> = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  gif: (b) => b.subarray(0, 4).toString('latin1') === 'GIF8',
  webp: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

/** data URL-i yoxlayır: tip, real fayl imzası və 1 MB həddi. */
export function decodePhoto(dataUrl: string): { mime: string; data: Buffer } {
  const match = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new BadRequestException('PNG, JPEG, GIF və ya WebP şəkli seç.');
  const data = Buffer.from(match[2], 'base64');
  if (!data.length || data.length > MAX_PHOTO_BYTES || !MAGIC[match[1]](data)) {
    throw new BadRequestException('Şəkil etibarsızdır və ya 1 MB həddini keçir.');
  }
  return { mime: `image/${match[1]}`, data };
}
