# @core/ui/pages

## Overview

Standardized core fallback page views (`NotAuthorizedView`) shared across route guards and PBAC gates.

## Interface

- **Exports (`./NotAuthorizedView.tsx`)**: default export `NotAuthorizedView`

## Invariants

- **Fail-Closed Access UX**: Renders a localized, Nexus-themed unauthorized state without leaking protected resource metadata.

## Side Effects

- Reads i18n context and provides navigation actions back to safe routes.

## Verification

- Run: `scripe build frontend`
