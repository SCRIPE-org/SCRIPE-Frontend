import * as auth from "@modules/auth/core/locales";
import * as signin from "@modules/auth/signin/locales";
import * as signup from "@modules/auth/signup/locales";
import * as setup from "@modules/auth/account-setup/locales";

// Login, password recovery, account setup and signup share the public shell.
// Keep both languages available before any auth screen renders.
export const authLocales = [auth, signin, signup, setup] as const;
