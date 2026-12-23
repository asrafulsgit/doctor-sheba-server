import { Router } from "express";
import validateRequest from "../../middlewares/validateRequest";
import { authValidators } from "./auth.validation";
import { authControllers } from "./auth.controllers";
import { authentication } from "../../middlewares/authentication";
import { UserRole } from "@prisma/client";

const router = Router();

// email and password login
router.post(
  "/login",
  validateRequest(authValidators.loginValidation),
  authControllers.loginController,
);

// google login (register)
router.post(
  "/google",
  validateRequest(authValidators.googleLoginValidation),
  authControllers.authGoogleLoginController,
);

// get new access token by refresh token
router.get("/refresh-token", authControllers.getAccessTokenController);

// change password using old password
router.post(
  "/change-password",
  authentication(...Object.values(UserRole)),
  validateRequest(authValidators.changePasswordValidation),
  authControllers.authChangePasswordController,
);

// set password for google login patients
router.post(
  "/set-password",
  authentication(UserRole.PATIENT),
  validateRequest(authValidators.passwordValidation),
  authControllers.authSetPasswordController,
);

// send email and forgot password
router.post(
  "/forgot-password",
  validateRequest(authValidators.emailValidation),
  authControllers.authForgotPasswordController,
);
router.post(
  "/reset-password",
  validateRequest(authValidators.resetPasswordValidation),
  authControllers.authResetPasswordController,
);

router.post(
  "/verify-email/otp-send",
  validateRequest(authValidators.emailValidation),
  authControllers.verfyEmailSendOTPController,
);

router.post(
  "/verify-email/otp-verification",
  validateRequest(authValidators.otpVerificationValidation),
  authControllers.verifyEmailOTPVerificationController,
);

// logout
router.post("/logout", authControllers.authLogoutController);

export const authRouter = router;
