import type { GeoCountryTerritory } from "./types";
import { EGYPT_TERRITORY } from "./eg";
import { SAUDI_TERRITORY } from "./sa";
import { UAE_TERRITORY } from "./ae";
import { US_TERRITORY } from "./us";
import { UK_TERRITORY } from "./gb";
import { GERMANY_TERRITORY } from "./de";
import { QATAR_TERRITORY } from "./qa";
import { KUWAIT_TERRITORY } from "./kw";
import { BAHRAIN_TERRITORY } from "./bh";
import { OMAN_TERRITORY } from "./om";
import { JORDAN_TERRITORY } from "./jo";
import { MOROCCO_TERRITORY } from "./ma";

export const TERRITORIES_BY_CODE: Record<string, GeoCountryTerritory> = {
  EG: EGYPT_TERRITORY,
  SA: SAUDI_TERRITORY,
  AE: UAE_TERRITORY,
  US: US_TERRITORY,
  GB: UK_TERRITORY,
  DE: GERMANY_TERRITORY,
  QA: QATAR_TERRITORY,
  KW: KUWAIT_TERRITORY,
  BH: BAHRAIN_TERRITORY,
  OM: OMAN_TERRITORY,
  JO: JORDAN_TERRITORY,
  MA: MOROCCO_TERRITORY,
};
