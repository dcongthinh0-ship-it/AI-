from __future__ import annotations

import argparse
import os
from pathlib import Path

from common import OUTPUT_DIR, configure_logging, read_csv_rows, write_csv_rows


LOGGER = configure_logging("reply_tracker", "reply_tracker.log")
REPLY_REVIEW_FIELDS = [
    "reply_from",
    "company_name",
    "campaign_id",
    "stage",
    "last_sent_at",
    "reply_category",
    "requires_followup",
    "suggested_action",
    "booking_link",
    "received_at",
    "reply_excerpt",
]
FOLLOWUP_QUEUE_FIELDS = [
    "reply_from",
    "company_name",
    "campaign_id",
    "reply_category",
    "suggested_action",
    "booking_link",
    "received_at",
]

POSITIVE_TERMS = ["interested", "sounds good", "let's chat", "book", "demo", "next week"]
NEGATIVE_TERMS = ["not interested", "no thanks", "unsubscribe", "remove me", "stop"]
BOUNCE_TERMS = ["delivery failed", "undeliverable", "mailbox unavailable"]
OOO_TERMS = ["out of office", "away until", "automatic reply", "vacation"]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Match inbox replies against send reports and build a review queue.")
    parser.add_argument(
        "--replies-file",
        default=str(Path("automation") / "sample_replies.csv"),
        help="CSV file of inbox replies exported or maintained manually.",
    )
    parser.add_argument(
        "--send-report",
        default=str(OUTPUT_DIR / "send_report_verify-initial.csv"),
        help="Send report CSV to match replies against.",
    )
    parser.add_argument(
        "--output",
        default=str(OUTPUT_DIR / "reply_review.csv"),
        help="Reply review CSV output path.",
    )
    parser.add_argument(
        "--followup-output",
        default=str(OUTPUT_DIR / "reply_followup_queue.csv"),
        help="Queue CSV containing only replies that need operator action.",
    )
    return parser.parse_args()


def categorize_reply(text: str) -> tuple[str, str]:
    lowered_text = text.lower()

    if any(term in lowered_text for term in BOUNCE_TERMS):
        return "bounce", "Mark the lead as bounced and remove it from future sends."

    if any(term in lowered_text for term in NEGATIVE_TERMS):
        return "not_interested", "Mark the lead as not interested and suppress further outreach."

    if any(term in lowered_text for term in OOO_TERMS):
        return "out_of_office", "Set a later reminder and retry after the away period."

    if any(term in lowered_text for term in POSITIVE_TERMS):
        return "positive", "Reply with the booking link and move the lead to demo scheduling."

    return "manual_review", "Review manually and decide whether to reply or close out."


def build_send_report_index(send_report_rows: list[dict[str, str]]) -> dict[str, dict[str, str]]:
    index: dict[str, dict[str, str]] = {}
    for row in send_report_rows:
        recipient = row.get("recipient", "").lower()
        if recipient and recipient not in index:
            index[recipient] = row
    return index


def build_reply_row(reply: dict[str, str], report_row: dict[str, str] | None, booking_link: str) -> dict[str, str]:
    reply_from = reply.get("reply_from", "").lower()
    body = reply.get("body", "")
    subject = reply.get("subject", "")
    category, suggested_action = categorize_reply(f"{subject}\n{body}")

    return {
        "reply_from": reply_from,
        "company_name": (report_row or {}).get("company_name", ""),
        "campaign_id": (report_row or {}).get("campaign_id", ""),
        "stage": (report_row or {}).get("stage", ""),
        "last_sent_at": (report_row or {}).get("sent_at", ""),
        "reply_category": category,
        "requires_followup": "yes" if category in {"positive", "out_of_office", "manual_review"} else "no",
        "suggested_action": suggested_action,
        "booking_link": booking_link if category == "positive" else "",
        "received_at": reply.get("received_at", ""),
        "reply_excerpt": body[:240].replace("\n", " ").strip(),
    }


def main() -> None:
    args = parse_args()
    send_report_rows = read_csv_rows(Path(args.send_report))
    reply_rows = read_csv_rows(Path(args.replies_file))
    send_report_index = build_send_report_index(send_report_rows)
    booking_link = os.getenv(
        "OUTREACH_BOOKING_LINK",
        os.getenv("NEXT_PUBLIC_BOOKING_URL", "https://cal.com/relayops/intro"),
    )

    review_rows: list[dict[str, str]] = []

    for reply in reply_rows:
        reply_from = reply.get("reply_from", "").lower()
        if not reply_from:
            continue
        review_rows.append(build_reply_row(reply, send_report_index.get(reply_from), booking_link))

    followup_rows = [
        {
            "reply_from": row["reply_from"],
            "company_name": row["company_name"],
            "campaign_id": row["campaign_id"],
            "reply_category": row["reply_category"],
            "suggested_action": row["suggested_action"],
            "booking_link": row["booking_link"],
            "received_at": row["received_at"],
        }
        for row in review_rows
        if row["requires_followup"] == "yes"
    ]

    write_csv_rows(Path(args.output), review_rows, REPLY_REVIEW_FIELDS)
    write_csv_rows(Path(args.followup_output), followup_rows, FOLLOWUP_QUEUE_FIELDS)
    LOGGER.info(
        "Saved %s reply review rows to %s and %s follow-up rows to %s",
        len(review_rows),
        args.output,
        len(followup_rows),
        args.followup_output,
    )


if __name__ == "__main__":
    main()
