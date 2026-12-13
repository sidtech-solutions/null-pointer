// WebRTC pulls a prebuilt binary F-Droid does not accept; its recipe builds with
// NULL_POINTER_CALLS=0, which leaves the module out and hides every call control.
const withoutCalls = process.env.NULL_POINTER_CALLS === '0';

module.exports = {
  dependencies: withoutCalls
    ? {
        'react-native-webrtc': { platforms: { android: null, ios: null } },
      }
    : {},
};
