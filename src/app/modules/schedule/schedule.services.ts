import { addDays, addMinutes, addHours, format, parseISO } from "date-fns";
import { prisma } from "../../shared/prisma";
import QueryBuilder from "../../utils/queryBuilder";
import {
  buildDhakaDateTimeAsUtc,
  parseTimeTo24Hour,
} from "../../utils/timezoneFomate";

const createScheduleService = async (payload: Record<string, string>) => {
  const { startDate, endDate, startTime, endTime } = payload;
   
  const currentDate = parseISO(startDate);
  const lastDate = parseISO(endDate);
  const end = parseTimeTo24Hour(endTime);
  const intervalTime = 30;
  const schedules = [];
  const now = new Date();

  const start = parseTimeTo24Hour(startTime);
  const endHour = end.hour === 0 && end.minute === 0 ? 24 : end.hour;

  // Validate working time
  const startMinutes = start.hour * 60 + start.minute;
  const endMinutes = endHour * 60 + end.minute;
   
  if (startMinutes >= endMinutes) {
    throw new Error("Start time must be before end time");
  }

  let current = currentDate;

  while (current <= lastDate) {
    const dayStartDateTime = buildDhakaDateTimeAsUtc(
      current,
      start.hour,
      start.minute,
    );

    const dayEndDateTime = buildDhakaDateTimeAsUtc(
      current,
      end.hour,
      end.minute,
    );

    let cursor = dayStartDateTime;

    while (cursor < dayEndDateTime) {
      const slotStartDateTime = new Date(cursor);

      const slotEndDateTime = addMinutes(slotStartDateTime, intervalTime);

      if (slotEndDateTime > dayEndDateTime) {
        break;
      }

      if (slotStartDateTime < now) {
        cursor = addMinutes(cursor, intervalTime);
        continue;
      }

      const isExistSchedule = await prisma.schedule.findFirst({
        where: {
          startDateTime: slotStartDateTime,
          endDateTime: slotEndDateTime,
        },
      });

      if (!isExistSchedule) {
        const newSchedule = await prisma.schedule.create({
          data: {
            startDateTime: slotStartDateTime,
            endDateTime: slotEndDateTime,
          },
        });

        schedules.push(newSchedule);
      }

      cursor = addMinutes(cursor, intervalTime);
    }

    current = addDays(current, 1);
  }

  return schedules;
};

const getSchedulesService = async (query: Record<string, any>) => {
  const {
    startDate,
    endDate,
    sortBy = "startDateTime",
    sortOrder = "asc",
    page,
    limit = 30,
  } = query;

  const queryBuilder = new QueryBuilder({ ...query, sortBy, sortOrder, limit })
    .sort()
    .pagination()
    .build();

  const where: any = { ...queryBuilder.where };

  if (startDate || endDate || !startDate) {
    where.startDateTime = {};

    if (startDate) {
      where.startDateTime.gte = new Date(startDate);
    } else {
      where.startDateTime.gte = new Date();
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      where.startDateTime.lte = end;
    }
  }

  const schedules = await prisma.schedule.findMany({
    where: {
      ...where,
    },
    ...queryBuilder.options,
  });

  const total = await prisma.schedule.count({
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
    data: schedules,
  };
};

export const scheduleServices = {
  createScheduleService,
  getSchedulesService,
};
