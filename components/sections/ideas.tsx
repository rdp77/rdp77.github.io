"use client";

import type HCaptcha from "@hcaptcha/react-hcaptcha";
import { Check, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Captcha, useCaptchaOn } from "@/components/captcha";
import { btnPrimary, btnSecondary, EmptyState, field } from "@/components/ui/primitives";
import type { Dict } from "@/lib/i18n/dict";
import { fill } from "@/lib/i18n/format";

type Idea = { id: string; text: string; name: string; up: number; down: number; url?: string };
type Board = { open: Idea[]; covered: Idea[] };
type Dir = 1 | -1 | 0;
const STORE = "ideas:votes";
const MAX = 280;
// Zod is loaded on demand so it stays out of the page bundle.
const loadValidation = () => import("@/lib/validation");

type Text = Readonly<{ t: Dict["creators"]["ideas"]; v: Dict["validation"] }>;
const SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

function IdeaForm({ t, v }: Text) {
  // Error codes from /api/ideas.
  const submitErrors: Record<string, string> = {
    ...t.errors,
    invalid: v.ideaText,
    captcha: v.captcha,
  };
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState("");
  const [captcha, setCaptcha] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [captchaOn, turnCaptchaOn] = useCaptchaOn(formRef);
  const captchaRef = useRef<HCaptcha>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    turnCaptchaOn();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const body = {
      text: text.trim(),
      name: String(fd.get("name") ?? "").trim(),
      website: String(fd.get("website") ?? ""),
      "h-captcha-response": captcha,
    };
    const reject = (message: string) => {
      setError(message);
      setState("idle");
    };
    setError("");
    // Set before the first await, so a second Enter can't send the form twice.
    setState("loading");
    const validation = await loadValidation().catch(() => null);
    if (!validation) return reject(t.errors.send);
    const check = validation.ideaSchema.safeParse({ text: body.text, name: body.name });
    if (!check.success) {
      const code = check.error.issues[0]?.message as keyof typeof v;
      return reject(v[code] ?? v.ideaText);
    }
    if (SITE_KEY && !captcha) return reject(v.captcha);
    const res = await fetch("/api/ideas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    // hCaptcha tokens work once: get a fresh one after every attempt.
    captchaRef.current?.resetCaptcha();
    setCaptcha("");
    if (res?.ok) {
      form.reset();
      setText("");
      setState("done");
      return;
    }
    const code = (await res?.json().catch(() => null))?.error as string | undefined;
    setError(submitErrors[code ?? ""] ?? t.errors.send);
    setState("idle");
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onFocus={() => {
        turnCaptchaOn();
        loadValidation().catch(() => {});
      }}
      noValidate
      className="grid gap-4"
    >
      <div>
        <label htmlFor="idea-text" className="mb-1.5 block text-sm font-medium">
          {t.label}
        </label>
        <textarea
          id="idea-text"
          name="text"
          rows={3}
          maxLength={MAX}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (state === "done") setState("idle");
          }}
          aria-invalid={!!error}
          aria-describedby="idea-count idea-err"
          className={field}
        />
        <p id="idea-count" className="mt-1 text-right font-mono text-xs text-faint">
          {text.length}/{MAX}
        </p>
      </div>
      <div>
        <label htmlFor="idea-name" className="mb-1.5 block text-sm font-medium">
          {t.name} <span className="font-normal text-faint">{t.nameHint}</span>
        </label>
        <input
          id="idea-name"
          name="name"
          maxLength={40}
          autoComplete="nickname"
          className={field}
        />
      </div>
      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="idea-website">Website</label>
        <input id="idea-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {SITE_KEY && (
        <div className="min-h-[78px]">
          {captchaOn && (
            <Captcha
              ref={captchaRef}
              sitekey={SITE_KEY}
              theme="dark"
              onVerify={setCaptcha}
              onExpire={() => setCaptcha("")}
              onError={() => setCaptcha("")}
            />
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={state === "loading"}
          className={`${btnPrimary} disabled:opacity-60`}
        >
          {state === "loading" ? t.sending : t.send}
        </button>
        <p id="idea-err" role="status" aria-live="polite" className="text-sm">
          {error ? (
            <span className="text-bad-fg">{error}</span>
          ) : state === "done" ? (
            <span className="text-ok-fg">{t.done}</span>
          ) : null}
        </p>
      </div>
    </form>
  );
}

const voteBtn =
  "grid min-h-11 min-w-11 place-items-center rounded-sm border border-line text-muted hover:bg-tint hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-fg aria-pressed:bg-inverse-bg aria-pressed:text-inverse-fg disabled:opacity-60";

function Row({
  idea,
  mine,
  busy,
  onVote,
  t,
}: Readonly<{
  idea: Idea;
  mine: Dir;
  busy: boolean;
  onVote: (d: Dir) => void;
  t: Text["t"];
}>) {
  return (
    <li className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={t.up}
          aria-pressed={mine === 1}
          disabled={busy}
          onClick={() => onVote(mine === 1 ? 0 : 1)}
          className={voteBtn}
        >
          <ChevronUp className="size-5" aria-hidden />
        </button>
        <span
          className="w-8 text-center font-mono text-sm"
          title={fill(t.votes, { up: idea.up, down: idea.down })}
        >
          <span className="sr-only">{t.score} </span>
          {idea.up - idea.down}
        </span>
        <button
          type="button"
          aria-label={t.down}
          aria-pressed={mine === -1}
          disabled={busy}
          onClick={() => onVote(mine === -1 ? 0 : -1)}
          className={voteBtn}
        >
          <ChevronDown className="size-5" aria-hidden />
        </button>
      </div>
      <div className="min-w-0">
        <p className="break-words">{idea.text}</p>
        {idea.name && <p className="text-xs text-faint">{fill(t.by, { name: idea.name })}</p>}
      </div>
    </li>
  );
}

export function Ideas({ t, v }: Text) {
  const [board, setBoard] = useState<Board | "loading" | "error" | "unavailable">("loading");
  const [mine, setMine] = useState<Record<string, Dir>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [voteError, setVoteError] = useState("");

  const load = useCallback(() => {
    setBoard("loading");
    fetch("/api/ideas")
      .then(async (r) => {
        if (r.status === 503) return setBoard("unavailable");
        if (!r.ok) throw new Error();
        setBoard((await r.json()) as Board);
      })
      .catch(() => setBoard("error"));
  }, []);

  useEffect(() => {
    load();
    try {
      setMine(JSON.parse(localStorage.getItem(STORE) ?? "{}"));
    } catch {}
  }, [load]);

  async function vote(id: string, dir: Dir) {
    if (typeof board !== "object") return;
    const before = board;
    const prev = mine[id] ?? 0;
    const shift = (i: Idea): Idea => ({
      ...i,
      up: i.up + (dir === 1 ? 1 : 0) - (prev === 1 ? 1 : 0),
      down: i.down + (dir === -1 ? 1 : 0) - (prev === -1 ? 1 : 0),
    });
    const apply = (b: Board, f: (i: Idea) => Idea) => ({
      ...b,
      open: b.open.map((i) => (i.id === id ? f(i) : i)),
    });
    const save = (d: Dir) =>
      setMine((m) => {
        const next = { ...m, [id]: d };
        if (!d) delete next[id];
        localStorage.setItem(STORE, JSON.stringify(next));
        return next;
      });
    setVoteError("");
    setBusy(id);
    setBoard(apply(before, shift));
    save(dir);
    const res = await fetch(`/api/ideas/${encodeURIComponent(id)}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dir }),
    }).catch(() => null);
    setBusy(null);
    if (res?.ok) {
      const r = (await res.json()) as { up: number; down: number; mine: Dir };
      setBoard((b) => (typeof b === "object" ? apply(b, (i) => ({ ...i, ...r })) : b));
      save(r.mine);
      return;
    }
    setBoard(before);
    save(prev);
    const code = (await res?.json().catch(() => null))?.error as string | undefined;
    setVoteError(
      code === "iplimit"
        ? t.voteErrors.network
        : res?.status === 429
          ? t.voteErrors.limit
          : res?.status === 404 || res?.status === 409
            ? t.voteErrors.closed
            : t.voteErrors.save,
    );
  }

  return (
    <section id="ideas" aria-labelledby="ideas-title" className="mt-16 border-t border-line pt-12">
      <h2 id="ideas-title" className="text-2xl font-medium md:text-3xl">
        {t.title}
      </h2>
      <p className="mt-2 mb-8 max-w-xl text-muted">{t.intro}</p>
      <IdeaForm t={t} v={v} />

      <div className="mt-10" aria-live="polite" aria-busy={board === "loading"}>
        {board === "loading" ? (
          <ul aria-hidden className="grid gap-3">
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-14 animate-pulse bg-tint" />
            ))}
          </ul>
        ) : board === "unavailable" ? (
          <EmptyState>{t.errors.unavailable}</EmptyState>
        ) : board === "error" ? (
          <div className="flex flex-wrap items-center gap-3 border border-line p-4 text-sm">
            <span>{t.loadError}</span>
            <button
              type="button"
              onClick={load}
              className={btnSecondary}
            >
              {t.retry}
            </button>
          </div>
        ) : (
          <>
            {voteError && (
              <p role="alert" className="mb-3 text-sm text-bad-fg">
                {voteError}
              </p>
            )}
            {board.open.length ? (
              <ul className="border-y border-line">
                {[...board.open]
                  .sort((a, b) => b.up - b.down - (a.up - a.down))
                  .map((i) => (
                    <Row
                      key={i.id}
                      idea={i}
                      mine={mine[i.id] ?? 0}
                      busy={busy === i.id}
                      onVote={(d) => vote(i.id, d)}
                      t={t}
                    />
                  ))}
              </ul>
            ) : (
              <EmptyState>{t.empty}</EmptyState>
            )}
            {board.covered.length > 0 && (
              <div className="mt-10">
                <h3 className="mb-3 text-lg font-medium">{t.coveredTitle}</h3>
                <ul className="border-y border-line">
                  {board.covered.map((i) => (
                    <li
                      key={i.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-3 last:border-b-0"
                    >
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-ok-fg">
                        <Check className="size-4" aria-hidden /> {t.covered}
                      </span>
                      <span className="min-w-0 flex-1 break-words">{i.text}</span>
                      {i.url && (
                        <a
                          href={i.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium underline underline-offset-4"
                        >
                          {t.watch} <ExternalLink className="size-3.5" aria-hidden />
                          <span className="sr-only">{t.newTab}</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
