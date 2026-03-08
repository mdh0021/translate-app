import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  index("frontend/routes/home.tsx"),
  route("login", "frontend/routes/login.tsx"),
  route("register", "frontend/routes/register.tsx"),
  route("logout", "frontend/routes/logout.tsx"),
  layout("frontend/routes/app-shell.tsx", [
    route("messages", "frontend/routes/messages.tsx"),
    route("messages/:conversationId", "frontend/routes/messages.$conversationId.tsx"),
    route("search", "frontend/routes/search.tsx"),
    route("settings", "frontend/routes/settings.tsx"),
  ]),
] satisfies RouteConfig;
