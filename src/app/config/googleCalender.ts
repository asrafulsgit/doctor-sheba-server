import { google } from "googleapis";
import { envVars } from ".";

export const oauth2Client = new google.auth.OAuth2(
  envVars.GOOGLE_CLIENT_ID,
  envVars.GOOGLE_CLIENT_SECRET,
  envVars.GOOGLE_REDIRECT_URI,
);

oauth2Client.setCredentials({
  refresh_token: envVars.GOOGLE_REFRESH_TOKEN,
});

export const calendar = google.calendar({
  version: "v3",
  auth: oauth2Client,
});