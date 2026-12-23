import { envVars } from "../../../config";
import { randomUUID } from "crypto";
import { calendar, oauth2Client } from "../../../config/googleCalender";
interface CreateMeetingInput {
  appointmentId: string;
  doctorName: string;
  doctorEmail: string;
  patientName: string;
  patientEmail: string;
  startTime: Date;
  endTime: Date;
}

export const createGoogleMeet = async (data: CreateMeetingInput) => {
  const response = await calendar.events.insert({
    calendarId: envVars.GOOGLE_CALENDAR_ID || "primary",
    conferenceDataVersion: 1,
    sendUpdates: "all",

    requestBody: {
      summary: `DoctorSheba - ${data.patientName}`,

      description: `
                    Online doctor consultation.

                    Doctor: ${data.doctorName}
                    Patient: ${data.patientName}
                    Appointment ID: ${data.appointmentId}
                  `.trim(),

      start: {
        dateTime: data.startTime.toISOString(),
      },

      end: {
        dateTime: data.endTime.toISOString(),
      },

      attendees: [{ email: data.doctorEmail }, { email: data.patientEmail }],

      conferenceData: {
        createRequest: {
          requestId: randomUUID(),
          conferenceSolutionKey: {
            type: "hangoutsMeet",
          },
        },
      },
    },
  });

  return {
    eventId: response.data.id!,
    meetLink: response.data.hangoutLink ?? null,
    conferenceStatus:
      response.data.conferenceData?.createRequest?.status?.statusCode,
  };
};

export const getGoogleMeet = async (eventId: string) => {
  const response = await calendar.events.get({
    calendarId: process.env.GOOGLE_CALENDAR_ID || "primary",
    eventId,
  });

  const event = response.data;

  const conferenceStatus =
    event.conferenceData?.createRequest?.status?.statusCode;

  const meetLink = event.hangoutLink ?? null;

  if (conferenceStatus !== "success" || !meetLink) {
    return {
      eventId: event.id,
      meetLink: null,
      status: conferenceStatus ?? "pending",
      accessType: null,
    };
  }

  // Configure public access
  const updatedSpace = await makeMeetingPublic(meetLink);

  return {
    eventId: event.id,
    meetLink,
    status: conferenceStatus,
    accessType: updatedSpace?.config?.accessType,
  };
};

export const makeMeetingPublic = async (meetLink: string) => {
  const meetingCode = new URL(meetLink).pathname
    .split("/")
    .filter(Boolean)
    .pop();

  if (!meetingCode) {
    throw new Error("Invalid Google Meet link");
  }

  // Get the Meet space
  const { data: space } = await oauth2Client.request<{ name?: string }>({
    url: `https://meet.googleapis.com/v2/spaces/${meetingCode}`,
    method: "GET",
  });

  if (!space?.name) {
    throw new Error("Google Meet space not found");
  }

  // Allow anyone
  const { data: updatedSpace } = await oauth2Client.request<{
    config?: { accessType?: string };
  }>({
    url: `https://meet.googleapis.com/v2/${space.name}`,
    method: "PATCH",
    params: {
      updateMask: "config.accessType",
    },
    data: {
      config: {
        accessType: "OPEN",
      },
    },
  });

  return updatedSpace;
};
