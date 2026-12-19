import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { createAppRouter } from "./router";
import { loginVisit } from "@core/routing/login-visit";
import "./shell/globals.css";
import "./shell/adaptive-shell.css";

const router = createAppRouter();

router.subscribe("onResolved", ({ toLocation }) => loginVisit.resolved(toLocation.pathname));

createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
