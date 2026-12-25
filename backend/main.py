"""FastAPI entrypoint for the TrustGraph live TLS scanner service."""

from __future__ import annotations

import os
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from scanner import detect_openssl, scan_domain

app = FastAPI(
    title="TrustGraph Live TLS Scanner API",
    version="1.0.0",
    description=(
        "Lightweight SSRF-safe TLS handshake probe for inspecting negotiated protocol versions, "
        "key exchange groups (including X25519MLKEM768 on OpenSSL 3.5+), and X.509 leaf certificates."
    ),
)

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "*")
allowed_origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins else ["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class ScanRequest(BaseModel):
    domain: str = Field(..., min_length=3, max_length=255, examples=["github.com"])


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    cap = detect_openssl()
    return {
        "status": "ok",
        "service": "trustgraph-tls-scanner",
        "openssl_version": cap.version_text,
        "openssl_available": cap.available,
        "pqc_probe_capable": cap.supports_mlkem,
    }


@app.post("/api/scan")
def scan_endpoint_post(payload: ScanRequest) -> dict[str, Any]:
    try:
        return scan_domain(payload.domain)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail=f"TLS handshake timed out: {exc}") from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not complete live TLS probe for '{payload.domain}': {exc}",
        ) from exc


@app.get("/api/scan")
def scan_endpoint_get(domain: str = Query(..., min_length=3, max_length=255)) -> dict[str, Any]:
    try:
        return scan_domain(domain)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail=f"TLS handshake timed out: {exc}") from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not complete live TLS probe for '{domain}': {exc}",
        ) from exc
