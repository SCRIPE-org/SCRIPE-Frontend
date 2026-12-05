# @core/ui/navigation

## Overview

Dynamic navigation synchronization component (`DynamicNavigation`) and hook (`useDynamicNavigation`) bridging server-seeded workspace/menu trees into client navigation state.

## Interface

- **Exports (`./dynamic-navigation.tsx`)**: `DynamicNavigation`, `useDynamicNavigation`

## Invariants

- **Server-Seeded Navigation SSoT**: Navigation items reflect server-authorized workspace and menu definitions gated by feature flags and PBAC permissions rather than hardcoded client menus.

## Side Effects

- Subscribes to core navigation store state and renders navigation context wrappers.

## Verification

- Run: `scripe build frontend`
- Run: `scripe arch-check --target frontend`
