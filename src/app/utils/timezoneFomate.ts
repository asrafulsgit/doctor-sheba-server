import { addMinutes, addHours, format, parseISO } from "date-fns";

const DHAKA_UTC_OFFSET_HOURS = 6; // Bangladesh Standard Time, fixed offset, no DST

export const buildDhakaDateTimeAsUtc = (
  date: Date,
  hour: number,
  minute: number,
) => {
  const dateStr = format(date, "yyyy-MM-dd");

  const utcMidnight = new Date(`${dateStr}T00:00:00.000Z`);

  const asIfUtc = addMinutes(addHours(utcMidnight, hour), minute);

  return addHours(asIfUtc, -DHAKA_UTC_OFFSET_HOURS);
};

export const parseTimeTo24Hour = (time: string) => {
  const cleaned = time.trim().toUpperCase();

  const match = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);

  if (!match) {
    throw new Error(`Invalid time format: ${time}`);
  }

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3];

  if (minute > 59) {
    throw new Error(`Invalid time: ${time}`);
  }

  if (meridiem) {
    if (hour < 1 || hour > 12) {
      throw new Error(`Invalid time: ${time}`);
    }

    if (meridiem === "PM" && hour !== 12) {
      hour += 12;
    }

    if (meridiem === "AM" && hour === 12) {
      hour = 0;
    }
  } else if (hour > 23) {
    throw new Error(`Invalid time: ${time}`);
  }

  return { hour, minute };
};
