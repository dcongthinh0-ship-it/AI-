from __future__ import annotations

import argparse
import os
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from tenacity import retry, stop_after_attempt, wait_fixed

from common import (
    OUTPUT_DIR,
    configure_logging,
    read_csv_rows,
    split_csv_field,
    utc_now_iso,
    write_csv_rows,
)


LOGGER = configure_logging("leads_collector", "leads_collector.log")
LEAD_FIELDS = [
    "company_name",
    "website",
    "domain",
    "dedupe_key",
    "contact_name",
    "contact_title",
    "email",
    "phone",
    "region",
    "niche",
    "keywords",
    "tags",
    "lead_score",
    "lead_tier",
    "score_reason",
    "source_type",
    "source_url",
    "status",
    "notes",
    "collected_at",
    "last_reviewed_at",
]
EMAIL_PATTERN = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.IGNORECASE)
PHONE_PATTERN = re.compile(r"(\+?\d[\d\-\s\(\)]{7,}\d)")
FREE_EMAIL_DOMAINS = {"gmail.com", "yahoo.com", "hotmail.com", "outlook.com"}
BUYING_SIGNAL_TERMS = ["demo", "book", "contact sales", "contact us", "enterprise"]


@dataclass
class LeadSource:
    website: str
    source_url: str
    source_type: str
    niche: str
    region: str
    keywords: list[str]
    tags: list[str]
    contact_name: str
    contact_title: str
    email: str
    phone: str
    notes: str


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Collect public B2B leads into a CSV file.")
    parser.add_argument("--keyword", default="", help="Single keyword phrase for search discovery.")
    parser.add_argument(
        "--keywords",
        default=os.getenv("DEFAULT_LEAD_KEYWORDS", ""),
        help="Comma-separated keyword list for scoring and discovery.",
    )
    parser.add_argument(
        "--location",
        default=os.getenv("DEFAULT_LEAD_LOCATION", ""),
        help="Optional search location to combine with keyword discovery.",
    )
    parser.add_argument(
        "--region",
        default=os.getenv("DEFAULT_LEAD_REGION", ""),
        help="Region label saved on each output row.",
    )
    parser.add_argument(
        "--source-file",
        default=str(Path("automation") / "sample_public_urls.csv"),
        help="CSV file containing public business URLs and optional seed contacts.",
    )
    parser.add_argument(
        "--output",
        default=str(OUTPUT_DIR / "leads.csv"),
        help="Output CSV path for collected leads.",
    )
    parser.add_argument(
        "--existing-file",
        default="",
        help="Optional existing leads CSV used for deduplication.",
    )
    parser.add_argument("--limit", type=int, default=10, help="Maximum number of URLs to process.")
    parser.add_argument(
        "--niche",
        default=os.getenv("DEFAULT_LEAD_NICHE", "ai automation"),
        help="Default niche label.",
    )
    parser.add_argument("--min-score", type=int, default=0, help="Minimum score to keep.")
    return parser.parse_args()


def normalize_domain(url: str) -> str:
    return urlparse(url).netloc.replace("www.", "").lower()


def build_dedupe_key(email: str, website: str) -> str:
    return email.lower() if email else normalize_domain(website)


def combine_keywords(keyword: str, keywords: str) -> list[str]:
    combined = split_csv_field(keywords)
    if keyword.strip():
        combined.extend(split_csv_field(keyword))
    return list(dict.fromkeys(item.lower() for item in combined))


def load_existing_keys(existing_file: Path) -> set[str]:
    if not existing_file.exists():
        return set()

    rows = read_csv_rows(existing_file)
    keys = set()
    for row in rows:
        dedupe_key = row.get("dedupe_key") or build_dedupe_key(
            row.get("email", ""), row.get("website", "")
        )
        if dedupe_key:
            keys.add(dedupe_key)
    return keys


def load_sources(source_file: Path, default_niche: str, default_region: str, default_keywords: list[str], limit: int) -> list[LeadSource]:
    rows = read_csv_rows(source_file)
    sources: list[LeadSource] = []

    for row in rows[:limit]:
        website = row.get("website") or row.get("source_url") or ""
        source_url = row.get("source_url") or website
        if not website:
            continue

        sources.append(
            LeadSource(
                website=website,
                source_url=source_url,
                source_type=row.get("source_type") or "manual_seed",
                niche=row.get("niche") or default_niche,
                region=row.get("region") or default_region,
                keywords=split_csv_field(row.get("keywords", "")) or default_keywords,
                tags=split_csv_field(row.get("tags", "")),
                contact_name=row.get("contact_name", ""),
                contact_title=row.get("contact_title", ""),
                email=row.get("email", "").lower(),
                phone=row.get("phone", ""),
                notes=row.get("notes") or "public webpage seed",
            )
        )

    return sources


@retry(wait=wait_fixed(2), stop=stop_after_attempt(3))
def fetch_text(url: str) -> str:
    LOGGER.info("Fetching %s", url)
    response = requests.get(
        url,
        timeout=15,
        headers={
            "User-Agent": "RelayOpsLeadCollector/0.2 (+https://relayops.local)",
        },
    )
    response.raise_for_status()
    return response.text


def discover_sources_from_serpapi(keywords: list[str], location: str, limit: int, default_niche: str, default_region: str) -> list[LeadSource]:
    serpapi_key = os.getenv("SERPAPI_KEY")
    if not serpapi_key:
        raise RuntimeError("SERPAPI_KEY is not configured.")

    query = " ".join(part for part in [", ".join(keywords), location] if part).strip()
    response = requests.get(
        "https://serpapi.com/search.json",
        timeout=20,
        params={
            "engine": "google",
            "q": query,
            "api_key": serpapi_key,
            "num": limit,
        },
    )
    response.raise_for_status()
    payload = response.json()
    sources: list[LeadSource] = []
    for item in payload.get("organic_results", [])[:limit]:
        link = item.get("link")
        if not link:
            continue
        sources.append(
            LeadSource(
                website=link,
                source_url=link,
                source_type="serpapi",
                niche=default_niche,
                region=default_region,
                keywords=keywords,
                tags=["serpapi"],
                contact_name="",
                contact_title="",
                email="",
                phone="",
                notes=f"SerpAPI result for: {query}",
            )
        )
    return sources


def extract_company_name(soup: BeautifulSoup, url: str) -> str:
    title = soup.title.string.strip() if soup.title and soup.title.string else ""
    if title:
        return title.split("|")[0].split("-")[0].strip()

    heading = soup.find(["h1", "h2"])
    if heading and heading.get_text(strip=True):
        return heading.get_text(strip=True)

    return normalize_domain(url)


def extract_first_match(pattern: re.Pattern[str], text: str) -> str:
    match = pattern.search(text)
    return match.group(0).strip() if match else ""


def lead_tier_from_score(score: int) -> str:
    if score >= 80:
        return "A"
    if score >= 60:
        return "B"
    return "C"


def score_lead(source: LeadSource, page_text: str, company_name: str, email: str, phone: str) -> tuple[int, list[str], list[str], str]:
    score = 25
    tags = list(source.tags)
    reasons = ["public-source"]
    lowered_text = page_text.lower()
    keyword_hits = [keyword for keyword in source.keywords if keyword and keyword.lower() in lowered_text]

    if company_name:
        score += 10
        reasons.append("company-detected")

    if email:
        score += 20
        domain = email.split("@")[-1].lower()
        if domain not in FREE_EMAIL_DOMAINS:
            score += 10
            reasons.append("work-email")
        else:
            reasons.append("email-present")
        tags.append("email")

    if phone:
        score += 8
        reasons.append("phone-present")
        tags.append("phone")

    if keyword_hits:
        score += 15
        reasons.append(f"keyword-match:{'|'.join(keyword_hits[:3])}")
        tags.append("keyword-match")

    if any(term in lowered_text for term in BUYING_SIGNAL_TERMS):
        score += 10
        reasons.append("buying-signal-page")
        tags.append("buying-signal")

    if "/demo" in source.source_url or "contact-sales" in source.source_url:
        score += 6
        reasons.append("conversion-url")
        tags.append("conversion-page")

    unique_tags = list(dict.fromkeys(tag for tag in tags if tag))
    normalized_score = min(score, 100)
    status = "priority_review" if normalized_score >= 80 else "review" if normalized_score >= 55 else "monitor"
    return normalized_score, unique_tags, reasons, status


def build_lead(source: LeadSource, page_text: str, soup: BeautifulSoup) -> dict[str, str]:
    company_name = extract_company_name(soup, source.website)
    extracted_email = extract_first_match(EMAIL_PATTERN, page_text)
    extracted_phone = extract_first_match(PHONE_PATTERN, page_text)
    email = source.email or extracted_email.lower()
    phone = source.phone or extracted_phone
    score, tags, reasons, status = score_lead(source, page_text, company_name, email, phone)
    notes = source.notes

    if not email and not phone:
        notes = f"{notes}; no explicit contact details found on the fetched page"

    domain = normalize_domain(source.website)
    dedupe_key = build_dedupe_key(email, source.website)

    return {
        "company_name": company_name,
        "website": source.website,
        "domain": domain,
        "dedupe_key": dedupe_key,
        "contact_name": source.contact_name,
        "contact_title": source.contact_title,
        "email": email,
        "phone": phone,
        "region": source.region,
        "niche": source.niche,
        "keywords": ", ".join(source.keywords),
        "tags": ", ".join(tags),
        "lead_score": str(score),
        "lead_tier": lead_tier_from_score(score),
        "score_reason": "; ".join(reasons),
        "source_type": source.source_type,
        "source_url": source.source_url,
        "status": status,
        "notes": notes,
        "collected_at": utc_now_iso(),
        "last_reviewed_at": "",
    }


def collect_leads(sources: list[LeadSource], existing_keys: set[str], min_score: int) -> list[dict[str, str]]:
    leads: list[dict[str, str]] = []
    seen_keys = set(existing_keys)

    for source in sources:
        try:
            html = fetch_text(source.website)
            soup = BeautifulSoup(html, "html.parser")
            page_text = soup.get_text(" ", strip=True)
            lead = build_lead(source, page_text, soup)

            if int(lead["lead_score"]) < min_score:
                LOGGER.info("Skipping %s due to score threshold", source.website)
                continue

            if lead["dedupe_key"] in seen_keys:
                LOGGER.info("Skipping duplicate lead %s", lead["dedupe_key"])
                continue

            leads.append(lead)
            seen_keys.add(lead["dedupe_key"])
        except Exception as error:
            LOGGER.warning("Failed to process %s: %s", source.website, error)

    return leads


def main() -> None:
    args = parse_args()
    output_path = Path(args.output)
    keywords = combine_keywords(args.keyword, args.keywords)
    existing_file = Path(args.existing_file) if args.existing_file else output_path

    try:
        if keywords and os.getenv("SERPAPI_KEY") and args.keyword:
            sources = discover_sources_from_serpapi(
                keywords=keywords,
                location=args.location,
                limit=args.limit,
                default_niche=args.niche,
                default_region=args.region,
            )
        else:
            sources = load_sources(
                Path(args.source_file),
                default_niche=args.niche,
                default_region=args.region,
                default_keywords=keywords,
                limit=args.limit,
            )

        existing_keys = load_existing_keys(existing_file)
        leads = collect_leads(sources, existing_keys=existing_keys, min_score=args.min_score)
        write_csv_rows(output_path, leads, LEAD_FIELDS)
        LOGGER.info("Saved %s leads to %s", len(leads), output_path)
    except Exception as error:
        LOGGER.exception("Lead collection failed: %s", error)
        raise SystemExit(1) from error


if __name__ == "__main__":
    main()
