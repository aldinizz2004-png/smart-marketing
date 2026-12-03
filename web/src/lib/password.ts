import { z } from 'zod'

// The API's rule for every new password: 8 to 100 characters, at least one letter and one digit.
export const newPassword = z
  .string()
  .min(8, 'validation.passwordLength')
  .max(100, 'validation.tooLong')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'validation.passwordMix')
