import { Directory, File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Platform } from 'react-native';

/** Whether saving needs the user's say-so first: always on iOS, on Android only before 11. */
export function asksBeforeSaving(os: string, version: string | number): boolean {
  return os === 'ios' || (os === 'android' && Number(version) < 30);
}

/** Downloads an image and adds it to the phone's photos. False when the user refused. */
export async function saveImage(url: string): Promise<boolean> {
  if (asksBeforeSaving(Platform.OS, Platform.Version) && !(await requestPermissionsAsync(true)).granted) {
    return false;
  }

  // A folder of its own, so the file keeps the name the server gives it.
  const folder = new Directory(Paths.cache, `save-${Date.now()}`);
  folder.create({ intermediates: true, idempotent: true });

  try {
    const file = await File.downloadFileAsync(url, folder, { idempotent: true });

    await Asset.create(file.uri);

    return true;
  } finally {
    try {
      folder.delete();
    } catch {
      // The cache is the system's to clear.
    }
  }
}
