import { NativeModules } from 'react-native';

type WebRTC = typeof import('react-native-webrtc');

let loaded: WebRTC | null | undefined;

/** The WebRTC module, or null in a build made without it (F-Droid, see react-native.config.js); calls hide then. */
export function webrtc(): WebRTC | null {
  if (loaded === undefined) {
    try {
      loaded = NativeModules.WebRTCModule ? (require('react-native-webrtc') as WebRTC) : null;
    } catch {
      loaded = null;
    }
  }

  return loaded;
}

export function callsAvailable(): boolean {
  return webrtc() !== null;
}
