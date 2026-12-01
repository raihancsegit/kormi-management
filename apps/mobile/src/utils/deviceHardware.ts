import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

export interface PickedPhotoResult {
  uri: string;
  name: string;
  isRealDevicePhoto: boolean;
}

export interface GpsFixResult {
  latitude: number;
  longitude: number;
  labelBn: string;
  isRealGps: boolean;
}

export async function pickPhotoFromGallery(): Promise<PickedPhotoResult | null> {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.45,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) return null;
    const asset = result.assets[0];
    const dataUri = asset.base64
      ? `data:image/jpeg;base64,${asset.base64}`
      : asset.uri;

    return {
      uri: dataUri,
      name: asset.fileName || `photo_${Date.now()}.jpg`,
      isRealDevicePhoto: true,
    };
  } catch {
    return null;
  }
}

export async function takePhotoWithCamera(): Promise<PickedPhotoResult | null> {
  try {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.45,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) return null;
    const asset = result.assets[0];
    const dataUri = asset.base64
      ? `data:image/jpeg;base64,${asset.base64}`
      : asset.uri;

    return {
      uri: dataUri,
      name: asset.fileName || `camera_${Date.now()}.jpg`,
      isRealDevicePhoto: true,
    };
  } catch {
    return null;
  }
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
