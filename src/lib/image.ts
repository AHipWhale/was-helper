// Image scaling before storage, see SPEC.md §7.1.

export const THUMBNAIL = { maxSide: 320, quality: 0.75 } as const;
export const LABEL_PHOTO = { maxSide: 1024, quality: 0.8 } as const;

export interface Size {
  width: number;
  height: number;
}

// Scales a size down so its longest side is at most maxSide, keeping the
// aspect ratio. Never scales up.
export function fitWithin(size: Size, maxSide: number): Size {
  const longest = Math.max(size.width, size.height);
  if (longest <= maxSide) return { width: size.width, height: size.height };
  const factor = maxSide / longest;
  return {
    width: Math.max(1, Math.round(size.width * factor)),
    height: Math.max(1, Math.round(size.height * factor)),
  };
}

// Decodes an image file and re-encodes it as a scaled JPEG.
// An <img> element is used rather than createImageBitmap because Safari
// decodes HEIC through it and applies EXIF orientation.
export async function scaleImage(
  file: Blob,
  { maxSide, quality }: { maxSide: number; quality: number },
): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();

    const { width, height } = fitWithin(
      { width: img.naturalWidth, height: img.naturalHeight },
      maxSide,
    );
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('JPEG encoding failed'))),
        'image/jpeg',
        quality,
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
