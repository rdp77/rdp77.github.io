import { profile } from "@/lib/profile";

/** Cycles through profile.roles. Screen readers and reduced motion get the full static text. */
export function RoleSwap() {
  return (
    <>
      <span className="sr-only motion-reduce:not-sr-only">{profile.role}</span>
      <span aria-hidden className="role-swap inline-grid overflow-hidden motion-reduce:hidden">
        {profile.roles.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </span>
    </>
  );
}
