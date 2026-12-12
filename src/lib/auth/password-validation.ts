export const PASSWORD_RULE_HINT =
  "Minimum 8 characters, including at least one letter and one number.";

export const PASSWORD_RULE_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;

export const NEUTRAL_RESET_CONFIRMATION =
  "If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.";

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }
  if (!PASSWORD_RULE_REGEX.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
}

export function validateNewPassword(
  newPassword: string,
  confirmPassword: string
): string | null {
  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) {
    return strengthError;
  }
  if (newPassword !== confirmPassword) {
    return "Passwords do not match.";
  }
  return null;
}
