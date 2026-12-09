// Uploads a grievance photo to Supabase Storage. Returns null when the
// bucket/upload is unavailable so the complaint still submits without a photo.
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';

export async function pickComplaintPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.6,
    allowsMultipleSelection: false,
  });
  if (result.canceled || !result.assets?.[0]?.uri) return null;
  return result.assets[0].uri;
}

export async function uploadComplaintPhoto(
  uri: string,
  userId: string,
): Promise<string | null> {
  try {
    const ext = uri.split('.').pop() ?? 'jpg';
    const path = `${userId}/${Date.now()}.${ext}`;
    const response = await fetch(uri);
    const blob = await response.blob();
    const { error } = await supabase.storage
      .from('complaint-photos')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) {
      console.warn('Photo upload skipped:', error.message);
      return null;
    }
    const { data } = supabase.storage.from('complaint-photos').getPublicUrl(path);
    return data.publicUrl;
  } catch (e) {
    console.warn('Photo upload failed:', e);
    return null;
  }
}
