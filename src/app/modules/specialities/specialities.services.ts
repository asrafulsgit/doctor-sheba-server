import { deleteCloudinaryImage } from "../../config/cloudinary";
import httpStatus from "http-status";
import AppError from "../../errorHelpers/appError";
import { prisma } from "../../shared/prisma";
import { UpdateSpecialityInput } from "./specialities.validation";
import QueryBuilder from "../../utils/queryBuilder";

const createSpecialitieService = async (payload: {
  title: string;
  icon: string;
}) => {
  const result = await prisma.specialities.create({
    data: payload,
  });

  return result;
};

const getSpecialitiesService = async (query: Record<string, any>) => {
  const { page, limit } = query;
  const queryBuilder = new QueryBuilder(query);

  const { where, options } = queryBuilder
    .search(["title"])
    .pagination()
    .build();
  
  const [specialties, total] = await Promise.all([
    prisma.specialities.findMany({
      where,
      ...options,
    }),

    prisma.specialities.count({
      where,
    }),
  ]);

  return {
    meta: {
      total,
      page: Number(page) || 1,
      limit: Number(limit) || 10,
      totalPages: Math.ceil(total / (Number(limit) || 10)),
    },
    data: specialties,
  };
};

const updateSpecialitieService = async (
  id: string,
  payload: UpdateSpecialityInput,
) => {
  return await prisma.specialities.update({
    where: { id },
    data: payload,
  });
};

const deleteSpecialitieService = async (id: string) => {
  const doctorAssignments = await prisma.doctorSpecialities.count({
    where: {
      specialitiesId: id,
    },
  });

  if (doctorAssignments > 0) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Cannot delete this speciality because one or more doctors are assigned to it",
    );
  }

  const result = await prisma.specialities.delete({
    where: {
      id,
    },
  });

  return result;
};

export const specialitiesServices = {
  createSpecialitieService,
  getSpecialitiesService,
  updateSpecialitieService,
  deleteSpecialitieService,
};
