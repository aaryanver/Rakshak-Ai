import io
import re
import uuid
import pandas as pd
from datetime import datetime, timezone
from typing import List, Dict, Any, Tuple
from app.config import settings

REQUIRED_COLUMNS = ["event_type", "status"]
OPTIONAL_COLUMNS = [
    "timestamp", "source_ip", "username", "failed_logins",
    "destination_port", "bytes_transferred", "country", "user_agent"
]

def parse_iso_or_flexible_datetime(val: Any) -> datetime:
    if pd.isna(val) or val is None or str(val).strip() == "":
        return datetime.now(timezone.utc)
    try:
        dt = pd.to_datetime(val, utc=True)
        return dt.to_pydatetime()
    except Exception:
        return datetime.now(timezone.utc)

def clean_int(val: Any, default: int = 0) -> int:
    if pd.isna(val) or val is None:
        return default
    try:
        cleaned = re.sub(r"[^\d\-]", "", str(val))
        return int(float(cleaned)) if cleaned else default
    except Exception:
        return default

def validate_and_parse_csv(file_content: bytes, filename: str) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, Any]]:
    """
    Validates CSV file size, schema, and rows.
    Returns:
        (valid_records, row_errors, summary)
    """
    if len(file_content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise ValueError(f"File size exceeds maximum limit of {settings.MAX_UPLOAD_SIZE_BYTES // (1024*1024)} MB.")

    if not file_content.strip():
        raise ValueError("Uploaded file is empty.")

    try:
        # Detect encoding (strip UTF-8 BOM if present) and support CSV/TXT delimiters
        text_preview = file_content[:2048].decode("utf-8-sig", errors="ignore")
        header_line = next((ln for ln in text_preview.splitlines() if ln.strip()), "")
        sep = ","
        if "," not in header_line:
            for candidate in ("\t", ";", "|"):
                if candidate in header_line:
                    sep = candidate
                    break
        df = pd.read_csv(io.BytesIO(file_content), encoding="utf-8-sig", sep=sep)
    except UnicodeDecodeError:
        try:
            df = pd.read_csv(io.BytesIO(file_content), encoding="latin1", sep=sep)
        except Exception as e:
            raise ValueError(f"Failed to parse log file: {str(e)}")
    except Exception as e:
        raise ValueError(f"Failed to parse log file: {str(e)}")

    if df.empty:
        raise ValueError("The CSV file contains no data rows.")

    if len(df) > settings.MAX_ROWS:
        raise ValueError(f"Row count exceeds maximum allowed limit of {settings.MAX_ROWS} rows.")

    # Normalize column names: lowercase, strip, replace spaces/dashes with underscores
    df.columns = [str(c).strip().lower().replace(" ", "_").replace("-", "_") for c in df.columns]

    # Check for required columns or suitable aliases
    col_mapping = {
        "src_ip": "source_ip",
        "ip": "source_ip",
        "user": "username",
        "action": "event_type",
        "type": "event_type",
        "result": "status",
        "port": "destination_port",
        "dest_port": "destination_port",
        "bytes": "bytes_transferred",
        "failed_attempts": "failed_logins",
        "failures": "failed_logins",
        "time": "timestamp",
        "date": "timestamp"
    }
    df = df.rename(columns=col_mapping)

    # Check required columns
    missing_required = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing_required:
        raise ValueError(f"Missing mandatory CSV columns: {', '.join(missing_required)}. Found columns: {list(df.columns)}")

    valid_records: List[Dict[str, Any]] = []
    row_errors: List[Dict[str, Any]] = []

    for idx, row in df.iterrows():
        row_num = idx + 2  # 1-indexed header + 1
        try:
            event_type = str(row.get("event_type", "")).strip()
            status = str(row.get("status", "")).strip()

            if not event_type or event_type.lower() == "nan":
                row_errors.append({"row": row_num, "error": "Missing or empty event_type"})
                continue

            # Parse optional fields safely
            raw_ts = row.get("timestamp")
            parsed_ts = parse_iso_or_flexible_datetime(raw_ts)

            source_ip = str(row.get("source_ip", "")).strip()
            if pd.isna(row.get("source_ip")) or source_ip.lower() == "nan":
                source_ip = None

            username = str(row.get("username", "")).strip()
            if pd.isna(row.get("username")) or username.lower() == "nan":
                username = None

            failed_logins = clean_int(row.get("failed_logins"), 0)
            if failed_logins < 0:
                failed_logins = 0

            port_val = row.get("destination_port")
            destination_port = None
            if pd.notna(port_val) and str(port_val).strip() != "":
                cleaned_port = clean_int(port_val, -1)
                if 1 <= cleaned_port <= 65535:
                    destination_port = cleaned_port
                else:
                    row_errors.append({"row": row_num, "warning": f"Invalid port {port_val} ignored"})

            bytes_transferred = clean_int(row.get("bytes_transferred"), 0)
            if bytes_transferred < 0:
                bytes_transferred = 0

            country = str(row.get("country", "")).strip()
            if pd.isna(row.get("country")) or country.lower() == "nan":
                country = None

            user_agent = str(row.get("user_agent", "")).strip()
            if pd.isna(row.get("user_agent")) or user_agent.lower() == "nan":
                user_agent = None

            event_record = {
                "id": str(uuid.uuid4()),
                "event_seq": int(row_num),
                "timestamp": parsed_ts,
                "source_ip": source_ip,
                "username": username,
                "event_type": event_type,
                "status": status,
                "failed_logins": failed_logins,
                "destination_port": destination_port,
                "bytes_transferred": bytes_transferred,
                "country": country,
                "user_agent": user_agent,
                "raw_data": row.to_json()
            }
            valid_records.append(event_record)
        except Exception as e:
            row_errors.append({"row": row_num, "error": f"Row processing failed: {str(e)}"})

    summary = {
        "filename": filename,
        "total_rows_read": len(df),
        "valid_records_count": len(valid_records),
        "error_rows_count": len(row_errors),
        "columns_detected": list(df.columns)
    }

    return valid_records, row_errors, summary
