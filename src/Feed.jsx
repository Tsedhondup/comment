import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "./supabase";

const PLATFORMS = [
  "X",
  "Instagram",
  "TikTok",
  "YouTube",
  "Facebook",
  "Reddit",
  "LinkedIn",
  "Other",
];

export default function Feed({ user, username }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const go = useNavigate();

  async function load() {
    let q = db
      .from("comments")
      .select(
        `*, author:profiles!owner${username ? "!inner" : ""}(username), likes(user_id), replies(id, body, created_at, profiles(username))`,
      )
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "replies" })
      .limit(50);
    if (username) q = q.eq("author.username", username);
    const { data, error } = await q;
    if (error) setError(error.message);
    else setItems(data);
  }
  useEffect(() => {
    load();
  }, []);

  async function run(query) {
    if (!user) {
      go("/auth");
      return false;
    }
    const { error } = await query();
    setError(
      !error
        ? ""
        : error.code === "23505"
          ? "That comment has already been claimed."
          : error.message,
    );
    await load();
    return !error;
  }

  async function claim(e) {
    e.preventDefault();
    const form = e.target;
    const row = Object.fromEntries(new FormData(form));
    row.body = row.body.trim();
    if (await run(() => db.from("comments").insert(row))) form.reset();
  }

  async function reply(e, comment_id) {
    e.preventDefault();
    const form = e.target;
    const body = form.body.value.trim();
    if (
      body &&
      (await run(() => db.from("replies").insert({ comment_id, body })))
    )
      form.reset();
  }

  return (
    <>
      <h1>{username ? `@${username}` : "Own what you said."}</h1>
      {user && (!username || username === user.user_metadata.username) && (
        <form onSubmit={claim}>
          <textarea
            name="body"
            placeholder="Paste a comment you wrote"
            maxLength="1000"
            required
          />
          <select name="platform">
            {PLATFORMS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <input
            name="post_title"
            placeholder="Title of the post or video"
            maxLength="200"
            required
          />
          <input
            name="source_url"
            type="url"
            placeholder="Link to the original comment or post"
            required
          />
          <button>Claim comment</button>
        </form>
      )}
      <p role="alert">{error}</p>
      {!items ? (
        <p>Loading…</p>
      ) : (
        !items.length && <p>No comments claimed yet.</p>
      )}
      {items?.map((c) => {
        const liked = c.likes.some((l) => l.user_id === user?.id);
        return (
          <article key={c.id}>
            <blockquote>{c.body}</blockquote>
            <p>
              <Link to={`/u/${c.author.username}`}>@{c.author.username}</Link>{" "}
              on{" "}
              <a href={c.source_url} target="_blank" rel="noreferrer">
                {c.platform}
                {c.post_title && `: ${c.post_title}`}
              </a>
            </p>
            <button
              aria-pressed={liked}
              onClick={() =>
                run(() =>
                  liked
                    ? db
                        .from("likes")
                        .delete()
                        .match({ comment_id: c.id, user_id: user.id })
                    : db.from("likes").insert({ comment_id: c.id }),
                )
              }
            >
              {liked ? "Liked" : "Like"} {c.likes.length}
            </button>
            {c.owner === user?.id && (
              <button
                className="plain"
                onClick={() =>
                  run(() => db.from("comments").delete().eq("id", c.id))
                }
              >
                Remove
              </button>
            )}
            <ul>
              {c.replies.map((r) => (
                <li key={r.id}>
                  <b>@{r.profiles.username}</b> {r.body}
                </li>
              ))}
            </ul>
            <form className="reply" onSubmit={(e) => reply(e, c.id)}>
              <input
                name="body"
                placeholder="Write a reply"
                maxLength="500"
                aria-label="Reply"
              />
              <button>Reply</button>
            </form>
          </article>
        );
      })}
    </>
  );
}
