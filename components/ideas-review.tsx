"use client";

import { useCallback, useEffect, useState } from "react";
import { btnPrimary, EmptyState, field, Section } from "@/components/ui/primitives";

type Idea = { id: string; text: string; name: string; up: number; down: number; url?: string };
type Lists = { pending: Idea[]; approved: Idea[]; covered: Idea[] };
type Action = "approve" | "delete" | "cover" | "reopen";
const STORE = "ideas:admin";

const ERRORS: Record<string, string> = {
  badurl: "URL must start with https://",
  badstate: "That idea changed state. Refresh the list.",
  notfound: "That idea no longer exists.",
};
const btn =
  "min-h-11 border border-fg px-3 text-sm font-medium hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60";

function Item({
  idea,
  actions,
  onAct,
}: Readonly<{
  idea: Idea;
  actions: Action[];
  onAct: (id: string, a: Action, url?: string) => Promise<string | null>;
}>) {
  const [covering, setCovering] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (a: Action, u?: string) => {
    if (a === "delete" && !confirm("Delete this idea?")) return;
    setBusy(true);
    setError((await onAct(idea.id, a, u)) ?? "");
    setBusy(false);
  };
  const label: Record<Action, string> = {
    approve: "Approve",
    delete: "Delete",
    cover: "Mark covered",
    reopen: "Reopen",
  };
  return (
    <li className="grid gap-2 border-b border-line py-4 last:border-b-0">
      <p className="break-words">{idea.text}</p>
      <p className="font-mono text-xs text-faint">
        {idea.name || "Anonymous"} · {idea.up} up · {idea.down} down
        {idea.url && (
          <>
            {" · "}
            <a href={idea.url} className="underline" target="_blank" rel="noopener noreferrer">
              {idea.url}
            </a>
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <button
            key={a}
            type="button"
            disabled={busy}
            className={btn}
            onClick={() => (a === "cover" ? setCovering((c) => !c) : run(a))}
          >
            {label[a]}
          </button>
        ))}
      </div>
      {covering && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run("cover", url.trim() || undefined);
          }}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor={`url-${idea.id}`} className="mb-1 block text-sm">
              Link to the video or post (optional)
            </label>
            <input
              id={`url-${idea.id}`}
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://"
              className={field}
            />
          </div>
          <button type="submit" disabled={busy} className={btn}>
            Save
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-bad-fg">
          {error}
        </p>
      )}
    </li>
  );
}

export function Review() {
  const [key, setKey] = useState<string | null>(null);
  const [lists, setLists] = useState<Lists | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (k: string) => {
    const res = await fetch("/api/ideas/admin", {
      headers: { Authorization: `Bearer ${k}` },
    }).catch(() => null);
    if (res?.ok) {
      sessionStorage.setItem(STORE, k);
      setKey(k);
      setLists((await res.json()) as Lists);
      setError("");
      return;
    }
    sessionStorage.removeItem(STORE);
    setKey(null);
    setError(
      res?.status === 401
        ? "Wrong key."
        : res?.status === 404
          ? "Review is off (IDEAS_ADMIN_KEY not set)."
          : "Could not load ideas. Try again.",
    );
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(STORE);
    if (saved) load(saved);
  }, [load]);

  async function act(id: string, action: Action, url?: string) {
    if (!key) return null;
    const res = await fetch("/api/ideas/admin", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, url }),
    }).catch(() => null);
    if (res?.ok) {
      await load(key);
      return null;
    }
    const code = (await res?.json().catch(() => null))?.error as string | undefined;
    return ERRORS[code ?? ""] ?? "Request failed. Try again.";
  }

  if (!key || !lists)
    return (
      <Section h1 id="review" title="Review ideas">
        <form
          className="grid max-w-sm gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            load(String(new FormData(e.currentTarget).get("key") ?? ""));
          }}
        >
          <label htmlFor="admin-key" className="text-sm font-medium">
            Admin key
          </label>
          <input
            id="admin-key"
            name="key"
            type="password"
            autoComplete="current-password"
            required
            className={field}
          />
          <button type="submit" className={`${btnPrimary} min-h-11 justify-self-start`}>
            Unlock
          </button>
          <p role="status" aria-live="polite" className="text-sm text-bad-fg">
            {error}
          </p>
        </form>
      </Section>
    );

  const groups: [string, Idea[], Action[]][] = [
    ["Pending", lists.pending, ["approve", "delete"]],
    ["Open", lists.approved, ["cover", "delete"]],
    ["Covered", lists.covered, ["reopen", "delete"]],
  ];
  return (
    <Section h1 id="review" title="Review ideas">
      <button type="button" className={`${btn} mb-8`} onClick={() => load(key)}>
        Refresh
      </button>
      {groups.map(([title, items, actions]) => (
        <section key={title} aria-labelledby={`g-${title}`} className="mb-12">
          <h2 id={`g-${title}`} className="mb-3 text-xl font-medium">
            {title} ({items.length})
          </h2>
          {items.length ? (
            <ul className="border-y border-line">
              {items.map((i) => (
                <Item key={i.id} idea={i} actions={actions} onAct={act} />
              ))}
            </ul>
          ) : (
            <EmptyState>Nothing here.</EmptyState>
          )}
        </section>
      ))}
    </Section>
  );
}
