// Demo dataset for local mode. Enough content that every migrated page renders
// with something real: a logged-in user, a server with text + voice channels,
// a direct message, and a seeded conversation.
//
// Login credentials for local mode:  ada@stoat.test / password123

import {
  type Channel,
  ChannelId,
  type Message,
  type MessageId,
  type Server,
  ServerId,
  UserId,
} from "../domain/mod.ts";
import type { SeedUser, StoatSeed } from "./chatStore.ts";
import { ulid } from "./ulid.ts";

const ada: SeedUser = {
  id: UserId("ada"),
  username: "ada",
  displayName: "Ada Lovelace",
  email: "ada@stoat.test",
  password: "password123",
};

const bob: SeedUser = {
  id: UserId("bob"),
  username: "bob",
  displayName: "Bob Stoat",
  email: "bob@stoat.test",
  password: "password123",
};

const GENERAL = ChannelId("chan-general");
const RANDOM = ChannelId("chan-random");
const VOICE = ChannelId("chan-voice");
const DM = ChannelId("dm-ada-bob");
const HQ = ServerId("srv-stoat");

const channels: readonly Channel[] = [
  { id: GENERAL, name: "general", serverId: HQ, kind: "text" },
  { id: RANDOM, name: "random", serverId: HQ, kind: "text" },
  { id: VOICE, name: "Lounge", serverId: HQ, kind: "voice" },
  { id: DM, name: "", kind: "dm" },
];

const servers: readonly Server[] = [
  {
    id: HQ,
    name: "Stoat HQ",
    channels: [GENERAL, RANDOM, VOICE],
  },
];

// Seed the conversation in the recent past so freshly posted messages always
// sort after it. Ids are regenerated each boot - sortable, not deterministic.
const baseTime = Date.now() - 24 * 60 * 60 * 1000;

type Line = {
  readonly channelId: ChannelId;
  readonly authorId: UserId;
  readonly content: string;
};

const script: readonly Line[] = [
  {
    channelId: GENERAL,
    authorId: ada.id,
    content: "Morning! Pushed the SSR cutover branch last night.",
  },
  {
    channelId: GENERAL,
    authorId: bob.id,
    content: "Nice. Did the HTMX islands survive the move?",
  },
  {
    channelId: GENERAL,
    authorId: ada.id,
    content: "They did. Composer and voice are the only two islands now.",
  },
  {
    channelId: GENERAL,
    authorId: bob.id,
    content: "And the Solid bundle is fully gone?",
  },
  {
    channelId: GENERAL,
    authorId: ada.id,
    content: "Gone. `dist/` is just HTMX, the app island, and CSS.",
  },
  {
    channelId: GENERAL,
    authorId: bob.id,
    content: "How does realtime look without the Revolt websocket?",
  },
  {
    channelId: GENERAL,
    authorId: ada.id,
    content: "SSE per channel - the event bridge fans out in-process.",
  },
  {
    channelId: GENERAL,
    authorId: bob.id,
    content: "Good enough for a demo. What about a local backend?",
  },
  {
    channelId: GENERAL,
    authorId: ada.id,
    content: "Working on it - an in-memory store behind the StoatApi port.",
  },
  {
    channelId: GENERAL,
    authorId: bob.id,
    content: "So the app boots with zero external services?",
  },
  {
    channelId: GENERAL,
    authorId: ada.id,
    content: "Exactly. Set `STOAT_API_MODE=local` and you are off.",
  },
  {
    channelId: GENERAL,
    authorId: bob.id,
    content: "Ship it. I will click through the channels.",
  },
  {
    channelId: RANDOM,
    authorId: ada.id,
    content: "Anyone seen the stoat plushie photos?",
  },
  {
    channelId: RANDOM,
    authorId: bob.id,
    content: "Posting them in #general later.",
  },
  { channelId: RANDOM, authorId: ada.id, content: "Please do." },
  {
    channelId: DM,
    authorId: bob.id,
    content: "Ping me when the local mode lands.",
  },
  {
    channelId: DM,
    authorId: ada.id,
    content: "Just did - try `deno task serve:local`.",
  },
];

const messages: readonly Message[] = script.map((line, i) => {
  const createdAt = baseTime + i * 5 * 60 * 1000;
  return {
    id: ulid(createdAt) as MessageId,
    channelId: line.channelId,
    authorId: line.authorId,
    content: line.content,
    createdAt,
  };
});

export const demoSeed: StoatSeed = {
  users: [ada, bob],
  servers,
  channels,
  messages,
};
