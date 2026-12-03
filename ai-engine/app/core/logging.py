"""Structured logging configuration with secret redaction."""

import logging
import re

_SECRET_PATTERN = re.compile(
    r"(api[_-]?key|authorization|bearer|token|secret)\s*[:=]\s*['\"]?([A-Za-z0-9_\-\.]{6,})['\"]?",
    re.IGNORECASE,
)


def redact_secrets(text: str) -> str:
    """Mask credential-like patterns before emitting log lines."""
    return _SECRET_PATTERN.sub(r"\1=[REDACTED]", text)


def configure_logging(level: str = "INFO") -> None:
    """Configure root logger format and level for the AI Engine."""
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
        force=True,
    )


def get_logger(name: str) -> logging.Logger:
    """Return a module logger."""
    return logging.getLogger(name)
