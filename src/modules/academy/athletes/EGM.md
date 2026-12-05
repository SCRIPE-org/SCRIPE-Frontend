# @modules/academy/athletes

## Overview

Athlete directory, child/adult/sibling intake, guardian lookup, encrypted QR pass issuance/rotation, and the public non-PII Digital Athlete Card verification flow (`/academy/card/[token]`).

## Interface

- **Barrel (`./index.ts`)**: `AcademyAthletesView`, `useAcademyAthletesViewModel`, `usePublicAthleteCardViewModel`, `AcademyAthletesRepository`, `AcademyAthletesService`, `IAcademyAthletesRepository`, `IAcademyAthletesService`, `ACADEMY_ATHLETES_ENDPOINTS`, domain entities (`./src/domain/entities/AcademyAthlete.ts`)
- **Public Verification Component (`./src/presentation/components/AthleteCard.tsx`)**: `AthleteCard`, `AthleteCardProps`, `resolveAthleteCardStatusVariant`, `localizeAthleteCardStatus` (consumed by `src/app/academy/card/[token]/page.tsx`)
- **Endpoints (`./src/data/services/academy-athletes.endpoints.ts`)**: `LIST`, `GET_BY_ID`, `GET_QR`, `ROTATE_QR`, `GET_CARD` (`/academy/athletes/card/:token`), `GUARDIANS`, `REGISTER_CHILD`, `REGISTER_ADULT`, `LINK_SIBLING`, `ADD_PARTICIPATION`, `SPORTS`

## Invariants

- **Public Card Zero-Leakage & `getPublic` Route**: `AcademyAthletesService.getAthleteCard` uses `IApiService.getPublic<AthleteCard>` with `encodeURIComponent(cardToken)`; `AthleteCard` delegates rendering to `QrPassCard` (`@core/ui/qr-pass-card`) with `footerTokenPreview={null}` so raw bearer/card tokens never render in the footer, enforces valid `data:image/png;base64,...` QR URIs, and guards Sentinel/min-date `0001-*` intake dates.
- **Idempotent Mutating Commands**: `rotateAthleteQr`, `registerChild`, `registerAdult`, `linkSibling`, and `addSportParticipation` send `Idempotency-Key` headers (`crypto.randomUUID()` fallback).
- **Safeguarding Minimization**: Minor `guardianPhone` / `nationalId` / `medicalNotes` visibility respects server FLS redaction and `isMinorAge` checks (`@core/utils/date`).

## Side Effects

- Dispatches authenticated athlete/guardian/QR API requests and anonymous public verification requests (`/academy/card/[token]`), rotating QR tokens upon confirmed user action.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/athletes/`
- Run: `scripe arch-check --target frontend`
