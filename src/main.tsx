import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { registerAuthContainerProvider } from "@core/services/auth-container-registry";
import { getAuthContainer } from "@modules/auth/di";
import { getRouter } from "./router";
import { loginVisit } from "@core/routing/login-visit";
import "./shell/globals.css";
import "./shell/adaptive-shell.css";

// Register after all chunks initialize and before the first route can use auth.
registerAuthContainerProvider(getAuthContainer);
const router = getRouter();

router.subscribe("onResolved", ({ toLocation }) => loginVisit.resolved(toLocation.pathname));

createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
