export type DevicePermissionKind = "microphone" | "camera" | "location" | "notifications";
export type DevicePermissionState = "granted" | "denied" | "prompt" | "unsupported" | "unknown";

const descriptors: Record<DevicePermissionKind, string> = {
  microphone: "microphone",
  camera: "camera",
  location: "geolocation",
  notifications: "notifications"
};

export function permissionDescriptor(kind: DevicePermissionKind): string {
  return descriptors[kind];
}

export function normalizePermissionState(value: string): DevicePermissionState {
  if (value === "granted" || value === "denied" || value === "prompt") return value;
  return "unknown";
}

export async function requestDevicePermission(kind: DevicePermissionKind): Promise<DevicePermissionState> {
  if (typeof window === "undefined" || !window.isSecureContext) {
    throw new Error("Device permissions require HTTPS or localhost. Open JARVIS using its secure website address.");
  }

  if (kind === "microphone" || kind === "camera") {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("This browser does not support device media access. Try the latest Safari or Chrome.");
    }
    const stream = await navigator.mediaDevices.getUserMedia(
      kind === "microphone" ? { audio: true } : { video: true }
    );
    stream.getTracks().forEach(track => track.stop());
    return "granted";
  }

  if (kind === "location") {
    if (!navigator.geolocation) throw new Error("Location access is not supported by this browser.");
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve("granted"),
        error => {
          if (error.code === error.PERMISSION_DENIED) resolve("denied");
          else reject(new Error(error.code === error.POSITION_UNAVAILABLE
            ? "Your device could not determine its location. Check location services and try again."
            : "The location request timed out. Please try again."));
        },
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 0 }
      );
    });
  }

  if (!("Notification" in window)) {
    throw new Error("Notifications are not supported in this browser. On iPhone or iPad, notification support may require adding JARVIS to the Home Screen.");
  }
  const result = await Notification.requestPermission();
  return result === "default" ? "prompt" : result;
}
