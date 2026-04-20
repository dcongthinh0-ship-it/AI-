from __future__ import annotations

import argparse
import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from tenacity import retry, stop_after_attempt, wait_fixed

from common import OUTPUT_DIR, configure_logging, read_csv_rows, utc_now_iso, write_csv_rows


LOGGER = configure_logging("leads_collector", "leads_collector.log")
LEAD_FIELDS = [
    "company_name",
    "website",
    "contact_name",
    "email",
    "phone",
    "source_url",
    "niche",
    "notes",
    "collected_at",
]
EMAIL_PATTERN = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.IGNORECASE)
PHONE_PATTERN = re.compile(r"(\+?\d[\d\-\s\(\)]{7,}\d)")


@dataclass
class LeadSource:
    website: str
    source_url: str
    niche: str
    notes: str


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Collect public B2B leads into a CSV file.")
    parser.add_argument("--keyword", default="", help="Search keyword for SerpAPI discovery.")
    parser.add_argument("--location", default="", help="Optional location to combine with the keyword.")
    parser.add_argument(
        "--source-file",
        default=str(Path("automation") / "sample_public_urls.csv"),
        help="CSV file containing public business URLs when not using SerpAPI.",
    )
    parser.add_argument(
        "--output",
        default=str(OUTPUT_DIR / "leads.csv"),
        help="Output CSV path for collected leads.",
    )
    parser.add_argument("--limit", type=int, default=10, help="Maximum number of URLs to process.")
    parser.add_argument("--niche", default="ai automation", help="Default niche label.")
    return parser.parse_args()


def load_sources(source_file: Path, default_niche: str, limit: int) -> list[LeadSource]:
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
                niche=row.get("niche") or default_niche,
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
            "User-Agent": "RelayOpsLeadCollector/0.1 (+https://relayops.local)",
        },
    )
    response.raise_for_status()
    return response.text


def discover_sources_from_serpapi(keyword: str, location: str, limit: int, default_niche: str) -> list[LeadSource]:
    serpapi_key = os.getenv("SERPAPI_KEY")
    if not serpapi_key:
        raise RuntimeError("SERPAPI_KEY is not configured.")

    query = " ".join(part for part in [keyword, location] if part).strip()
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
                niche=default_niche,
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

    return urlparse(url).netloc.replace("www.", "")


def extract_first_match(pattern: re.Pattern[str], text: str) -> str:
    match = pattern.search(text)
    return match.group(0).strip() if match else ""


def build_lead(source: LeadSource, page_text: str, soup: BeautifulSoup) -> dict[str, str]:
    company_name = extract_company_name(soup, source.website)
    email = extract_first_match(EMAIL_PATTERN, page_text)
    phone = extract_first_match(PHONE_PATTERN, page_text)
    notes = source.notes
    if not email and not phone:
        notes = f"{notes}; no explicit email or phone found on the fetched page"

    return {
        "company_name": company_name,
        "website": source.website,
        "contact_name": "",
        "email": email,
        "phone": phone,
        "source_url": source.source_url,
        "niche": source.niche,
        "notes": notes,
        "collected_at": utc_now_iso(),
    }


def collect_leads(sources: Iterable[LeadSource]) -> list[dict[str, str]]:
    leads: list[dict[str, str]] = []
    seen_websites: set[str] = set()

    for source in sources:
        if source.website in seen_websites:
            continue

        try:
            html = fetch_text(source.website)
            soup = BeautifulSoup(html, "html.parser")
            page_text = soup.get_text(" ", strip=True)
            leads.append(build_lead(source, page_text, soup))
            seen_websites.add(source.website)
        except Exception as error:
            LOGGER.warning("Failed to process %s: %s", source.website, error)

    return leads


def main() -> None:
    args = parse_args()
    output_path = Path(args.output)

    try:
        if args.keyword:
            sources = discover_sources_from_serpapi(
                keyword=args.keyword,
                location=args.location,
                limit=args.limit,
                default_niche=args.niche,
            )
        else:
            sources = load_sources(Path(args.source_file), args.niche, args.limit)

        leads = collect_leads(sources)
        write_csv_rows(output_path, leads, LEAD_FIELDS)
        LOGGER.info("Saved %s leads to %s", len(leads), output_path)
    except Exception as error:
        LOGGER.exception("Lead collection failed: %s", error)
        raise SystemExit(1) from error


if __name__ == "__main__":
    main()
