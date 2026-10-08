import type { Overview, RankLadder, SessionUser } from "@/lib/types";
import { api } from "./api";

/** Who is signed in, from the API. Cached per request, so every component can ask. */
export const currentUser = async (): Promise<SessionUser | null> => (await api<{ user: SessionUser | null }>("/api/auth/me")).user;

/** Both courses with this learner's progress, XP, streak and badges. */
export const overview = () => api<Overview>("/api/courses");

/** The fighter-rank ladder from the database, lowest tier first, with the XP the courses hold in total. */
export const rankLadder = () => api<RankLadder>("/api/ranks");

/** Just the ladder's tiers. */
export const rankTiers = async () => (await rankLadder()).tiers;
