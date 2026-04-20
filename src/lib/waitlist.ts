export type WaitlistInput = {
  name: string;
  email: string;
  company: string;
  useCase: string;
};

export type WaitlistField = keyof WaitlistInput;
export type WaitlistFieldErrors = Partial<Record<WaitlistField, string>>;

type ValidationResult = {
  isValid: boolean;
  data?: WaitlistInput;
  errors: WaitlistFieldErrors;
};

type RawWaitlistPayload = {
  name?: unknown;
  email?: unknown;
  company?: unknown;
  use_case?: unknown;
  useCase?: unknown;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function validateLength(value: string, maxLength: number): boolean {
  return value.length > 0 && value.length <= maxLength;
}

export function validateWaitlistInput(payload: unknown): ValidationResult {
  const raw = (payload ?? {}) as RawWaitlistPayload;

  const data: WaitlistInput = {
    name: asTrimmedString(raw.name),
    email: asTrimmedString(raw.email).toLowerCase(),
    company: asTrimmedString(raw.company),
    useCase: asTrimmedString(raw.useCase ?? raw.use_case),
  };

  const errors: WaitlistFieldErrors = {};

  if (!validateLength(data.name, 120)) {
    errors.name = "Please add your name.";
  }

  if (!validateLength(data.email, 160) || !EMAIL_PATTERN.test(data.email)) {
    errors.email = "Please enter a valid work email.";
  }

  if (!validateLength(data.company, 120)) {
    errors.company = "Please add your company name.";
  }

  if (!validateLength(data.useCase, 800)) {
    errors.useCase = "Please describe the workflow or outcome you need.";
  }

  const isValid = Object.keys(errors).length === 0;
  return isValid ? { isValid, data, errors } : { isValid, errors };
}
