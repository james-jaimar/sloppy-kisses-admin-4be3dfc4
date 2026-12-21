import { fetchLatestPetPhotos } from "@/features/pets/photo/petPhotoQueries";

const PHOTO_PIXELS = 420;

/** Centre-cropped square, black and white, small enough to keep a day's cards a light download. */
async function printablePhoto(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob());
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = PHOTO_PIXELS;
    canvas.height = PHOTO_PIXELS;
    const context = canvas.getContext("2d");
    if (!context || side <= 0) return null;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, PHOTO_PIXELS, PHOTO_PIXELS);
    context.drawImage(
      bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
      0, 0, PHOTO_PIXELS, PHOTO_PIXELS,
    );
    bitmap.close?.();
    const image = context.getImageData(0, 0, PHOTO_PIXELS, PHOTO_PIXELS);
    const pixels = image.data;
    for (let index = 0; index < pixels.length; index += 4) {
      const grey = Math.round(0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2]);
      pixels[index] = grey;
      pixels[index + 1] = grey;
      pixels[index + 2] = grey;
    }
    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

/** Each dog's current profile picture as a JPEG data URL, keyed by pet id; dogs without one are left out. */
export async function loadJobCardPhotos(petIds: string[]): Promise<Record<string, string>> {
  const latest = await fetchLatestPetPhotos(petIds);
  const entries = await Promise.all(
    Object.values(latest).map(async (photo) => [photo.pet_id, photo.url ? await printablePhoto(photo.url) : null] as const),
  );
  const out: Record<string, string> = {};
  for (const [petId, data] of entries) if (data) out[petId] = data;
  return out;
}
