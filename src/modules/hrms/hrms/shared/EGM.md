# hrms/shared Blueprint

## System Overview

Shared HRMS validation barrel (`validation/egyptValidation.ts`) delegating canonical Egyptian mobile (`01[0125]...` / `+20...`) and 14-digit National ID checks to `@core/common/egypt-validation.ts` for consistent multi-module enforcement.
