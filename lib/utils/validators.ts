import { ValidationError } from "./errors";

export function validateRequiredString(value: any, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new ValidationError(`Field '${fieldName}' is required and must be a non-empty string.`);
  }
  return value.trim();
}

export function validateEmail(email: any): string | undefined {
  if (email === undefined || email === null || email === "") return undefined;
  if (typeof email !== "string") {
    throw new ValidationError("Email must be a string.");
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new ValidationError("Invalid email format.");
  }
  return email.toLowerCase().trim();
}

export function validateUrl(url: any): string | undefined {
  if (url === undefined || url === null || url === "") return undefined;
  if (typeof url !== "string") {
    throw new ValidationError("URL must be a string.");
  }
  try {
    new URL(url);
    return url.trim();
  } catch {
    throw new ValidationError("Invalid URL format.");
  }
}
