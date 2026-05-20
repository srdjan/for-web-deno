/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import type { Channel } from "../../domain/mod.ts";

export function VoiceRoom({ channel }: { channel: Channel }): VNode {
  return (
    <section className="voice-room">
      <header className="channel__header">
        <h1>🔊 {channel.name}</h1>
      </header>
      <div
        id="voice-room"
        className="voice-room__body"
        data-channel-id={channel.id}
        data-token-url={`/channel/${channel.id}/voice/token`}
        data-voice-state="disconnected"
      >
        <div className="voice-room__controls">
          <button type="button" className="button" data-voice-action="join">
            Join voice
          </button>
          <button
            type="button"
            className="button secondary"
            data-voice-action="leave"
          >
            Leave
          </button>
          <button
            type="button"
            className="button secondary"
            data-voice-action="toggle-mic"
            data-muted="false"
          >
            Mute
          </button>
        </div>
        <ul id="voice-participants" className="voice-room__participants"></ul>
        <div id="voice-audio-sink" hidden></div>
      </div>
      <script type="module" src="/assets/voice.js"></script>
    </section>
  );
}
