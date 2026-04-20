from __future__ import annotations

import argparse
import os
import smtplib
from email.message import EmailMessage
from pathlib import Path
from string import Template

import requests
from tenacity import retry, stop_after_attempt, wait_fixed

from common import (
    OUTPUT_DIR,
    add_days_iso,
    configure_logging,
    env_bool,
    read_csv_rows,
    slugify,
    split_csv_field,
    utc_now_iso,
    write_csv_rows,
)


LOGGER = configure_logging("outreach_sender", "outreach_sender.log")
REPORT_FIELDS = [
    "campaign_id",
    "stage",
    "channel",
    "provider",
    "company_name",
    "contact_name",
    "recipient",
    "status",
    "details",
    "preview_path",
    "template_file",
    "lead_score",
    "source_url",
    "next_follow_up_at",
    "send_guard",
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
    parser.add_argument(
        "--provider",
        choices=["auto", "smtp", "sendgrid", "twilio"],
        default=os.getenv("OUTREACH_DEFAULT_PROVIDER", "auto"),
        help="Delivery provider. Dry-run mode still honors this for reporting.",
    )
    parser.add_argument(
        "--stage",
        choices=["initial", "followup"],
        default="initial",
        help="Campaign stage label written to reports.",
    )
    parser.add_argument("--campaign-id", default="", help="Optional campaign identifier.")
    parser.add_argument("--limit", type=int, default=5, help="Maximum number of leads to process.")
    parser.add_argument(
        "--status-allowlist",
        default="review,priority_review,new,approved",
        help="Comma-separated lead statuses allowed for processing.",
    )
    parser.add_argument(
        "--followup-days",
        type=int,
        default=3,
        help="Days until the next follow-up reminder is due after the current touch.",
    )
    parser.add_argument(
        "--report-file",
        default="",
        help="Optional CSV file for the send report. Defaults to automation/output/send_report_<campaign>.csv",
    )
    parser.add_argument(
        "--preview-dir",
        default=str(OUTPUT_DIR / "previews"),
        help="Directory for dry-run previews.",
    )
    return parser.parse_args()


def build_campaign_id(explicit_campaign_id: str, stage: str, channel: str) -> str:
    if explicit_campaign_id:
        return explicit_campaign_id
    timestamp = utc_now_iso().replace(":", "").replace("-", "").replace("+00:00", "z")
    return f"{timestamp}-{stage}-{channel}"


def load_template(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def resolve_provider(channel: str, requested_provider: str) -> str:
    if requested_provider != "auto":
        return requested_provider

    if channel == "sms":
        return "twilio"

    return "sendgrid" if os.getenv("SENDGRID_API_KEY") else "smtp"


def build_context(lead: dict[str, str]) -> dict[str, str]:
    return {
        "company_name": lead.get("company_name", ""),
        "contact_name": lead.get("contact_name") or "there",
        "contact_title": lead.get("contact_title", ""),
        "email": lead.get("email", ""),
        "phone": lead.get("phone", ""),
        "niche": lead.get("niche", ""),
        "region": lead.get("region", ""),
        "notes": lead.get("notes", ""),
        "lead_score": lead.get("lead_score", ""),
        "sender_name": os.getenv("OUTREACH_SENDER_NAME", "RelayOps"),
        "sender_email": os.getenv("OUTREACH_SENDER_EMAIL", "founder@relayops.co"),
        "booking_link": os.getenv(
            "OUTREACH_BOOKING_LINK", os.getenv("NEXT_PUBLIC_BOOKING_URL", "https://cal.com/relayops/intro")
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


def preview_message(preview_dir: Path, campaign_id: str, channel: str, lead: dict[str, str], subject: str, body: str) -> str:
    preview_dir.mkdir(parents=True, exist_ok=True)
    recipient = lead.get("email") if channel == "email" else lead.get("phone")
    file_name = f"{campaign_id}-{channel}-{slugify(lead.get('company_name', 'lead'))}-{slugify(recipient or 'preview')}.txt"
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


def send_message(channel: str, provider: str, recipient: str, subject: str, body: str) -> None:
    if channel == "sms":
        send_via_twilio(recipient, body)
        return

    if provider == "sendgrid":
        send_via_sendgrid(recipient, subject, body)
        return

    send_via_smtp(recipient, subject, body)


def main() -> None:
    args = parse_args()
    campaign_id = build_campaign_id(args.campaign_id, args.stage, args.channel)
    leads = read_csv_rows(Path(args.leads_file))[: args.limit]
    template_path = Path(args.template_file)
    template_text = load_template(template_path)
    send_enabled = env_bool("SEND_ENABLED", default=False)
    preview_dir = Path(args.preview_dir)
    allowed_statuses = set(split_csv_field(args.status_allowlist))
    provider = resolve_provider(args.channel, args.provider)
    report_file = (
        Path(args.report_file)
        if args.report_file
        else OUTPUT_DIR / f"send_report_{campaign_id}.csv"
    )

    report_rows: list[dict[str, str]] = []
    seen_recipients: set[str] = set()

    for lead in leads:
        lead_status = lead.get("status", "new")
        if lead_status and lead_status not in allowed_statuses:
            report_rows.append(
                {
                    "campaign_id": campaign_id,
                    "stage": args.stage,
                    "channel": args.channel,
                    "provider": provider,
                    "company_name": lead.get("company_name", ""),
                    "contact_name": lead.get("contact_name", ""),
                    "recipient": "",
                    "status": "skipped",
                    "details": f"Lead status {lead_status!r} not in allowlist",
                    "preview_path": "",
                    "template_file": str(template_path),
                    "lead_score": lead.get("lead_score", ""),
                    "source_url": lead.get("source_url", ""),
                    "next_follow_up_at": "",
                    "send_guard": "status_filter",
                    "sent_at": utc_now_iso(),
                }
            )
            continue

        recipient = lead.get("email") if args.channel == "email" else lead.get("phone")
        if not recipient:
            report_rows.append(
                {
                    "campaign_id": campaign_id,
                    "stage": args.stage,
                    "channel": args.channel,
                    "provider": provider,
                    "company_name": lead.get("company_name", ""),
                    "contact_name": lead.get("contact_name", ""),
                    "recipient": "",
                    "status": "skipped",
                    "details": f"Missing {args.channel} recipient field",
                    "preview_path": "",
                    "template_file": str(template_path),
                    "lead_score": lead.get("lead_score", ""),
                    "source_url": lead.get("source_url", ""),
                    "next_follow_up_at": "",
                    "send_guard": "missing_recipient",
                    "sent_at": utc_now_iso(),
                }
            )
            continue

        if recipient in seen_recipients:
            report_rows.append(
                {
                    "campaign_id": campaign_id,
                    "stage": args.stage,
                    "channel": args.channel,
                    "provider": provider,
                    "company_name": lead.get("company_name", ""),
                    "contact_name": lead.get("contact_name", ""),
                    "recipient": recipient,
                    "status": "skipped",
                    "details": "Duplicate recipient in this batch",
                    "preview_path": "",
                    "template_file": str(template_path),
                    "lead_score": lead.get("lead_score", ""),
                    "source_url": lead.get("source_url", ""),
                    "next_follow_up_at": "",
                    "send_guard": "dedupe",
                    "sent_at": utc_now_iso(),
                }
            )
            continue

        subject, body = render_message(template_text, build_context(lead))
        next_follow_up_at = "" if args.stage == "followup" else add_days_iso(args.followup_days)
        preview_path = ""

        try:
            if not send_enabled:
                preview_path = preview_message(preview_dir, campaign_id, args.channel, lead, subject, body)
                status = "dry_run"
                details = f"Preview saved to {preview_path}"
                send_guard = "SEND_ENABLED=false"
            else:
                send_message(args.channel, provider, recipient, subject, body)
                status = "sent"
                details = f"{args.channel} delivered via {provider}"
                send_guard = "SEND_ENABLED=true"

            LOGGER.info("%s %s -> %s", args.channel, status, recipient)
            report_rows.append(
                {
                    "campaign_id": campaign_id,
                    "stage": args.stage,
                    "channel": args.channel,
                    "provider": provider,
                    "company_name": lead.get("company_name", ""),
                    "contact_name": lead.get("contact_name", ""),
                    "recipient": recipient,
                    "status": status,
                    "details": details,
                    "preview_path": preview_path,
                    "template_file": str(template_path),
                    "lead_score": lead.get("lead_score", ""),
                    "source_url": lead.get("source_url", ""),
                    "next_follow_up_at": next_follow_up_at,
                    "send_guard": send_guard,
                    "sent_at": utc_now_iso(),
                }
            )
            seen_recipients.add(recipient)
        except Exception as error:
            LOGGER.warning("Failed to process %s: %s", recipient, error)
            report_rows.append(
                {
                    "campaign_id": campaign_id,
                    "stage": args.stage,
                    "channel": args.channel,
                    "provider": provider,
                    "company_name": lead.get("company_name", ""),
                    "contact_name": lead.get("contact_name", ""),
                    "recipient": recipient,
                    "status": "failed",
                    "details": str(error),
                    "preview_path": preview_path,
                    "template_file": str(template_path),
                    "lead_score": lead.get("lead_score", ""),
                    "source_url": lead.get("source_url", ""),
                    "next_follow_up_at": next_follow_up_at,
                    "send_guard": "error",
                    "sent_at": utc_now_iso(),
                }
            )

    write_csv_rows(report_file, report_rows, REPORT_FIELDS)
    LOGGER.info("Report saved to %s", report_file)


if __name__ == "__main__":
    main()
