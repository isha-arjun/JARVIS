import { useCallback, useEffect, useState } from "react";
import "./device-permissions.css";
import { Camera, CircleHelp, MapPin, Mic, Monitor, Bell, ShieldCheck } from "lucide-react";
import {
  normalizePermissionState,
  permissionDescriptor,
  requestDevicePermission,
  type DevicePermissionKind,
  type DevicePermissionState
} from "./devicePermissions";

type PermissionItem = {
  id: DevicePermissionKind;
  title: string;
  description: string;
  icon: typeof Mic;
};

const items: PermissionItem[] = [
  { id: "microphone", title: "Microphone", description: "Voice commands and speech input. Audio is only recorded after you press the microphone control.", icon: Mic },
  { id: "camera", title: "Camera", description: "Allow future camera-based features. JARVIS does not capture or store a photo in this permission check.", icon: Camera },
  { id: "location", title: "Location", description: "Allow location-aware features. JARVIS checks access and does not save your coordinates during this test.", icon: MapPin },
  { id: "notifications", title: "Notifications", description: "Allow JARVIS to show alerts when supported by your browser and device.", icon: Bell }
];

const initialStates = (): Record<DevicePermissionKind, DevicePermissionState> => ({
  microphone: "unknown",
  camera: "unknown",
  location: "unknown",
  notifications: "unknown"
});

function isSupported(kind: DevicePermissionKind): boolean {
  if (kind === "microphone" || kind === "camera") return Boolean(navigator.mediaDevices?.getUserMedia);
  if (kind === "location") return Boolean(navigator.geolocation);
  return typeof window !== "undefined" && "Notification" in window;
}

function stateLabel(state: DevicePermissionState): string {
  return ({ granted: "ALLOWED", denied: "BLOCKED", prompt: "NOT YET ASKED", unsupported: "NOT SUPPORTED", unknown: "STATUS UNAVAILABLE" })[state];
}

export default function DevicePermissions() {
  const [states, setStates] = useState(initialStates);
  const [busy, setBusy] = useState<DevicePermissionKind | null>(null);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const next = initialStates();
    for (const item of items) {
      if (!isSupported(item.id)) {
        next[item.id] = "unsupported";
        continue;
      }
      try {
        const result = await navigator.permissions?.query({ name: permissionDescriptor(item.id) as PermissionName });
        next[item.id] = result ? normalizePermissionState(result.state) : "unknown";
      } catch {
        next[item.id] = "unknown";
      }
    }
    setStates(next);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function request(kind: DevicePermissionKind) {
    setBusy(kind);
    setMessage("");
    try {
      const result = await requestDevicePermission(kind);
      setStates(current => ({ ...current, [kind]: result }));
      setMessage(kind === "notifications" && result === "prompt"
        ? "The notification request was not completed. You can try again."
        : kind === "location"
          ? "Location permission checked. JARVIS did not save your coordinates."
          : kind === "camera"
            ? "Camera permission checked. The camera was immediately released."
            : kind === "microphone"
              ? "Microphone permission checked. The microphone was immediately released."
              : "Notification permission updated.");
    } catch (error) {
      const denied = error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "PermissionDeniedError");
      if (denied) setStates(current => ({ ...current, [kind]: "denied" }));
      else await refresh();
      setMessage(error instanceof Error ? error.message : "The permission request could not be completed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="device-permissions" aria-labelledby="device-permissions-title">
      <div className="device-permissions-heading">
        <div><div className="eyebrow"><ShieldCheck size={13}/> DEVICE ACCESS</div><h2 id="device-permissions-title">Permissions</h2></div>
        <button className="permission-refresh" type="button" onClick={() => void refresh()} aria-label="Refresh permission status"><Monitor size={15}/> Refresh</button>
      </div>
      <p className="permission-intro">Choose what JARVIS can access on this device. Each request happens only after you press its button. Your browser or iPad may show its own permission dialog.</p>
      <div className="permission-list">
        {items.map(item => {
          const Icon = item.icon;
          const state = states[item.id];
          return (
            <article className="permission-row" key={item.id}>
              <div className="permission-icon"><Icon size={18}/></div>
              <div className="permission-copy"><b>{item.title}</b><p>{item.description}</p><span className={"permission-state state-" + state}>{stateLabel(state)}</span></div>
              <button type="button" className="permission-action" onClick={() => void request(item.id)} disabled={busy !== null || state === "unsupported"}>
                {busy === item.id ? "WAIT…" : state === "granted" ? "CHECK AGAIN" : state === "denied" ? "TRY AGAIN" : "ALLOW"}
              </button>
            </article>
          );
        })}
      </div>
      {message && <p className="permission-message" role="status">{message}</p>}
      <p className="permission-footnote"><CircleHelp size={13}/> If access is blocked, change it in your browser or device settings. JARVIS cannot override a denial. On iPhone and iPad, some notification features are available only for Home Screen web apps and supported iOS/iPadOS versions.</p>
    </section>
  );
}
