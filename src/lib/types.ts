/**
 * The API's response shapes, exactly as the backend sends them. The backend lives in its own
 * repository, so this is a copy: when an endpoint changes shape there, change it here too.
 */

export type Role = "USER" | "ADMIN";
export type CourseKind = "SQL" | "LINUX";
export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

// ---- accounts and ranks -----------------------------------------------------------------------

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

/** One rung of the fighter-rank ladder, as GET /api/ranks serves it from the rank_tiers table. */
export interface RankTier {
  /** Position on the ladder, 1 (lowest) upwards: also the power the UI animates with. */
  tier: number;
  key: string;
  rank: string;
  /** Lowest XP level that unlocks this tier. */
  minLevel: number;
  character: string;
  epithet: string;
  image: string;
  /** Colour identity: primary, deep and glow. */
  colorA: string;
  colorB: string;
  glow: string;
  /** Why this fighter stands at this rank. */
  about: string;
}

/** GET /api/ranks: the ladder, and the XP both courses can award in total (no hints, no revealed solutions). */
export interface RankLadder {
  tiers: RankTier[];
  totalXp: number;
}

// ---- lessons, exercises and checks ------------------------------------------------------------

export interface CodeBlock {
  index: number;
  language: "sql" | "bash" | "other";
  code: string;
  /** Syntax-highlighted HTML, so the client doesn't have to ship highlight.js. */
  html: string;
  /** "sql run" / "bash run" fences are meant to be executed from the lesson. */
  runnable: boolean;
}

export interface CheckResult {
  label: string;
  pass: boolean;
  message?: string;
}

export interface ExerciseView {
  slug: string;
  title: string;
  kind: CourseKind;
  isChallenge: boolean;
  story: string;
  prompt: string;
  /** Prompt and story rendered from inline markdown (bold, code, links). */
  promptHtml: string;
  storyHtml: string;
  difficulty: Difficulty;
  xp: number;
  hintCount: number;
  starterCode: string;
  datasetSlug: string | null;
  /** Tables this exercise actually works with, so they can be shown before the question is read. */
  tables: string[];
  /** Earlier topics this one also drills; empty for the focused half of a topic's set. */
  mixes: { slug: string; title: string }[];
  topicSlug: string;
  topicTitle: string;
  courseSlug: string;
  position: number;
  progress: {
    status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
    attempts: number;
    hintsUsed: number;
    solutionRevealed: boolean;
    xpEarned: number;
    lastCode: string | null;
  };
  /** Only present once the learner has completed it or revealed it. */
  solution?: string;
  explanation?: string;
  explanationHtml?: string;
}

export interface TopicReviewView {
  id: string;
  author: string;
  /** The signed-in learner's own review, which they can edit or delete. */
  mine: boolean;
  rating: number | null;
  body: string;
  createdAt: string;
  edited: boolean;
}

export interface TopicView {
  slug: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  content: string;
  /** The lesson rendered to HTML, with its code fences lifted out for the interactive blocks. */
  contentHtml: string;
  codeBlocks: CodeBlock[];
  courseSlug: string;
  courseTitle: string;
  courseKind: CourseKind;
  moduleSlug: string;
  moduleTitle: string;
  datasetSlug: string | null;
  prerequisites: { slug: string; title: string; completed: boolean }[];
  exercises: ExerciseView[];
  lessonRead: boolean;
  completed: boolean;
  next: { courseSlug: string; topicSlug: string; title: string } | null;
  previous: { courseSlug: string; topicSlug: string; title: string } | null;
  likes: number;
  likedByMe: boolean;
  reviews: TopicReviewView[];
  averageRating: number | null;
}

// ---- SQL sandbox and datasets ------------------------------------------------------------------

export type Cell = string | null;
export type TypeCategory = "number" | "text" | "boolean" | "date" | "json" | "other";

export interface Column {
  name: string;
  type: TypeCategory;
}

export interface ResultSet {
  command: string;
  columns: Column[];
  rows: Cell[][];
  rowCount: number;
  truncated: boolean;
}

export type RunStatus = "ok" | "error" | "timeout" | "unsafe";

export interface RunResult {
  status: RunStatus;
  results: ResultSet[];
  message?: string;
  hint?: string;
  position?: { line: number; col: number };
  notices: string[];
}

export interface TableColumn {
  name: string;
  type: string;
  nullable: boolean;
  key?: "PK" | "FK";
  references?: string;
}

export interface DatasetTable {
  name: string;
  rowCount: number;
  columns: TableColumn[];
}

export interface DatasetSchema {
  slug: string;
  name: string;
  description: string;
  tables: DatasetTable[];
  /** table → column names, for the editor's completion. */
  completion: Record<string, string[]>;
}

// ---- progress ------------------------------------------------------------------------------------

export interface TopicProgressView {
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  moduleSlug: string;
  moduleTitle: string;
  exercises: number;
  completed: number;
  attempted: number;
  accuracy: number | null;
  lessonRead: boolean;
  completedAt: string | null;
  lastActivityAt: string | null;
  /** Prerequisite topics that are not finished yet; empty means the topic is open. */
  locked: string[];
}

export interface CourseProgressView {
  slug: string;
  kind: CourseKind;
  title: string;
  description: string;
  topics: TopicProgressView[];
  modules: { slug: string; title: string; description: string; topics: string[] }[];
  totals: { topics: number; topicsCompleted: number; exercises: number; exercisesCompleted: number; xp: number };
  /** The one obvious next thing to do. */
  next: { topicSlug: string; reason: "continue" | "next" | "review" | "done" } | null;
  strong: string[];
  needsPractice: string[];
}

export interface Overview {
  courses: CourseProgressView[];
  xp: number;
  level: number;
  xpInto: number;
  xpForNext: number;
  streak: { current: number; longest: number };
  achievements: { slug: string; title: string; description: string; earnedAt: string | null }[];
  waiting: number;
  /** How many SQL datasets the playground offers. */
  datasets: number;
}

export interface ReviewItem {
  exerciseSlug: string;
  title: string;
  topicSlug: string;
  topicTitle: string;
  courseSlug: string;
  kind: CourseKind;
  isChallenge: boolean;
  /** Ready-made link to the right tab (practice or challenge) with the exercise selected. */
  href: string;
  reason: "unsolved" | "struggled" | "revealed";
  attempts: number;
  hintsUsed: number;
}

// ---- the learner's analytics ------------------------------------------------------------------

export interface LearnerDay {
  day: string;
  solved: number;
  attempts: number;
}

export interface LearnerCourse {
  slug: string;
  title: string;
  exercises: number;
  completed: number;
  pct: number;
  topics: number;
  topicsCompleted: number;
  attempts: number;
  correct: number;
  accuracy: number | null;
  remaining: number;
  /** Weeks left at the current pace — only when the pace is real and the answer is within a year. */
  weeksLeft: number | null;
}

export interface LearnerAnalytics {
  /** Last 56 days, oldest first — the practice calendar. */
  days: LearnerDay[];
  totals: {
    attempts: number;
    correct: number;
    accuracy: number | null;
    completed: number;
    firstTry: number;
    firstTryRate: number | null;
    hintsUsed: number;
    solutionsRevealed: number;
    minutes: number;
    minutesPerExercise: number | null;
    activeDays: number;
  };
  pace: { last7: number; last28: number; perWeek: number; bestDay: LearnerDay | null };
  courses: LearnerCourse[];
}

// ---- leaderboard --------------------------------------------------------------------------------

export type LeaderboardSort = "xp" | "solved" | "streak";

export interface LeaderboardRow {
  rank: number;
  userId: string;
  name: string;
  xp: number;
  level: number;
  solved: number;
  sqlSolved: number;
  linuxSolved: number;
  streak: number;
  badges: number;
  /** The signed-in learner's own row. */
  me: boolean;
}

export interface Leaderboard {
  sort: LeaderboardSort;
  rows: LeaderboardRow[];
  /** Everyone listed, so a learner outside the visible top knows how many are ahead. */
  total: number;
  /** The viewer's row even when it falls outside the visible top; null when they opted out. */
  you: LeaderboardRow | null;
}

// ---- platform analytics (admin) ---------------------------------------------------------------

export interface DayPoint {
  day: string;
  activeUsers: number;
  attempts: number;
  signups: number;
}

/** How many learners got through one topic. */
export interface TopicCompletion {
  courseSlug: string;
  courseTitle: string;
  moduleSlug: string;
  moduleTitle: string;
  slug: string;
  title: string;
  exercises: number;
  /** Learners who opened or attempted it, and learners who finished every exercise in it. */
  started: number;
  completed: number;
  /** completed ÷ started, and completed ÷ every learner on the platform. */
  rate: number;
  shareOfAll: number;
}

export interface CourseCompletion {
  slug: string;
  title: string;
  exercises: number;
  topics: number;
  /** Learners who have completed at least one exercise in this course. */
  learners: number;
  exercisesCompleted: number;
  topicsCompleted: number;
  /** Mean completion across those learners, as a percentage of the course. */
  avgExercisePct: number;
  avgTopicPct: number;
  /** Learners at 100% of the course. */
  finished: number;
  /** How those learners are spread across the course, for the stacked bar. */
  buckets: { label: string; count: number }[];
}

export interface Analytics {
  generatedAt: string;
  learners: { total: number; admins: number; newToday: number; new7: number; new30: number };
  active: { today: number; last7: number; last30: number; everPractised: number };
  activity: DayPoint[];
  work: {
    attempts: number;
    correct: number;
    successRate: number | null;
    exercisesCompleted: number;
    topicsCompleted: number;
    lessonsRead: number;
    xpAwarded: number;
    hintsUsed: number;
    solutionsRevealed: number;
  };
  practice: { queries: number; queryErrors: number; labCommands: number; openLabs: number; avgQueryMs: number };
  courses: CourseCompletion[];
  topicCompletion: TopicCompletion[];
  funnel: { label: string; count: number }[];
  streaks: { active: number; atLeast3: number; atLeast7: number; longest: number };
  feedback: {
    likes: number;
    reviews: number;
    averageRating: number | null;
    topLiked: { slug: string; courseSlug: string; title: string; likes: number }[];
    lowestRated: { slug: string; courseSlug: string; title: string; rating: number; reviews: number }[];
    recent: { id: string; author: string; topic: string; courseSlug: string; topicSlug: string; rating: number | null; body: string; createdAt: string }[];
  };
}

// ---- production incidents ---------------------------------------------------------------------

export type IncidentStatus = "INVESTIGATING" | "RESOLVED" | "GAVE_UP";
export type MetricStatus = "ok" | "warn" | "bad";

/** GET /api/incidents: one row of the queue, with the learner's latest run of it. */
export interface IncidentSummary {
  code: string;
  title: string;
  level: number;
  severity: string;
  usersAffected: number;
  startsAt: string;
  run: { status: IncidentStatus; startedAt: string; resolvedAt: string | null; score: number | null } | null;
  bestScore: number | null;
  /** Finished runs, resolved or given up. */
  attempts: number;
}

export interface IncidentHint {
  level: number;
  kind: "concept" | "direction" | "command";
  text: string;
}

/** The learner's investigation: what the monitoring shows now, and what they changed. */
export interface IncidentRunView {
  id: string;
  status: IncidentStatus;
  startedAt: string;
  resolvedAt: string | null;
  /** Milliseconds to add to the real clock for the incident's story clock. */
  clock: number;
  commands: number;
  queries: number;
  alerts: string[];
  metrics: { label: string; value: string; status: MetricStatus }[];
  /** SQL that changed the production database, in order. */
  changes: string[];
  /** The hints asked for so far, and how many are left. */
  hints: IncidentHint[];
  hintsLeft: number;
  wrongDiagnoses: number;
  diagnosis: string | null;
  score: number | null;
}

export interface IncidentQuestion {
  question: string;
  options: { id: string; text: string }[];
}

/** The post-incident report of a finished run: the scenario's facts and the run as it happened. */
export interface IncidentReport {
  runId: string;
  code: string;
  title: string;
  outcome: "resolved" | "gave-up";
  finishedAt: string | null;
  minutes: number | null;
  score: number;
  scoreDetail: {
    total: number;
    parts: { label: string; points: number; max: number; note: string }[];
    penalties: { label: string; points: number; note: string }[];
  } | null;
  stats: { commands: number; queries: number; hints: number; wrongDiagnoses: number; changes: number };
  summary: string;
  impact: string;
  /** "story" entries happened before the page; the rest is what the learner did, in story time. */
  timeline: { at: string; text: string; kind: string; tags?: string[] }[];
  rootCause: string;
  contributingFactors: string[];
  detection: string;
  evidence: string[];
  falseLeads: string[];
  resolution: { yourDiagnosis: string | null; yourChanges: { kind: string; text: string }[]; fix: string; wrongFixes: string[] };
  verification: string[];
  prevention: string[];
  yourPrevention: string | null;
  monitoring: string[];
  noticeEarlier: string[];
  commands: string[];
  queries: string[];
}

/** GET /api/incidents/:code: the alert and briefing, never the answer before the run is finished. */
export interface IncidentView {
  code: string;
  title: string;
  level: number;
  severity: string;
  usersAffected: number;
  startsAt: string;
  alert: string;
  architecture: string;
  briefing: { impact: string; symptoms: string[]; tools: string[]; hosts: { name: string; role: string }[]; database: string };
  diagnosis: IncidentQuestion & { prevention?: IncidentQuestion };
  run: IncidentRunView | null;
  report: IncidentReport | null;
}

/** GET /api/incidents/history: the learner's finished runs, newest first. */
export interface IncidentHistoryRow {
  runId: string;
  code: string;
  title: string;
  level: number;
  severity: string;
  outcome: "resolved" | "gave-up";
  score: number | null;
  startedAt: string;
  minutes: number | null;
  commands: number;
  queries: number;
  hints: number;
}

/** POST /api/incidents/:code/resolve */
export type IncidentResolution =
  | { resolved: true; incident: IncidentView }
  | { resolved: false; reason: "not-recovered" | "wrong-cause"; message: string };
