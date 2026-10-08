"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { TopicReviewView } from "@/lib/types";

const post = async (courseSlug: string, topicSlug: string, payload: unknown) => {
  const res = await fetch(`/api/topics/${courseSlug}/${topicSlug}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "That didn't work.");
  return data;
};

const Stars = ({ value }: { value: number }) => (
  <span className="text-warn" title={`${value} out of 5`}>
    <span aria-hidden="true">{"★".repeat(value)}{"☆".repeat(5 - value)}</span>
    <span className="sr-only">{value} out of 5</span>
  </span>
);

/** "This helped" at the top of a lesson: one per learner, toggles, shows the count. */
export function TopicLike({
  courseSlug,
  topicSlug,
  likes: initialLikes,
  liked: initialLiked,
  signedIn,
}: {
  courseSlug: string;
  topicSlug: string;
  likes: number;
  liked: boolean;
  signedIn: boolean;
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(initialLiked);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1)); // optimistic; the server's count replaces it below
    try {
      const data = await post(courseSlug, topicSlug, { action: "like", liked: next });
      setLikes(data.likes);
    } catch {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    } finally {
      setBusy(false);
    }
  };

  if (!signedIn)
    return (
      <span className="text-sm text-ink-faint">
        {likes > 0 && `${likes} found this helpful · `}
        <Link href="/login" className="underline">
          Sign in
        </Link>{" "}
        to react
      </span>
    );

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm transition-colors ${
        liked ? "border-accent bg-accent-soft text-accent" : "text-ink-soft hover:border-border-strong hover:text-ink"
      }`}
    >
      <span aria-hidden="true">{liked ? "♥" : "♡"}</span>
      <span>{liked ? "Helpful" : "This helped"}</span>
      {likes > 0 && <span className="text-xs text-ink-faint">{likes}</span>}
    </button>
  );
}

/** Reviews at the end of a lesson: each one shows its author's name. */
export function TopicReviews({
  courseSlug,
  topicSlug,
  reviews: initial,
  averageRating,
  signedIn,
}: {
  courseSlug: string;
  topicSlug: string;
  reviews: TopicReviewView[];
  averageRating: number | null;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initial);
  const mine = reviews.find((r) => r.mine);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(mine?.body ?? "");
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await post(courseSlug, topicSlug, { action: "review", body: text, rating: rating || null });
      const next: TopicReviewView = {
        id: data.id,
        author: data.author,
        mine: true,
        rating: data.rating ?? null,
        body: data.body,
        createdAt: data.createdAt,
        edited: !!mine,
      };
      setReviews([next, ...reviews.filter((r) => !r.mine)]);
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete your review?")) return;
    setBusy(true);
    try {
      await post(courseSlug, topicSlug, { action: "delete-review" });
      setReviews(reviews.filter((r) => !r.mine));
      setText("");
      setRating(0);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-12 border-t pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">
          Reviews{reviews.length > 0 && ` (${reviews.length})`}
        </h2>
        {averageRating !== null && (
          <p className="text-sm text-ink-soft">
            <Stars value={Math.round(averageRating)} /> <span className="text-ink-faint">{averageRating.toFixed(1)} average</span>
          </p>
        )}
      </div>

      {signedIn ? (
        open ? (
          <form onSubmit={save} className="mt-4 rounded-card border bg-surface p-4">
            <fieldset>
              <legend className="text-sm font-medium">How was this lesson?</legend>
              {/* The input covers its star, so clicks, taps and the keyboard all hit the real radio. */}
              <div className="mt-1.5 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="relative block cursor-pointer text-2xl leading-none">
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      checked={rating === n}
                      onChange={() => setRating(n)}
                      className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span aria-hidden="true" className={`${n <= rating ? "text-warn" : "text-ink-faint"} rounded peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent`}>
                      ★
                    </span>
                    <span className="sr-only">
                      {n} star{n > 1 ? "s" : ""}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label htmlFor="review-body" className="mt-3 block text-sm font-medium">
              Your review
            </label>
            <textarea
              id="review-body"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              maxLength={2000}
              required
              placeholder="What clicked, what was confusing, what would have helped?"
              className="mt-1 w-full rounded-md border bg-surface px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-ink-faint">Shown publicly with your name.</p>

            {error && (
              <p role="alert" className="mt-2 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
                {error}
              </p>
            )}

            <div className="mt-3 flex items-center gap-2">
              <button type="submit" disabled={busy} className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
                {busy ? "Saving…" : mine ? "Update review" : "Post review"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border px-3 py-1.5 text-sm">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setText(mine?.body ?? "");
                setRating(mine?.rating ?? 0);
                setOpen(true);
              }}
              className="rounded-md border px-3.5 py-1.5 text-sm font-medium hover:border-border-strong"
            >
              {mine ? "Edit your review" : "Write a review"}
            </button>
            {mine && (
              <button type="button" onClick={remove} disabled={busy} className="text-sm text-ink-faint hover:text-bad">
                Delete
              </button>
            )}
            {!mine && <span className="text-sm text-ink-faint">Tell other learners how this lesson went.</span>}
          </div>
        )
      ) : (
        <p className="mt-4 text-sm text-ink-soft">
          <Link href="/login" className="text-accent underline">
            Sign in
          </Link>{" "}
          to leave a review.
        </p>
      )}

      {reviews.length > 0 && (
        <ul className="mt-5 space-y-4">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-card border bg-surface px-4 py-3">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-medium">{r.author}</span>
                {r.mine && <span className="rounded bg-accent-soft px-1.5 py-0.5 text-xs text-accent">you</span>}
                {r.rating !== null && <Stars value={r.rating} />}
                <time className="ml-auto text-xs text-ink-faint" dateTime={r.createdAt}>
                  {new Date(r.createdAt).toLocaleDateString("en-CA")}
                  {r.edited && " · edited"}
                </time>
              </div>
              <p className="mt-1.5 text-sm whitespace-pre-wrap text-ink-soft">{r.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
