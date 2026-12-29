"use client";

export function SignOut() {
  const signOut = async () => {
    const res = await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the client cache
    if (res?.ok) window.location.assign("/admin/login");
    else window.alert("Couldn't sign out. Try again.");
  };
  return (
    <button type="button" onClick={signOut} className="cursor-pointer text-text-secondary label-m">
      Sign out
    </button>
  );
}
