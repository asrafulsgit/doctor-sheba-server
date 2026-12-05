import { Router } from "express";
import { UserRole } from "@prisma/client";
import { authentication } from "../../middlewares/authentication";
import { paymentControllers } from "./payment.controllers";
import validateRequest from "../../middlewares/validateRequest";
import { paymentValidators } from "./payment.validation";

const router = Router();

// patient
router.get(
  "/my-payments",
  authentication(UserRole.PATIENT),
  validateRequest(paymentValidators.getPaymentsValidation),
  paymentControllers.getPatientPaymentsController,
);

// admin
router.get(
  "/all",
  authentication(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateRequest(paymentValidators.getPaymentsValidation),
  paymentControllers.getAllPaymentsController,
);
router.get(
  "/reviews",
  authentication(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateRequest(paymentValidators.getPaymentReviewsValidation),
  paymentControllers.getAllPaymentReviewsController,
);

router.patch(
  "/review/:reviewId",
  authentication(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateRequest(paymentValidators.updatePaymentReviewSchema),
  paymentControllers.updatePaymentReviewControler,
);

// doctor
router.get(
  "/my-earnings",
  authentication(UserRole.DOCTOR),
  validateRequest(paymentValidators.getPaymentsValidation),
  paymentControllers.getDoctorEarningsController,
);

router.get(
  "/refunds",
  authentication(UserRole.PATIENT, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateRequest(paymentValidators.getRefundsValidation),
  paymentControllers.getRefundsController,
);

router.get(
  "/:paymentId/invoice",
  authentication(UserRole.PATIENT, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateRequest(paymentValidators.invoiceValidation),
  paymentControllers.getPaymentInvoiceController,
);

export const paymentRouter = router;
