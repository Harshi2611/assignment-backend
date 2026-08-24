// services/mail.service.ts
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

const ses = new SESClient({ region: process.env.AWS_REGION });

export const mailService = {
  async sendInviteEmail({
    to,
    inviteLink,
    organizationName,
    invitedByName,
    expiresAt,
  }: {
    to: string;
    inviteLink: string;
    organizationName: string;
    invitedByName: string;
    expiresAt: Date;
  }) {
    await ses.send(
      new SendEmailCommand({
        Source: process.env.MAIL_FROM,
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: `You're invited to join ${organizationName}` },
          Body: {
            Html: {
              Data: `
              <p>${invitedByName} invited you to join <strong>${organizationName}</strong>.</p>
              <p><a href="${inviteLink}">Accept invitation</a></p>
              <p>This link expires at ${expiresAt.toUTCString()}.</p>
            `,
            },
          },
        },
      }),
    );
  },
};
