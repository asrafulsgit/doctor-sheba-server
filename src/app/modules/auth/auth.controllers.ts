import { NextFunction, Request, Response } from "express";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import httpStatus from "http-status";
import { authServices } from "./auth.services";
import { clearCookies, setCookies } from "../../utils/cookies";
import AppError from "../../errorHelpers/appError";
import { JwtPayload } from "jsonwebtoken";

const loginController = catchAsync(async (req: Request, res: Response) => {
  const data = await authServices.loginService(req.body);
  setCookies(res, data.tokens);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User login successfull",
    data: data.data,
  });
});

const getAccessTokenController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      throw new AppError(httpStatus.BAD_REQUEST, "Refresh token not found");
    }
    const token = await authServices.getAccessTokenService(refreshToken);
    setCookies(res, token);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "New Access Token retrived successful",
      data: {
        accessToken: token.accessToken,
      },
    });
  },
);

const authLogoutController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    clearCookies(res);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "User logout successfull",
      data: null,
    });
  },
);

const authChangePasswordController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userData = req.user;
    const { newPassword, oldPassword } = req.body;

    await authServices.changePasswordService(
      oldPassword,
      newPassword,
      userData as JwtPayload,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Password reset successfull",
      data: null,
    });
  },
);

const authSetPasswordController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as JwtPayload;
    const { password } = req.body;
    await authServices.setPasswordService(user.id as string, password);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Password set successfully",
      data: null,
    });
  },
);

const authForgotPasswordController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;
    await authServices.forgotPasswordService(email);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Email sent successfull",
      data: null,
    });
  },
);
const authResetPasswordController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const token = req.query.token as string;
    await authServices.resetPasswordService(req.body, { token });

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Password reset successfully",
      data: null,
    });
  },
);

const verfyEmailSendOTPController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;
    await authServices.verifyEmailOTPSendService(email);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "OTP send successful",
      data: null,
    });
  },
);

const verifyEmailOTPVerificationController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, otp } = req.body;
    await authServices.verifyEmailOPTVerificationService(email, otp);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "OTP verification successfull",
      data: null,
    });
  },
);

const authGoogleLoginController = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const tokenId = req.body.token as string;
    const { tokens } = await authServices.googleLoginService(tokenId);
    setCookies(res, tokens);
    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Google login successful",
      data: null,
    });
  },
);

export const authControllers = {
  loginController,
  getAccessTokenController,
  authLogoutController,
  authChangePasswordController,
  authSetPasswordController,
  authForgotPasswordController,
  authResetPasswordController,
  verfyEmailSendOTPController,
  verifyEmailOTPVerificationController,
  authGoogleLoginController,
};
