"""Standalone sentinel-guard SDK for web-scraping & multi-agent workflows."""

from .client import SentinelGuard, SentinelPolicyError

__all__ = ["SentinelGuard", "SentinelPolicyError"]
__version__ = "0.1.0"
