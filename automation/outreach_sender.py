from __future__ import annotations

import argparse
import os
import smtplib
from email.message import EmailMessage
from pathlib import Path
from string import Template

import requests
from tenacity import retry, stop_after_attempt, wait_fixed

from common import OUTPUT_DIR, configure_logging, env_bool, read_csv_rows, slugify, utc_now_iso, write_csv_rows


LOGGER = configure_logging("outreach_sender", "outreach_sender.log")
REPORT_FIELDS = [
    "channel",
    "company_name",
    "recipient",
    "status",
    "details",
    "sent_at",
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Preview or send outreach messages.")
    parser.add_argument("--leads-file", required=True, help="Input leads CSV.")
    parser.add_argument("--template-file", required=True, help="Message template file.")
    parser.add_argument(
        "--channel",
        choices=["email", "sms"],
        default="email",
        help="Channel to process.",
    )
    parser.add_argument("--limit", type=int, default=5, help="Maximum number of leads to process.")
    parser.add_argument(
        "--report-file",
        default=str(OUTPUT_DIR / "send_report.csv"),
        help="CSV file for the send report.",
    )
    parser.add_argument(
        "--preview-dir",
        default=str(OUTPUT_DIR / "previews"),
        help="Directory for dry-run previews.",
    )
    return parser.parse_args()


def load_template(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def build_context(lead: dict[str, str]) -> dict[str, str]:
    return {
        "company_name": lead.get("company_name", ""),
        "contact_name": lead.get("contact_name") or "there",
        "email": lead.get("email", ""),
        "phone": lead.get("phone", ""),
        "niche": lead.get("niche", ""),
        "notes": lead.get("notes", ""),
        "sender_name": os.getenv("OUTREACH_SENDER_NAME", "RelayOps"),
        "sender_email": os.getenv("OUTREACH_SENDER_EMAIL", "founder@relayops.co"),
        "booking_link": os.getenv(
            "OUTREACH_BOOKING_LINK", "https://cal.com/relayops/intro"
        ),
    }


def render_message(template_text: str, context: dict[str, str]) -> tuple[str, str]:
    template = Template(template_text)
    rendered = template.safe_substitute(context).strip()

    first_line, _, remainder = rendered.partition("\n")
    if first_line.lower().startswith("subject:"):
        subject = first_line.split(":", 1)[1].strip()
        body = remainder.strip()
    else:
        subject = "RelayOps outreach"
        body = rendered
    return subject, body


def preview_message(preview_dir: Path, channel: str, lead: dict[str, str], subject: str, body: str) -> str:
    preview_dir.mkdir(parents=True, exist_ok=True)
    recipient = lead.get("email") if channel == "email" else lead.get("phone")
    file_name = f"{channel}-{slugify(lead.get('company_name', 'lead'))}-{slugify(recipient or 'preview')}.txt"
    path = preview_dir / file_name
    contents = f"Subject: {subject}\n\n{body}\n"
    path.write_text(contents, encoding="utf-8")
    return str(path)


@retry(wait=wait_fixed(2), stop=stop_after_attempt(3))
def send_via_smtp(recipient: str, subject: str, body: str) -> None:
    host = os.getenv("SMTP_HOST")
    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASS")
    from_email = os.getenv("SMTP_FROM_EMAIL", username or "founder@relayops.co")

    if not all([host, username, password]):
        raise RuntimeError("SMTP configuration is incomplete.")

    message = EmailMessage()
    message["From"] = from_email
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(body)

    with smtplib.SMTP(host, port, timeout=20) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


@retry(wait=wait_fixed(2), stop=stop_after_attempt(3))
def send_via_sendgrid(recipient: str, subject: str, body: str) -> None:
    api_key = os.getenv("SENDGRID_API_KEY")
    from_email = os.getenv("SENDGRID_FROM_EMAIL", "founder@relayops.co")
    if not api_key:
        raise RuntimeError("SENDGRID_API_KEY is missing.")

    response = requests.post(
        "https://api.sendgrid.com/v3/mail/send",
        timeout=20,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        json={
            "personalizations": [{"to": [{"email": recipient}]}],
            "from": {"email": from_email},
            "subject": subject,
            "content": [{"type": "text/plain", "value": body}],
        },
    )
    response.raise_for_status()


@retry(wait=wait_fixed(2), stop=stop_after_attempt(3))
def send_via_twilio(recipient: str, body: str) -> None:
    account_sid = os.getenv("TWILIO_ACCOUNT_SID")
    auth_token = os.getenv("TWILIO_AUTH_TOKEN")
    from_number = os.getenv("TWILIO_FROM_NUMBER")
    if not all([account_sid, auth_token, from_number]):
        raise RuntimeError("Twilio configuration is incomplete.")

    response = requests.post(
        f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json",
        timeout=20,
        auth=(account_sid, auth_token),
        data={
            "From": from_number,
            "To": recipient,
            "Body": body,
        },
    )
    response.raise_for_status()


def main() -> None:
    args = parse_args()
    leads = read_csv_rows(Path(args.leads_file))[: args.limit]
    template_text = load_template(Path(args.template_file))
    send_enabled = env_bool("SEND_ENABLED", default=False)
    preview_dir = Path(args.preview_dir)

    report_rows: list[dict[str, str]] = []

    for lead in leads:
        recipient = lead.get("email") if args.channel == "email" else lead.get("phone")
        if not recipient:
            report_rows.append(
                {
                    "channel": args.channel,
                    "company_name": lead.get("company_name", ""),
                    "recipient": "",
                    "status": "skipped",
                    "details": f"Missing {args.channel} recipient field",
                    "sent_at": utc_now_iso(),
                }
            )
            continue

        subject, body = render_message(template_text, build_context(lead))

        try:
            if not send_enabled:
                preview_path = preview_message(preview_dir, args.channel, lead, subject, body)
                status = "dry_run"
                details = f"Preview saved to {preview_path}"
            elif args.channel == "email":
                if os.getenv("SENDGRID_API_KEY"):
                    send_via_sendgrid(recipient, subject, body)
                else:
                    send_via_smtp(recipient, subject, body)
                status = "sent"
                details = "Email delivered via configured provider"
            else:
                send_via_twilio(recipient, body)
                status = "sent"
                details = "SMS sent via Twilio"

            LOGGER.info("%s %s -> %s", args.channel, status, recipient)
            report_rows.append(
                {
                    "channel": args.channel,
                    "company_name": lead.get("company_name", ""),
                    "recipient": recipient,
                    "status": status,
                    "details": details,
                    "sent_at": utc_now_iso(),
                }
            )
        except Exception as error:
            LOGGER.warning("Failed to process %s: %s", recipient, error)
            report_rows.append(
                {
                    "channel": args.channel,
                    "company_name": lead.get("company_name", ""),
                    "recipient": recipient,
                    "status": "failed",
                    "details": str(error),
                    "sent_at": utc_now_iso(),
                }
            )

    write_csv_rows(Path(args.report_file), report_rows, REPORT_FIELDS)
    LOGGER.info("Report saved to %s", args.report_file)


if __name__ == "__main__":
    main()
