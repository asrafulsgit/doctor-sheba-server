import cron from "node-cron";
import { appointmentServices } from "../modules/appointment/appointment.services";

let isRunning = false;

cron.schedule("* * * * *", async () => {
  if (isRunning) {
    console.log("Appointment cron skipped: previous execution still running");
    return;
  }

  isRunning = true;

  try {
    const jobs = [
      {
        name: "Cancel unpaid appointments",
        service: appointmentServices.cancelUnpaidAppointmentsService,
      },
      {
        name: "Check expired appointment attendance",
        service: appointmentServices.checkExpiredAppointmentsAttendanceService,
      },
      {
        name: "Recover missing meeting jobs",
        service: appointmentServices.recoverMissingMeetingJobsService,
      },
      {
        name: "Check stale in-progress appointments",
        service: appointmentServices.checkStaleInProgressAppointmentsService,
      },
    ];

    for (const job of jobs) {
      try {
        const result = await job.service();

        console.log(`[CRON SUCCESS] ${job.name}`, result ?? "");
      } catch (error: any) {
        console.error(`[CRON ERROR] ${job.name}:`, error.message);
      }
    }

    console.log("Appointment cron job completed");
  } finally {
    isRunning = false;
  }
});
