export type PasswordStrengthLevel = "empty" | "weak" | "fair" | "good" | "strong";

export type PasswordStrength = {
  level: PasswordStrengthLevel;
  score: number;
  label: string;
};

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { level: "empty", score: 0, label: "Enter a password" };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return { level: "weak", score, label: "Weak" };
  }
  if (score === 2) {
    return { level: "fair", score, label: "Fair" };
  }
  if (score === 3 || score === 4) {
    return { level: "good", score, label: "Good" };
  }
  return { level: "strong", score, label: "Strong" };
}