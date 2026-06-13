import { storage, isFirebaseConfigured } from './firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';

class StorageService {
  /**
   * Helper to convert a File object to a Base64 string for offline storage
   */
  fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  }

  /**
   * Uploads a profile image.
   * If Firebase is active, uploads base64 to Firebase Storage.
   * Otherwise, returns the base64 string directly for local IndexedDB caching.
   */
  async uploadProfilePhoto(userId: string, dataUrl: string): Promise<string> {
    if (!isFirebaseConfigured || !navigator.onLine || !storage) {
      console.log('StorageService: Firebase Storage offline/inactive. Retaining local base64 URL.');
      return dataUrl;
    }

    try {
      const storageRef = ref(storage, `profiles/${userId}/photo.jpg`);
      
      // Upload the base64 dataurl string
      const uploadResult = await uploadString(storageRef, dataUrl, 'data_url');
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      
      return downloadUrl;
    } catch (error) {
      console.error('StorageService: Failed to upload to Firebase Storage, falling back to base64:', error);
      return dataUrl;
    }
  }
}

export const storageService = new StorageService();
export default storageService;
