"""Structured logging setup with basic secret redaction."""

import logging
from typing import Any

_SENSITIVE_KEYS = ("api_key", "authorization", "token", "secret", "password")


def redact_dict(payload: dict[str, Any]) -> dict[str, Any]:
    """Return a shallow copy with sensitive keys redacted."""
    sanitized: dict[str, Any] = {}
    for key, value in payload.items():
        if any(marker in key.lower() for marker in _SENSITIVE_KEYS):
            sanitized[key] = "***REDACTED***"
        else:
            sanitized[key] = value
    return sanitized


def configure_logging(level: str = "INFO") -> None:
    """Configure root logging format once."""
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )


def get_logger(name: str) -> logging.Logger:
    """Return a module-scoped logger."""
    return logging.getLogger(name)
