/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import * as RPNInput from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import {
  formatIncompletePhoneNumber,
  getExampleNumber,
  parsePhoneNumberFromString,
} from "libphonenumber-js";
import examples from "libphonenumber-js/examples.mobile.json";

import { Button } from "@core/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@core/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { resolveFieldStyle } from "@core/ui/input";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";

import en from "react-phone-number-input/locale/en.json";
import ar from "react-phone-number-input/locale/ar.json";

export interface PhoneInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
> {
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  defaultCountry?: RPNInput.Country;
}

const ALL_COUNTRIES = RPNInput.getCountries();

/**
 * Detect user's default country code based on their browser language and timezone.
 * Returns a fallback country code if detection fails.
 */
function detectUserCountry(): RPNInput.Country {
  if (typeof navigator !== "undefined" && navigator.languages) {
    for (const lang of navigator.languages) {
      const parts = lang.split("-");
      if (parts.length === 2 && parts[1].length === 2) {
        return parts[1].toUpperCase() as RPNInput.Country;
      }
    }
  }

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      const tzLower = tz.toLowerCase();
      if (tzLower.includes("cairo") || tzLower.includes("egypt")) return "EG";
      if (tzLower.includes("riyadh") || tzLower.includes("saudi")) return "SA";
      if (tzLower.includes("dubai") || tzLower.includes("uae")) return "AE";
      if (tzLower.includes("london") || tzLower.includes("europe/london")) return "GB";
      if (tzLower.includes("paris")) return "FR";
      if (tzLower.includes("berlin")) return "DE";
      if (tzLower.includes("tokyo")) return "JP";
      if (tzLower.includes("sydney")) return "AU";
      if (tzLower.includes("casablanca")) return "MA";
      if (tzLower.includes("tunis")) return "TN";
      if (
        tzLower.includes("new_york") ||
        tzLower.includes("los_angeles") ||
        tzLower.includes("chicago") ||
        tzLower.includes("america")
      ) {
        return "US";
      }
    }
  } catch {
    /* ignore */
  }

  return "US";
}

function getPlaceholderForCountry(country?: RPNInput.Country, fallback?: string): string {
  if (country === "EG") {
    return "010 0000 0000";
  }
  if (!country) return fallback || "Enter phone number";
  try {
    const example = getExampleNumber(country, examples);
    if (example) {
      return example.formatInternational();
    }
  } catch {
    /* ignore */
  }
  return fallback || "Enter phone number";
}

function getExpectedLengthForCountry(country?: RPNInput.Country): number {
  if (country === "EG") {
    // Egyptian local mobile format includes the trunk 0 (01XXXXXXXXX -> 11 digits)
    return 11;
  }
  if (!country) return 10;
  try {
    const example = getExampleNumber(country, examples);
    if (example) {
      return example.nationalNumber.length;
    }
  } catch {
    /* ignore */
  }
  return 10;
}

function extractEgyptLocalDigits(rawValue: string): string {
  const cleaned = rawValue.replace(/\D/g, "");
  if (!cleaned) return "";

  let body = cleaned;
  if (rawValue.trim().startsWith("+20")) {
    body = cleaned.slice(2);
  } else if (cleaned.startsWith("0020")) {
    body = cleaned.slice(4);
  } else if (cleaned.startsWith("20") && cleaned.length >= 11) {
    body = cleaned.slice(2);
  }

  // Collapse multiple leading zeros (e.g. 00 -> 0) and keep Egypt trunk zero
  if (body.startsWith("00")) {
    body = `0${body.replace(/^0+/, "")}`;
  } else if (!body.startsWith("0") && body.startsWith("1") && body.length <= 10) {
    body = `0${body}`;
  }

  return body.slice(0, 11);
}

function toEgyptE164(localDigits: string): string {
  if (!localDigits) return "";
  if (localDigits === "0") return "+20";
  const withoutTrunkZero = localDigits.startsWith("0") ? localDigits.slice(1) : localDigits;
  return withoutTrunkZero ? `+20${withoutTrunkZero}` : "+20";
}

function formatExternalValueForInput(
  value: string,
  country?: RPNInput.Country
): string {
  if (!value) return "";
  if (country === "EG" || value.startsWith("+20")) {
    return extractEgyptLocalDigits(value);
  }
  if (!country) {
    return value;
  }
  try {
    const parsed = parsePhoneNumberFromString(value, country);
    if (parsed) {
      if (parsed.country === "EG") {
        return extractEgyptLocalDigits(parsed.number);
      }
      return parsed.formatNational();
    }
    if (value.startsWith(`+${RPNInput.getCountryCallingCode(country)}`)) {
      const callingCode = RPNInput.getCountryCallingCode(country);
      return value.slice(1 + callingCode.length);
    }
  } catch {
    /* ignore */
  }
  return value;
}

function getEnteredLength(
  value: string,
  displayText: string,
  country?: RPNInput.Country
): number {
  if (country === "EG") {
    const localDigits = displayText.replace(/\D/g, "");
    if (localDigits) {
      return localDigits.length;
    }
    if (!value || value === "+20") return 0;
    return extractEgyptLocalDigits(value).length;
  }

  if (!value) return 0;
  try {
    const phoneNumber = parsePhoneNumberFromString(value, country);
    if (phoneNumber) {
      return phoneNumber.nationalNumber.length;
    }
  } catch {
    /* ignore */
  }

  const digits = value.replace(/\D/g, "");
  if (country) {
    try {
      const callingCode = RPNInput.getCountryCallingCode(country);
      if (digits.startsWith(callingCode)) {
        return digits.length - callingCode.length;
      }
    } catch {
      /* ignore */
    }
  }
  return digits.length;
}

const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, onChange, value = "", error, defaultCountry, ...props }, ref) => {
    const { language, direction, t } = useI18n();
    const settings = useSettings();
    const isRTL = direction === "rtl";
    const labels = React.useMemo(() => (language === "ar" ? ar : en), [language]);

    const detectedDefaultCountry = React.useMemo(() => {
      return defaultCountry || detectUserCountry();
    }, [defaultCountry]);

    const initialCountry = React.useMemo<RPNInput.Country | undefined>(() => {
      if (value) {
        try {
          const parsed = RPNInput.parsePhoneNumber(value);
          if (parsed?.country) return parsed.country;
        } catch {
          /* ignore */
        }
        if (value.startsWith("+") && !value.startsWith("+20")) {
          return undefined;
        }
      }
      return detectedDefaultCountry;
    }, [detectedDefaultCountry, value]);

    const [activeCountry, setActiveCountry] = React.useState<RPNInput.Country | undefined>(
      initialCountry
    );
    const [displayText, setDisplayText] = React.useState<string>(() =>
      formatExternalValueForInput(value, initialCountry)
    );

    const countryOptions = React.useMemo<CountrySelectOption[]>(
      () =>
        ALL_COUNTRIES.map((c) => ({
          value: c,
          label: labels[c] || c,
        })).sort((a, b) => a.label.localeCompare(b.label)),
      [labels]
    );

    // Sync when defaultCountry changes externally
    React.useEffect(() => {
      if (defaultCountry && !value) {
        setActiveCountry(defaultCountry);
      }
    }, [defaultCountry, value]);

    // Sync activeCountry & formatted display when external `value` changes (e.g. form hydration)
    React.useEffect(() => {
      if (!value) {
        setDisplayText((prev) => (prev === "" ? prev : ""));
        return;
      }

      let resolvedCountry = activeCountry;
      try {
        const parsed = RPNInput.parsePhoneNumber(value);
        if (parsed?.country) {
          resolvedCountry = parsed.country;
          if (resolvedCountry !== activeCountry) {
            setActiveCountry(resolvedCountry);
          }
        } else if (value.startsWith("+") && !value.startsWith("+20")) {
          resolvedCountry = undefined;
        }
      } catch {
        /* ignore */
      }

      if (resolvedCountry === "EG") {
        const normalizedCurrent = toEgyptE164(displayText.replace(/\D/g, ""));
        if (normalizedCurrent !== value) {
          setDisplayText(extractEgyptLocalDigits(value));
        }
      } else {
        const nextDisplay = formatExternalValueForInput(value, resolvedCountry);
        const currentDigits = displayText.replace(/\D/g, "");
        const valueDigits = value.replace(/\D/g, "");
        if (!valueDigits.endsWith(currentDigits) || !currentDigits) {
          setDisplayText(nextDisplay);
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    const handleCountryChange = React.useCallback(
      (newCountry: RPNInput.Country) => {
        setActiveCountry(newCountry);
        const rawDigits = displayText.replace(/\D/g, "");
        if (!rawDigits) {
          onChange?.("");
          return;
        }

        if (newCountry === "EG") {
          const egDigits = extractEgyptLocalDigits(rawDigits);
          setDisplayText(egDigits);
          onChange?.(toEgyptE164(egDigits));
        } else {
          const callingCode = RPNInput.getCountryCallingCode(newCountry);
          const trimmedNational = rawDigits.replace(/^0+/, "");
          const e164 = trimmedNational ? `+${callingCode}${trimmedNational}` : "";
          setDisplayText(
            e164 ? formatIncompletePhoneNumber(e164, newCountry) : ""
          );
          onChange?.(e164);
        }
      },
      [displayText, onChange]
    );

    const handleInputChange = React.useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        const trimmed = raw.trim();

        if (!trimmed) {
          setDisplayText("");
          onChange?.("");
          return;
        }

        // Detect international prefix (+... or 00...) entered or pasted into the field
        const internationalCandidate = trimmed.startsWith("00")
          ? `+${trimmed.slice(2).replace(/[^\d]/g, "")}`
          : trimmed.startsWith("+")
            ? `+${trimmed.slice(1).replace(/[^\d]/g, "")}`
            : null;

        if (internationalCandidate) {
          if (internationalCandidate.startsWith("+20")) {
            setActiveCountry("EG");
            const egLocal = extractEgyptLocalDigits(internationalCandidate);
            setDisplayText(egLocal);
            onChange?.(toEgyptE164(egLocal));
            return;
          }

          try {
            const parsed = parsePhoneNumberFromString(internationalCandidate);
            if (parsed?.country) {
              setActiveCountry(parsed.country);
              setDisplayText(parsed.formatNational());
              onChange?.(parsed.number);
              return;
            }
          } catch {
            /* fallback to raw international digits */
          }

          setActiveCountry(undefined);
          setDisplayText(internationalCandidate);
          onChange?.(internationalCandidate);
          return;
        }

        if (activeCountry === "EG") {
          const digitsOnly = raw.replace(/\D/g, "").slice(0, 11);
          setDisplayText(digitsOnly);
          onChange?.(digitsOnly ? toEgyptE164(digitsOnly) : "");
          return;
        }

        if (activeCountry) {
          const callingCode = RPNInput.getCountryCallingCode(activeCountry);
          const digitsOnly = raw.replace(/\D/g, "");
          const nationalDigits = digitsOnly.replace(/^0+/, "");
          const e164 = nationalDigits ? `+${callingCode}${nationalDigits}` : "";
          setDisplayText(digitsOnly);
          onChange?.(e164);
          return;
        }

        const sanitized = raw.replace(/[^\d+]/g, "");
        setDisplayText(sanitized);
        onChange?.(sanitized);
      },
      [activeCountry, onChange]
    );

    const inputStyle = settings.inputStyle;
    const resolvedStyle = resolveFieldStyle(inputStyle);
    const containerRoundedClass =
      resolvedStyle === "underlined"
        ? "rounded-none border-0 border-b border-nx-line-hi bg-transparent px-0"
        : resolvedStyle === "rounded"
          ? "rounded-full px-1"
          : resolvedStyle === "filled"
            ? "rounded-nx-control border-nx-line-hi bg-nx-raised hover:bg-nx-raised-2 hover:border-nx-ink-3"
            : "rounded-nx-control";

    const focusClasses =
      resolvedStyle === "underlined"
        ? "focus-within:border-nx-accent"
        : "focus-within:border-nx-accent focus-within:shadow-nx-focus";

    const selectRoundedClass =
      resolvedStyle === "underlined"
        ? "rounded-none"
        : resolvedStyle === "rounded"
          ? "rounded-s-full"
          : "rounded-s-nx-control";

    const placeholder =
      props.placeholder ||
      getPlaceholderForCountry(activeCountry, t("components.phoneInput.placeholder"));

    const expectedLength = getExpectedLengthForCountry(activeCountry);
    const enteredLength = getEnteredLength(value, displayText, activeCountry);

    const {
      id,
      name,
      disabled,
      readOnly,
      required,
      autoComplete,
      onBlur,
      onFocus,
      style: customStyle,
      "aria-label": ariaLabel,
      "aria-describedby": ariaDescribedBy,
    } = props;

    return (
      <div className="w-full">
        {/* Composite phone container always renders LTR internally so country calling code (+20)
            and subscriber digits (01098765432) never visually reverse in Arabic RTL mode. */}
        <div
          dir="ltr"
          className={cn(
            // The shared field surface: sunken ground behind a 3:1 line-hi
            // border, same hover lift, read-only separation, and inert slab as Input.
            "PhoneInput flex items-center border border-nx-line-hi bg-nx-ground text-sm text-nx-ink transition-[border-color,background-color,box-shadow] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
            "hover:border-nx-ink-3",
            "has-[input:read-only:enabled]:cursor-default has-[input:read-only:enabled]:border-nx-line has-[input:read-only:enabled]:bg-transparent has-[input:read-only:enabled]:hover:border-nx-line has-[input:read-only:enabled]:hover:bg-transparent",
            "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:border-nx-line has-[input:disabled]:bg-nx-raised has-[input:disabled]:shadow-none",
            containerRoundedClass,
            focusClasses,
            // Error re-hues the lit edge to the measured danger token — disabled
            // still outranks invalid so an inert field never shouts.
            error &&
              !disabled &&
              "border-nx-danger focus-within:border-nx-danger focus-within:shadow-[inset_0_0_0_1px_var(--nx-danger),0_0_0_3px_color-mix(in_srgb,var(--nx-danger)_18%,transparent)] hover:border-nx-danger",
            className
          )}
          style={{
            background: customStyle?.background,
            borderColor: error ? undefined : customStyle?.borderColor,
            color: customStyle?.color,
          }}
        >
          <CountrySelect
            value={(activeCountry || "EG") as RPNInput.Country}
            onChange={handleCountryChange}
            options={countryOptions}
            disabled={disabled || readOnly}
            labels={labels}
            roundedClass={selectRoundedClass}
            isRTL={isRTL}
            hasExplicitCountry={Boolean(activeCountry)}
          />
          <input
            ref={ref}
            id={id}
            name={name}
            type="tel"
            inputMode="tel"
            dir="ltr"
            autoComplete={autoComplete || "tel"}
            value={displayText}
            onChange={handleInputChange}
            onBlur={onBlur}
            onFocus={onFocus}
            disabled={disabled || readOnly}
            required={required}
            placeholder={placeholder}
            aria-invalid={error ? true : undefined}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            className={cn(
              "h-full w-full flex-1 bg-transparent px-3 py-2 text-left text-base tabular-nums [unicode-bidi:plaintext] placeholder:text-nx-ink-3 focus:outline-none disabled:cursor-not-allowed disabled:text-nx-ink-3 md:text-sm"
            )}
          />
        </div>

        {/* Hint row: localized label respects page direction while N/M counter stays LTR */}
        {activeCountry && (
          <div
            className="mt-1.5 flex items-center justify-between gap-3 px-1 text-xs text-nx-ink-3"
            dir={direction}
          >
            <span>{t("components.phoneInput.enterNational")}</span>
            <span
              className={cn(
                "shrink-0 font-mono tabular-nums transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                enteredLength === expectedLength && "font-semibold text-nx-success"
              )}
            >
              <span dir="ltr">
                {enteredLength}/{expectedLength}
              </span>{" "}
              {t("components.phoneInput.digits")}
            </span>
          </div>
        )}
      </div>
    );
  }
);
PhoneInput.displayName = "PhoneInput";

type CountrySelectOption = { label: string; value: RPNInput.Country };

interface CountrySelectProps {
  disabled?: boolean;
  value: RPNInput.Country;
  onChange: (value: RPNInput.Country) => void;
  options: CountrySelectOption[];
  labels: Record<string, string>;
  roundedClass: string;
  isRTL: boolean;
  hasExplicitCountry?: boolean;
}

const CountrySelect = ({
  disabled,
  value,
  onChange,
  options,
  labels,
  roundedClass,
  isRTL,
  hasExplicitCountry = true,
}: CountrySelectProps) => {
  const [open, setOpen] = React.useState(false);
  const { t } = useI18n();

  const handleSelect = React.useCallback(
    (country: RPNInput.Country) => {
      onChange(country);
      setOpen(false);
    },
    [onChange]
  );

  const triggerOption = options.find((option) => option.value === value);
  const countryName = triggerOption ? labels[triggerOption.value] || triggerOption.label : "";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn(
            "flex h-full shrink-0 items-center gap-2 rounded-none border-0 bg-transparent px-3 text-nx-ink hover:bg-nx-hover focus-visible:z-raised disabled:text-nx-ink-3",
            roundedClass,
            "border-r border-nx-line"
          )}
          disabled={disabled}
          aria-label={countryName || t("components.phoneInput.searchPlaceholder")}
        >
          {hasExplicitCountry ? (
            <>
              <FlagComponent country={value} countryName={countryName} />
              <span dir="ltr" className="text-sm font-medium tabular-nums">
                +{RPNInput.getCountryCallingCode(value)}
              </span>
            </>
          ) : (
            <span dir="ltr" className="text-sm font-medium text-nx-ink-3">
              +
            </span>
          )}
          <ChevronsUpDown
            className={cn("h-4 w-4 shrink-0 text-nx-ink-3", disabled && "hidden")}
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align={isRTL ? "end" : "start"}>
        <Command>
          <CommandInput placeholder={t("components.phoneInput.searchPlaceholder")} />
          <CommandList>
            <CommandEmpty>{t("components.phoneInput.emptyState")}</CommandEmpty>
            <CommandGroup>
              {options
                .filter((x) => x.value)
                .map((option) => {
                  const name = labels[option.value] || option.label;
                  return (
                    <CommandItem
                      className="flex cursor-pointer items-center gap-2"
                      key={option.value}
                      onSelect={() => handleSelect(option.value)}
                    >
                      <FlagComponent country={option.value} countryName={name} />
                      <span className="flex-1 truncate text-sm">{name}</span>
                      <span
                        dir="ltr"
                        className="shrink-0 font-mono text-sm tabular-nums text-nx-ink-3"
                      >
                        +{RPNInput.getCountryCallingCode(option.value)}
                      </span>
                      <Check
                        className={cn(
                          "h-4 w-4 shrink-0 text-nx-accent",
                          option.value === value && hasExplicitCountry ? "visible" : "invisible"
                        )}
                        aria-hidden="true"
                      />
                    </CommandItem>
                  );
                })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const FlagComponent = ({ country, countryName }: RPNInput.FlagProps) => {
  const Flag = flags[country];

  return (
    <span className="flex h-4 w-6 shrink-0 items-center justify-center overflow-hidden rounded-nx-sm border border-nx-line bg-nx-raised-2">
      {Flag ? <Flag title={countryName} /> : null}
    </span>
  );
};
FlagComponent.displayName = "FlagComponent";

export { PhoneInput };
export { isValidPhoneNumber } from "react-phone-number-input";
export type { Country } from "react-phone-number-input";
