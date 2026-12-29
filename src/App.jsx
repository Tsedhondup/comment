import { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { db } from "./supabase";
import Feed from "./Feed";

export default function App() {
  const [user, setUser] = useState(null);
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_e, s) =>
      setUser(s?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main>
      <nav>
        <Link to="/" className="logo">
          Comment
        </Link>
        {user ? (
          <span>
            <Link to={`/u/${user.user_metadata.username}`}>My profile</Link>
            <button className="plain" onClick={() => db.auth.signOut()}>
              Sign out
            </button>
          </span>
        ) : (
          <Link to="/auth">Sign in</Link>
        )}
      </nav>
      <Routes>
        <Route path="/" element={<Feed user={user} />} />
        <Route path="/u/:username" element={<Profile user={user} />} />
        <Route path="/auth" element={<Auth />} />
      </Routes>
    </main>
  );
}

function Profile({ user }) {
  const { username } = useParams();
  return <Feed key={username} user={user} username={username} />;
}

function Auth() {
  const [isNew, setNew] = useState(false);
  const [msg, setMsg] = useState("");
  const go = useNavigate();
  async function submit(e) {
    e.preventDefault();
    const { username, email, password } = Object.fromEntries(
      new FormData(e.target),
    );
    const { data, error } = isNew
      ? await db.auth.signUp({
          email,
          password,
          options: { data: { username }, emailRedirectTo: location.origin },
        })
      : await db.auth.signInWithPassword({ email, password });
    if (error)
      setMsg(
        isNew ? `${error.message}. The username may be taken.` : error.message,
      );
    else if (!data.session) setMsg("Check your email to confirm your account.");
    else go("/");
  }
  return (
    <form onSubmit={submit}>
      <h1>{isNew ? "Create your account" : "Sign in"}</h1>
      {isNew && (
        <input
          name="username"
          placeholder="Username (a-z, 0-9, _)"
          pattern="[a-z0-9_]{3,20}"
          required
        />
      )}
      <input name="email" type="email" placeholder="Email" required />
      <input
        name="password"
        type="password"
        placeholder="Password"
        minLength="8"
        required
      />
      <button>{isNew ? "Create account" : "Sign in"}</button>
      <button
        type="button"
        className="plain"
        onClick={() => {
          setNew(!isNew);
          setMsg("");
        }}
      >
        {isNew ? "I already have an account" : "Create an account"}
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
