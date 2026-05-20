/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";

export type SettingsSection =
  | "account"
  | "profile"
  | "sessions"
  | "appearance"
  | "language"
  | "notifications"
  | "audio";

const SECTIONS: readonly { id: SettingsSection; label: string }[] = [
  { id: "account", label: "Account" },
  { id: "profile", label: "Profile" },
  { id: "sessions", label: "Sessions" },
  { id: "appearance", label: "Appearance" },
  { id: "language", label: "Language" },
  { id: "notifications", label: "Notifications" },
  { id: "audio", label: "Audio" },
];

export function SettingsView(
  { section }: { section?: string },
): VNode {
  const active = (SECTIONS.find((s) => s.id === section)?.id) ?? "account";
  return (
    <section className="settings">
      <nav className="settings__nav" aria-label="Settings">
        {SECTIONS.map((s) => (
          <a
            className={"settings__tab" + (s.id === active ? " is-active" : "")}
            href={`/settings/${s.id}`}
            hx-get={`/settings/${s.id}`}
            hx-target="#settings-pane"
            hx-push-url="true"
          >
            {s.label}
          </a>
        ))}
      </nav>
      <div id="settings-pane" className="settings__pane">
        {renderSection(active)}
      </div>
    </section>
  );
}

// Returns the pane contents only - the #settings-pane wrapper stays in the
// document and HTMX swaps the inner HTML on tab navigation.
export function SettingsPane({ section }: { section: SettingsSection }): VNode {
  return renderSection(section);
}

const SECTION_BODY: Record<SettingsSection, { heading: string; body: string }> =
  {
    account: {
      heading: "Account",
      body: "Email, password, and account deletion controls.",
    },
    profile: {
      heading: "Profile",
      body: "Display name, avatar, and status.",
    },
    sessions: {
      heading: "Sessions",
      body: "Active sessions list.",
    },
    appearance: {
      heading: "Appearance",
      body: "Theme and density preferences.",
    },
    language: {
      heading: "Language",
      body: "Locale and timezone preferences.",
    },
    notifications: {
      heading: "Notifications",
      body: "Per-server notification rules.",
    },
    audio: {
      heading: "Audio",
      body: "Voice device and RNNoise toggle.",
    },
  };

function renderSection(section: SettingsSection): VNode {
  const { heading, body } = SECTION_BODY[section];
  return (
    <article>
      <h2>{heading}</h2>
      <p className="muted">{body}</p>
    </article>
  );
}

export function isSettingsSection(
  value: string | undefined,
): value is SettingsSection {
  return SECTIONS.some((s) => s.id === value);
}
