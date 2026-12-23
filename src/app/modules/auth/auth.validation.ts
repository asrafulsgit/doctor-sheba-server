import * as z from "zod";

const loginValidation = z.object({
  body: z.object({
    password: z.string("Password is required").nonempty("Passoword is required"),
    email: z.string("Email is required").email({ message: "Invalid email format" }),
  }),
});

const emailValidation = z.object({
  body: z.object({
    email: z.string("Email is required").email({ message: "Invalid email format" }),
  }),
});

const otpVerificationValidation = z.object({
  body: z.object({
    email: z.string().email({ message: "Invalid email format" }),
    otp: z.string("OTP is required").length(6, "Verification code must be 6 digits"),
  }),
});
const resetPasswordValidation = z.object({
  body: z.object({
    password: z
      .string("Password is required")
      .trim()
      .min(8, { message: "Password must be at least 8 characters long." })
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=<>[\]{}|\\:;"',./~`]).+$/,
        {
          message:
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.",
        },
      ),
  }),
  query: z.object({
    token: z.string("Token is required").nonempty("Token is required"),
  }),
});

const googleLoginValidation = z.object({
  body: z.object({
    token: z.string("Google token is required").nonempty("Google token is required"),
  }),
});
const changePasswordValidation = z.object({
  body: z.object({
    newPassword: z
      .string("New password is required")
      .trim()
      .min(8, { message: "Password must be at least 8 characters long." })
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=<>[\]{}|\\:;"',./~`]).+$/,
        {
          message:
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.",
        },
      ),

    oldPassword: z.string("Old password is required").trim().nonempty("Old password is required"),
  }),
});
const passwordValidation = z.object({
  body: z.object({
    password: z
      .string("Password is required")
      .trim()
      .min(8, { message: "Password must be at least 8 characters long." })
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=<>[\]{}|\\:;"',./~`]).+$/,
        {
          message:
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.",
        },
      ),
  }),
});

export const authValidators = {
  loginValidation,
  resetPasswordValidation,
  emailValidation,
  otpVerificationValidation,
  googleLoginValidation,
  passwordValidation,
  changePasswordValidation
};
