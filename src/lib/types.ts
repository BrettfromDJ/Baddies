export type CoreGoal = "eat" | "water" | "workout" | "read";

export interface Profile {
  id: string;
  name: string;
  color: string;
  timezone: string;
  reminder_on: boolean;
  /** HH:MM */
  reminder_time: string;
}

export interface Circle {
  id: string;
  name: string;
  invite_code: string;
  start_date: string;
  /** null means ongoing */
  length_days: number | null;
  eat_goal: string;
  water_oz: number;
  workout_min: number;
  read_pages: number;
}
export type CircleDraft = Omit<Circle, "id" | "invite_code">;

export interface Member {
  id: string;
  name: string;
  color: string;
  role: "owner" | "member";
  joined_on: string;
}

/** A goal someone added for themselves. */
export interface Goal {
  id: string;
  user_id: string;
  title: string;
  emoji: string;
  target: number;
  unit: string;
  step: number;
  shared: boolean;
  archived: boolean;
}

export interface Entry {
  user_id: string;
  day: string;
  goal: string;
  value: number;
  done: boolean;
  updated_at: string;
}

export interface Cheer {
  id: string;
  from_user: string;
  to_user: string;
  emoji: string;
  note: string;
  created_at: string;
}

export interface Message {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
}

export interface Reaction {
  message_id: string;
  user_id: string;
  emoji: string;
}

/** Someone’s photo of the day. */
export interface Moment {
  id: string;
  user_id: string;
  day: string;
  /** The picture’s name in private storage. */
  file: string;
  goal: CoreGoal | null;
  caption: string;
  created_at: string;
}
export type MomentDraft = Pick<Moment, "day" | "goal" | "caption">;

export interface MomentReaction {
  moment_id: string;
  user_id: string;
  emoji: string;
}

/** A charm someone has earned. */
export interface Earned {
  user_id: string;
  kind: string;
  earned_at: string;
}

/** My all-time totals, for lists too long to load whole. */
export interface Counts { sent: number; got: number; messages: number }

export interface Snapshot {
  /** null until the database has a place for photos. */
  moments: Moment[] | null;
  momentReactions: MomentReaction[];
  /** null until the database has a place for charms. They still work, but only on this phone. */
  earned: Earned[] | null;
  counts: Counts | null;
  me: Profile | null;
  circle: Circle | null;
  members: Member[];
  goals: Goal[];
  entries: Entry[];
  cheers: Cheer[];
  messages: Message[];
  reactions: Reaction[];
}

/** Everything the app asks of storage. The demo and Supabase each implement it. */
export interface Backend {
  hasSession(): Promise<boolean>;
  sendCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  load(): Promise<Snapshot>;
  saveProfile(p: Omit<Profile, "id">, isNew: boolean): Promise<void>;
  /** Profile photos for the circle, by person. */
  photos(): Promise<Record<string, string>>;
  /** Saves a cropped JPEG as this person's photo, or removes it. */
  savePhoto(jpeg: Blob | null): Promise<{ id: string; url: string | null }>;
  peekCircle(code: string): Promise<string | null>;
  createCircle(c: CircleDraft): Promise<void>;
  joinCircle(code: string): Promise<void>;
  updateCircle(id: string, c: CircleDraft): Promise<void>;
  leaveCircle(): Promise<void>;
  removeMember(id: string): Promise<void>;
  saveEntry(e: Entry): Promise<void>;
  saveGoal(g: Goal, isNew: boolean): Promise<void>;
  sendCheer(c: Cheer, circleId: string): Promise<void>;
  sendMessage(m: Message, circleId: string): Promise<void>;
  setReaction(r: Reaction, circleId: string, on: boolean): Promise<void>;
  addMoment(m: MomentDraft, jpeg: Blob): Promise<Moment>;
  removeMoment(id: string): Promise<void>;
  /** Short-lived private addresses for photos, by file. */
  momentUrls(files: string[]): Promise<Record<string, string>>;
  setMomentReaction(r: MomentReaction, circleId: string, on: boolean): Promise<void>;
  saveEarned(kinds: string[]): Promise<void>;
  /** Lets the circle know that everyone closed this day. The server checks, and tells people once. */
  announceBloom(day: string): Promise<void>;
  /** Lets the circle know about charms I just earned and saved. */
  announceCharms(kinds: string[]): Promise<void>;
  savePush(sub: { endpoint: string; p256dh: string; auth: string }): Promise<void>;
  /** Sends this person a notification now. Returns what went wrong, or nothing if it was sent. */
  testPush(): Promise<string>;
  removePush(endpoint: string): Promise<void>;
  /** Calls back whenever someone in the circle changes something. */
  subscribe(circleId: string, onChange: () => void): () => void;
}
