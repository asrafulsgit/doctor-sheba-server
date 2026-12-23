import { Request, Response, Router } from "express";
import { oauth2Client } from "../../../config/googleCalender";

const router = Router();
router.get("/google", async (req: Request, res: Response) => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/meetings.space.settings",
    ],
  });

  res.redirect(authUrl);
});
router.get("/api/google/callback", async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;

    const { tokens } = await oauth2Client.getToken(code);

    console.log("REFRESH TOKEN:", tokens.refresh_token);

    res.send("Google authorization successful! Check your backend console.");
  } catch (error) {
    console.error("Google OAuth error:", error);
    res.status(500).send("Google authorization failed");
  }
});

export const googleRouter = router;
