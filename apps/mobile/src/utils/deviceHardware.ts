import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

export interface PickedPhotoResult {
  uri: string;
  name: string;
  isRealDevicePhoto: boolean;
}

export type PhotoPickOutcome =
  | { status: 'ok'; photo: PickedPhotoResult }
  | { status: 'canceled' }
  | { status: 'denied' };

export interface GpsFixResult {
  latitude: number;
  longitude: number;
  labelBn: string;
  isRealGps: boolean;
}

function showOpenSettingsPrompt(kind: 'camera' | 'gallery') {
  const title = kind === 'camera' ? 'ক্যামেরার অনুমতি প্রয়োজন' : 'গ্যালারির অনুমতি প্রয়োজন';
  const msg =
    kind === 'camera'
      ? 'ছবি তোলার জন্য অ্যাপের ক্যামেরা অনুমতি চালু করুন। নিচের "সেটিংস খুলুন" বাটনে চাপ দিয়ে Camera Allow করে দিন।'
      : 'ছবি বাছাই করার জন্য গ্যালারি/ফটো অনুমতি চালু করুন।';
  Alert.alert(title, msg, [
    { text: 'বাতিল', style: 'cancel' },
    {
      text: '⚙️ সেটিংস খুলুন',
      onPress: () => {
        Linking.openSettings().catch(() => {});
      },
    },
  ]);
}

function buildPhotoResult(asset: ImagePicker.ImagePickerAsset, prefix: string): PickedPhotoResult {
  const dataUri = asset.base64
    ? `data:image/jpeg;base64,${asset.base64}`
    : asset.uri;
  return {
    uri: dataUri,
    name: asset.fileName || `${prefix}_${Date.now()}.jpg`,
    isRealDevicePhoto: true,
  };
}

// Android 13+ System Photo Picker requires ZERO runtime storage permission!
export async function pickPhotoFromGalleryDetailed(): Promise<PhotoPickOutcome> {
  try {
    if (Platform.OS === 'ios') {
      const current = await ImagePicker.getMediaLibraryPermissionsAsync();
      if (!current.granted) {
        const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!req.granted) {
          showOpenSettingsPrompt('gallery');
          return { status: 'denied' };
        }
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return { status: 'canceled' };
    }
    return { status: 'ok', photo: buildPhotoResult(result.assets[0], 'photo') };
  } catch {
    // Fallback for older Android (< 13) if legacy storage permission is needed
    try {
      const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!req.granted) {
        showOpenSettingsPrompt('gallery');
        return { status: 'denied' };
      }
      const retry = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });
      if (retry.canceled || !retry.assets?.[0]) return { status: 'canceled' };
      return { status: 'ok', photo: buildPhotoResult(retry.assets[0], 'photo') };
    } catch {
      showOpenSettingsPrompt('gallery');
      return { status: 'denied' };
    }
  }
}

export async function takePhotoWithCameraDetailed(): Promise<PhotoPickOutcome> {
  try {
    let perm = await ImagePicker.getCameraPermissionsAsync();
    if (!perm.granted) {
      perm = await ImagePicker.requestCameraPermissionsAsync();
    }
    if (!perm.granted) {
      showOpenSettingsPrompt('camera');
      return { status: 'denied' };
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return { status: 'canceled' };
    }
    return { status: 'ok', photo: buildPhotoResult(result.assets[0], 'camera') };
  } catch {
    showOpenSettingsPrompt('camera');
    return { status: 'denied' };
  }
}

// Backward-compatible helpers
export async function pickPhotoFromGallery(): Promise<PickedPhotoResult | null> {
  const res = await pickPhotoFromGalleryDetailed();
  return res.status === 'ok' ? res.photo : null;
}

export async function takePhotoWithCamera(): Promise<PickedPhotoResult | null> {
  const res = await takePhotoWithCameraDetailed();
  return res.status === 'ok' ? res.photo : null;
}

export async function getRealGpsLocation(): Promise<GpsFixResult> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      return {
        latitude: 23.8103,
        longitude: 90.4125,
        labelBn: '23.8103° N, 90.4125° E (অফলাইন আনুমানিক)',
        isRealGps: false,
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const lat = Number(pos.coords.latitude.toFixed(5));
    const lng = Number(pos.coords.longitude.toFixed(5));
    return {
      latitude: lat,
      longitude: lng,
      labelBn: `${lat}° N, ${lng}° E (লাইভ GPS ভেরিফাইড)`,
      isRealGps: true,
    };
  } catch {
    return {
      latitude: 23.8103,
      longitude: 90.4125,
      labelBn: '23.8103° N, 90.4125° E (অফলাইন আনুমানিক)',
      isRealGps: false,
    };
  }
}

export const getLiveLocationSafe = getRealGpsLocation;
