import { addMinutes, addHours, format } from "date-fns";
import { prisma } from "../../shared/prisma";
import QueryBuilder from "../../utils/queryBuilder";
import AppError from "../../errorHelpers/appError";
import httpStatus from "http-status";
import { AppointmentStatus, PaymentStatus, UserRole } from "@prisma/client";
import { JwtPayload } from "jsonwebtoken";
import { CreateReviewInput, GetMyReviewsQueryInput } from "./review.validation";
import { Prisma } from "@prisma/client";

const createReviewService = async (
  user: JwtPayload,
  payload: CreateReviewInput,
) => {
  const patient = await prisma.patient.findUniqueOrThrow({
    where: { email: user.email },
  });

  const existingReview = await prisma.review.findUnique({
    where: {
      patientId_doctorId: {
        patientId: patient.id,
        doctorId: payload.doctorId,
      },
    },
    select: { id: true },
  });

  if (existingReview) {
    throw new AppError(
      httpStatus.CONFLICT,
      "You have already reviewed this doctor",
    );
  }

  const eligibleAppointment = await prisma.appointment.findFirst({
    where: {
      patientId: patient.id,
      doctorId: payload.doctorId,
      status: AppointmentStatus.COMPLETED,
      paymentStatus: PaymentStatus.PAID,
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });

  if (!eligibleAppointment) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can review a doctor only after completing a paid appointment with them",
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          patientId: patient.id,
          doctorId: payload.doctorId,
          appointmentId: eligibleAppointment.id,
          rating: payload.rating,
          comment: payload.comment,
        },
      });

      const { _avg } = await tx.review.aggregate({
        where: { doctorId: payload.doctorId },
        _avg: { rating: true },
      });

      await tx.doctor.update({
        where: { id: payload.doctorId },
        data: { averageRating: _avg.rating ?? payload.rating },
      });

      return review;
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        httpStatus.CONFLICT,
        "You have already reviewed this doctor",
      );
    }
    throw error;
  }
};

type IStarCount = {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
};

const getMyReviewsService = async (
  user: JwtPayload,
  query: GetMyReviewsQueryInput,
) => {
  const { page, limit } = query;

  const queryBuilder = new QueryBuilder(query).sort().pagination().build();

  const where: any = {
    ...queryBuilder.where,
  };

  if (user.role === UserRole.DOCTOR) {
    where.doctor = {
      email: user.email,
    };
  }
  if (user.role === UserRole.PATIENT) {
    where.patient = {
      email: user.email,
    };
  }

  const aggregateResult = await prisma.review.aggregate({
    where,
    _count: { id: true },
    _avg: { rating: true },
  });

  const totalReviews = aggregateResult._count.id;
  const averageRating = Number((aggregateResult._avg.rating ?? 0).toFixed(2));

  const ratingGroups = await prisma.review.groupBy({
    by: ["rating"],
    where,
    _count: { rating: true },
  });

  const starCounts: IStarCount = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  ratingGroups.forEach((group) => {
    const star = Math.min(5, Math.max(1, Math.round(group.rating))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    starCounts[star] += group._count.rating;
  });

  const reviews = await prisma.review.findMany({
    where,
    ...queryBuilder.options,
    include: {
      patient: {
        select: {
          id: true,
          name: true,
          profilePhoto: true,
        },
      },
    },
  });

  const total = await prisma.review.count({
    where,
  });

  const limitNumber = Number(limit) || 10;

  return {
    meta: {
      total,
      page: Number(page) || 1,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
    data: {
      totalReviews,
      averageRating,
      ratingCounts: {
        "1star": starCounts[1],
        "2star": starCounts[2],
        "3star": starCounts[3],
        "4star": starCounts[4],
        "5star": starCounts[5],
      },
      reviews,
    },
  };
};

export const reviewServices = {
  createReviewService,
  getMyReviewsService,
};
