import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { FlipType, ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as DocumentPicker from 'expo-document-picker';
import { Image, Platform } from 'react-native';
import { classify, PhotoError, publish, runPipeline, validateSize, type Engine } from './core';
import { pngRanges } from './pngPrivacy';

export type Photo = { name: string; uri: string; width: number; height: number };
const folders = ['DocumentPicker', 'ImageManipulator'].map(name => new Directory(Paths.cache, name));

export function removeCached(uri?: string) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (folders.some(dir => new File(dir, file.name).uri === file.uri) && file.exists) file.delete();
  } catch {
    console.warn('RePixel: cache cleanup deferred');
  }
}

export function sweepCache(keep: string[] = []) {
  const retained = new Set(keep.map(uri => new File(uri).uri));
  for (const dir of folders) {
    try {
      if (!dir.exists) continue;
      for (const entry of dir.list()) {
        if (entry instanceof File && !retained.has(entry.uri)) removeCached(entry.uri);
      }
    } catch {
      console.warn('RePixel: cache directory unavailable');
    }
  }
}

export async function pickImage(): Promise<Photo | null> {
  const selection = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  if (selection.canceled) return null;
  const { name, uri, mimeType } = selection.assets[0];
  try {
    if (!new File(uri).exists) throw new PhotoError('missing');
    let size;
    try {
      size = await Image.getSize(uri);
    } catch (error) {
      const known = /^image\/(jpeg|png|webp|bmp|gif|heic|heif|avif)$/i.test(mimeType ?? '');
      throw new PhotoError(classify(error, known ? 'invalid' : 'unsupported'));
    }
    validateSize(size.width, size.height, Paths.availableDiskSpace);
    return { name, uri, width: size.width, height: size.height };
  } catch (error) {
    removeCached(uri);
    throw error;
  }
}

const formats = { jpeg: SaveFormat.JPEG, webp: SaveFormat.WEBP, png: SaveFormat.PNG };
const engine: Engine<ImageRef> = {
  async flip(uri, axis) {
    const context = ImageManipulator.manipulate(uri);
    try {
      context.flip(axis === 'horizontal' ? FlipType.Horizontal : FlipType.Vertical);
      return await context.renderAsync();
    } finally {
      context.release();
    }
  },
  async encode(image, codec) {
    const result = await image.saveAsync({ format: formats[codec], compress: 1 });
    return result.uri;
  },
  release: image => image.release(),
  remove: removeCached,
};

export async function processImage(photo: Photo, signal: AbortSignal, progress: (value: number) => void) {
  if (!new File(photo.uri).exists) throw new PhotoError('missing');
  validateSize(photo.width, photo.height, Paths.availableDiskSpace);
  return runPipeline(photo.uri, engine, signal, progress);
}

async function publishPrivatePng(file: File) {
  const input = file.open(FileMode.ReadOnly);
  let temporary: File | undefined;
  try {
    try {
      const ranges = await pngRanges(file.size, (offset, length) => {
        input.offset = offset;
        return input.readBytes(length);
      });
      if (ranges.length > 1) {
        const copy = new File(file.parentDirectory, `export-${file.name}`);
        copy.create();
        temporary = copy;
        const output = copy.open(FileMode.WriteOnly);
        try {
          for (const { start, end } of ranges) {
            input.offset = start;
            for (let remaining = end - start; remaining > 0;) {
              const bytes = await input.readBytes(Math.min(remaining, 256 * 1024));
              if (!bytes.length) throw new PhotoError('invalid');
              await output.writeBytes(bytes);
              remaining -= bytes.length;
            }
          }
        } finally {
          output.close();
        }
        if (copy.size !== ranges.reduce((sum, range) => sum + range.end - range.start, 0)) {
          throw new PhotoError('disk');
        }
      }
    } finally {
      input.close();
    }
    await Asset.create((temporary ?? file).uri);
  } finally {
    removeCached(temporary?.uri);
  }
}

export async function saveImage(uri: string) {
  const file = new File(uri);
  if (!file.exists) throw new PhotoError('missing');
  if (Paths.availableDiskSpace < file.size) throw new PhotoError('disk');
  await publish(uri, Platform.OS === 'android' && Platform.Version < 29,
    async () => (await requestPermissionsAsync(true)).granted, () => publishPrivatePng(file));
}
