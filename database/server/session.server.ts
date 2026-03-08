import { createCookieSessionStorage } from "react-router";

const secret = process.env.SESSION_SECRET ?? "dev-secret-change-me-in-production";

export const sessionStorage = createCookieSessionStorage({
  cookie: {
    name: "__session",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    secrets: [secret],
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: "/",
  },
});

export const { getSession, commitSession, destroySession } = sessionStorage;
