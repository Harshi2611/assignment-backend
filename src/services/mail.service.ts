import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT) || 587,
  secure: Number(process.env.MAIL_PORT) === 465,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
});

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
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,

      subject: `You're invited to join ${organizationName}`,

      text: `
${invitedByName} invited you to join ${organizationName}.

Accept your invitation:
${inviteLink}

This invitation expires at ${expiresAt.toUTCString()}.
      `,

      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 0 auto;
          padding: 24px;
        ">
          <h2>You're invited!</h2>

          <p>
            <strong>${invitedByName}</strong> invited you to join
            <strong>${organizationName}</strong>.
          </p>

          <p>
            Click the button below to accept your invitation.
          </p>

          <p>
            <a
              href="${inviteLink}"
              style="
                display: inline-block;
                padding: 12px 20px;
                background-color: #2563eb;
                color: #ffffff;
                text-decoration: none;
                border-radius: 6px;
              "
            >
              Accept Invitation
            </a>
          </p>

          <p>
            Or copy and paste this link into your browser:
          </p>

          <p>
            <a href="${inviteLink}">
              ${inviteLink}
            </a>
          </p>

          <p>
            This invitation expires at
            <strong>${expiresAt.toUTCString()}</strong>.
          </p>

          <p>
            If you didn't expect this invitation, you can safely ignore
            this email.
          </p>
        </div>
      `,
    });
  },
};
