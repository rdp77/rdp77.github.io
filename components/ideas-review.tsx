"use client";

import { ArrowRight, CircleAlert, Eye, EyeOff, Lock } from "lucide-react";
import { Tabs } from "radix-ui";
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
  status,
  onAct,
}: Readonly<{
  idea: Idea;
  actions: Action[];
  status?: string;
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
        {status && (
          <span className="mr-2 rounded-full border border-line px-2 py-0.5 text-fg">{status}</span>
        )}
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

function Unlock({
  checking,
  error,
  onSubmit,
}: Readonly<{ checking: boolean; error: string; onSubmit: (key: string) => void }>) {
  const [show, setShow] = useState(false);
  return (
    <div className="mx-auto grid min-h-[80vh] w-full max-w-[1200px] place-items-center px-6 py-20">
      <form
        className="w-full max-w-md border border-line bg-bg p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(String(new FormData(e.currentTarget).get("key") ?? ""));
        }}
      >
        <span className="grid size-11 place-items-center bg-tint" aria-hidden>
          <Lock className="size-5" />
        </span>
        <p className="mt-6 font-mono text-xs text-faint">/creators/review</p>
        <h1 className="h2 mt-1 text-3xl">Review ideas</h1>
        <p className="mt-2 text-sm text-muted">
          Enter the admin key to approve, cover or delete ideas from viewers.
        </p>

        <label htmlFor="admin-key" className="mt-8 mb-1.5 block text-sm font-medium">
          Admin key
        </label>
        <div className="relative">
          <input
            id="admin-key"
            name="key"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            spellCheck={false}
            required
            aria-invalid={!!error}
            aria-describedby={error ? "admin-err" : "admin-hint"}
            className={`${field} min-h-11 pr-12 font-mono`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide key" : "Show key"}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            {show ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </button>
        </div>

        {error ? (
          <p
            id="admin-err"
            role="alert"
            className="mt-2 flex items-center gap-1.5 text-sm text-bad-fg"
          >
            <CircleAlert className="size-4 shrink-0" aria-hidden /> {error}
          </p>
        ) : (
          <p id="admin-hint" className="mt-2 text-xs text-faint">
            Kept in this tab only and cleared when you close it.
          </p>
        )}

        <button
          type="submit"
          disabled={checking}
          className={`${btnPrimary} mt-6 min-h-11 w-full justify-center disabled:opacity-60`}
        >
          {checking ? "Checking..." : "Unlock"}
          {!checking && <ArrowRight className="size-4" aria-hidden />}
        </button>
      </form>
    </div>
  );
}

export function Review() {
  const [key, setKey] = useState<string | null>(null);
  const [lists, setLists] = useState<Lists | null>(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const load = useCallback(async (k: string) => {
    setChecking(true);
    const res = await fetch("/api/ideas/admin", {
      headers: { Authorization: `Bearer ${k}` },
    }).catch(() => null);
    setChecking(false);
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
        ? "Wrong key. Check it and try again."
        : res?.status === 404
          ? "Review is off: IDEAS_ADMIN_KEY is not set."
          : "Could not reach the server. Try again.",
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

  function lock() {
    sessionStorage.removeItem(STORE);
    setKey(null);
    setLists(null);
    setError("");
  }

  if (!key || !lists) return <Unlock checking={checking} error={error} onSubmit={load} />;

  const byStatus: [string, Idea[], Action[]][] = [
    ["Pending", lists.pending, ["approve", "delete"]],
    ["Open", lists.approved, ["cover", "delete"]],
    ["Covered", lists.covered, ["reopen", "delete"]],
  ];
  // "All" keeps the same order (pending first) and labels each row with its status.
  const all = byStatus.flatMap(([status, items, actions]) =>
    items.map((idea) => ({ idea, actions, status })),
  );
  const EMPTY: Record<string, string> = {
    All: "No ideas yet.",
    Pending: "No ideas waiting for review.",
    Open: "No approved ideas yet.",
    Covered: "Nothing marked covered yet.",
  };
  return (
    <Section h1 id="review" title="Review ideas">
      <Tabs.Root defaultValue={lists.pending.length ? "Pending" : "All"}>
        <div className="flex flex-wrap items-end gap-3 border-b border-line">
          <Tabs.List aria-label="Idea status" className="mr-auto flex overflow-x-auto">
            {[["All", all] as const, ...byStatus].map(([title, items]) => (
              <Tabs.Trigger
                key={title}
                value={title}
                className="-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-4 text-sm font-medium whitespace-nowrap text-muted outline-none hover:text-fg focus-visible:bg-tint data-[state=active]:border-violet data-[state=active]:text-fg"
              >
                {title}
                <span className="rounded-full bg-tint px-2 font-mono text-xs">{items.length}</span>
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <div className="flex gap-2 pb-2">
            <button type="button" className={btn} disabled={checking} onClick={() => load(key)}>
              {checking ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              className={`${btn} inline-flex items-center gap-2`}
              onClick={lock}
            >
              <Lock className="size-4" aria-hidden /> Lock
            </button>
          </div>
        </div>
        <Tabs.Content value="All" className="pt-6 outline-none">
          {all.length ? (
            <ul className="border-y border-line">
              {all.map(({ idea, actions, status }) => (
                <Item key={idea.id} idea={idea} actions={actions} status={status} onAct={act} />
              ))}
            </ul>
          ) : (
            <EmptyState>{EMPTY.All}</EmptyState>
          )}
        </Tabs.Content>
        {byStatus.map(([title, items, actions]) => (
          <Tabs.Content key={title} value={title} className="pt-6 outline-none">
            {items.length ? (
              <ul className="border-y border-line">
                {items.map((i) => (
                  <Item key={i.id} idea={i} actions={actions} onAct={act} />
                ))}
              </ul>
            ) : (
              <EmptyState>{EMPTY[title]}</EmptyState>
            )}
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </Section>
  );
}
