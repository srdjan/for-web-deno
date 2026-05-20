// Voice channel island. Browser-only. Bundled into a separate hashed chunk
// and lazy-loaded by the channel view so the LiveKit SDK never lands in the
// base island bundle.
//
// Wire-up contract:
//   - <div id="voice-room" data-channel-id="..." data-token-url="...">
//   - <button data-voice-action="join">
//   - <button data-voice-action="leave">
//   - <button data-voice-action="toggle-mic">
//   - <ul id="voice-participants">

import {
  ConnectionState,
  type LocalParticipant,
  Room,
  RoomEvent,
  Track,
} from "livekit-client";

type VoiceTokenResponse = {
  readonly token: string;
  readonly url: string;
};

let activeRoom: Room | null = null;

export async function mountVoice(root: HTMLElement): Promise<void> {
  if (root.dataset.voiceMounted === "1") return;
  root.dataset.voiceMounted = "1";

  const channelId = root.dataset.channelId;
  const tokenUrl = root.dataset.tokenUrl;
  if (!channelId || !tokenUrl) return;

  const joinButton = root.querySelector<HTMLButtonElement>(
    '[data-voice-action="join"]',
  );
  const leaveButton = root.querySelector<HTMLButtonElement>(
    '[data-voice-action="leave"]',
  );
  const muteButton = root.querySelector<HTMLButtonElement>(
    '[data-voice-action="toggle-mic"]',
  );
  const participantList = root.querySelector<HTMLUListElement>(
    "#voice-participants",
  );
  if (!joinButton || !leaveButton || !muteButton || !participantList) return;

  joinButton.addEventListener("click", () => {
    void join({ root, tokenUrl, participantList });
  });
  leaveButton.addEventListener("click", () => {
    void leave();
  });
  muteButton.addEventListener("click", () => {
    void toggleMic(muteButton);
  });
}

async function join(
  { root, tokenUrl, participantList }: {
    root: HTMLElement;
    tokenUrl: string;
    participantList: HTMLUListElement;
  },
): Promise<void> {
  if (activeRoom) return;

  const tokenResponse = await fetch(tokenUrl, { method: "POST" });
  if (!tokenResponse.ok) {
    root.setAttribute("data-voice-state", "error");
    return;
  }
  const { token, url }: VoiceTokenResponse = await tokenResponse.json();

  const room = new Room({ adaptiveStream: true, dynacast: true });
  activeRoom = room;

  room.on(
    RoomEvent.ParticipantConnected,
    () => renderParticipants(room, participantList),
  );
  room.on(
    RoomEvent.ParticipantDisconnected,
    () => renderParticipants(room, participantList),
  );
  room.on(RoomEvent.TrackSubscribed, attachTrack);
  room.on(RoomEvent.TrackUnsubscribed, detachTrack);
  room.on(RoomEvent.ConnectionStateChanged, (state) => {
    root.setAttribute("data-voice-state", state);
  });
  room.on(RoomEvent.Disconnected, () => {
    if (activeRoom === room) activeRoom = null;
    root.setAttribute("data-voice-state", ConnectionState.Disconnected);
  });

  await room.connect(url, token, { autoSubscribe: true });
  await room.localParticipant.setMicrophoneEnabled(true);
  renderParticipants(room, participantList);
}

async function leave(): Promise<void> {
  if (!activeRoom) return;
  await activeRoom.disconnect();
  activeRoom = null;
}

async function toggleMic(button: HTMLButtonElement): Promise<void> {
  if (!activeRoom) return;
  const local: LocalParticipant = activeRoom.localParticipant;
  const enabled = local.isMicrophoneEnabled;
  await local.setMicrophoneEnabled(!enabled);
  button.dataset.muted = String(enabled);
  button.textContent = enabled ? "Unmute" : "Mute";
}

function renderParticipants(
  room: Room,
  list: HTMLUListElement,
): void {
  // Build via DOM methods only: every name string is set with textContent so
  // a malicious identity cannot inject markup.
  while (list.firstChild) list.removeChild(list.firstChild);
  const participants = [
    room.localParticipant,
    ...room.remoteParticipants.values(),
  ];
  for (const participant of participants) {
    const li = document.createElement("li");
    li.dataset.identity = participant.identity;
    li.textContent = participant.name ?? participant.identity;
    list.appendChild(li);
  }
}

function attachTrack(track: Track): void {
  if (track.kind !== Track.Kind.Audio) return;
  const sink = document.getElementById("voice-audio-sink");
  if (!sink) return;
  const el = track.attach();
  const sid = (track as { sid?: string }).sid;
  if (sid) el.setAttribute("data-track-sid", sid);
  sink.appendChild(el);
}

function detachTrack(track: Track): void {
  for (const el of track.detach()) el.remove();
}

// Auto-mount when the script loads. The channel view embeds this script tag
// only on voice channel pages.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("voice-room");
  if (root) void mountVoice(root);
});

// Also run immediately in case the script is loaded after DOMContentLoaded
// (HTMX navigations swap the page without a fresh document load).
if (document.readyState !== "loading") {
  const root = document.getElementById("voice-room");
  if (root) void mountVoice(root);
}

// Tear down on HTMX page swap so a stale LiveKit room does not hang around
// when the user navigates away.
document.addEventListener("htmx:beforeSwap", () => {
  void leave();
});
