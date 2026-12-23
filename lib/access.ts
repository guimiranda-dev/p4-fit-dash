type Identity = {
  firebase: { sign_in_provider: string };
  email?: string;
  email_verified?: boolean;
};
export function adminEmail(user: Identity) {
  if (
    user.firebase.sign_in_provider !== "google.com" ||
    user.email_verified !== true ||
    !user.email ||
    user.email.includes("/")
  )
    return null;
  return user.email.toLowerCase();
}
export function sameOrigin(req: Request) {
  return (
    req.headers.get("origin") ===
      `${new URL(req.url).protocol}//${req.headers.get("host")}` &&
    req.headers.get("x-p4-action") === "session"
  );
}
