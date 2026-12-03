import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './config';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50MB

async function verifyMagicBytes(file: File): Promise<boolean> {
  try {
    const buffer = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    // JPEG: FF D8 FF
    if (file.type === 'image/jpeg') {
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    // PNG: 89 50 4E 47
    if (file.type === 'image/png') {
      return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    }
    // WebP: RIFF....WEBP
    if (file.type === 'image/webp') {
      return (
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    }
    // MP4: ftyp at offset 4
    if (file.type === 'video/mp4') {
      return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    }
    return false;
  } catch {
    return false;
  }
}

export async function uploadEarnifyMedia(
  file: File,
  folder: 'posts' | 'stories' | 'avatars' | 'messages' | 'tasks',
  uid: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!uid) throw new Error('Authentication required before uploading files.');

  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);

  if (!isImage && !isVideo) {
    throw new Error('Unsupported format. Allowed types: JPEG, PNG, WebP, or MP4.');
  }
  if (isImage && file.size > MAX_IMAGE_BYTES) {
    throw new Error('Images must be 10 MB or smaller.');
  }
  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error('Videos must be 50 MB or smaller.');
  }

  const validHeader = await verifyMagicBytes(file);
  if (!validHeader) {
    throw new Error('File signature check failed. Please upload a valid JPEG, PNG, WebP, or MP4 file.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-40);
  const uniquePath = `uploads/${folder}/${uid}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, uniquePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        uploadedBy: uid,
        folder,
      },
    });

    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        reject(new Error(error.message || 'Upload failed. Check Firebase Storage configuration.'));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteEarnifyMedia(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
}
