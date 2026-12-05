# @modules/academy/trials

## Overview

Skill trials & evaluations workflow (`AcademyTrialsView`) supporting trial requests, sport-specific rubric scoring (`TrialRubricScorer`), immutable evaluation snapshots, and placement decisions.

## Interface

- **Barrel (`./index.ts`)**: `AcademyTrialsView`, `useAcademyTrialsViewModel`, `TrialRubricScorer`, `AcademyTrialsRepository`, `AcademyTrialsService`, `IAcademyTrialsRepository`, `IAcademyTrialsService`, `ACADEMY_TRIALS_ENDPOINTS`, domain entities (`./src/domain/entities/AcademyTrial.ts`)
- **Endpoints (`./src/data/services/academy-trials.endpoints.ts`)**: `GET_RUBRIC` (`${V1}/academy/trials/rubric`), `LIST`, `GET_BY_ID`, `CREATE`, `EVALUATE` (`.../evaluation`), `DECIDE` (`.../decision`)

## Invariants

- **Immutable Server Rubric Parity**: `TrialRubricScorer` loads active sport criteria (`TrialRubric`) via `GET_RUBRIC`, scores `1..10`, parses persisted evaluation JSON safely via `parseRubricSnapshot` without inventing fallback scores, and submits weighted criterion scores (`RubricCriterionScorePayload`) for server validation.
- **Idempotent Mutations & Tenant Cache**: `requestTrial`, `submitEvaluation`, and `decideTrial` transmit `Idempotency-Key` headers; `useAcademyTrialsViewModel` keys queries via `useAcademyScope()`.

## Side Effects

- Mutates trial requests, evaluation snapshots, and admissions decisions against `/api/v1/academy/trials/*`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/trials/`
- Run: `scripe build frontend`
