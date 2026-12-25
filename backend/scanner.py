"""
TrustGraph Live TLS & Post-Quantum Readiness Scanner.

Performs real, SSRF-safe TLS handshakes against public HTTPS endpoints to extract:
- Negotiated TLS version and cipher suite
- Negotiated key-exchange group (including hybrid X25519MLKEM768 when OpenSSL 3.5+ is available)
- Leaf X.509 certificate public key algorithm, curve, key size, signature algorithm, issuer, validity
- Handshake latency and honest probe capability metadata
"""

from __future__ import annotations

import hashlib
import ipaddress
import re
import shutil
import socket
import ssl
import subprocess
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any
from urllib.parse import urlparse

from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import dsa, ec, ed448, ed25519, rsa
from cryptography.x509.oid import ExtensionOID, NameOID

HOSTNAME_RE = re.compile(
    r"^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$"
)

PROBE_TIMEOUT_SECONDS = 6.0


@dataclass
class OpenSSLCapability:
    available: bool
    binary: str | None
    version_text: str
    supports_mlkem: bool


@lru_cache(maxsize=1)
def detect_openssl() -> OpenSSLCapability:
    binary = shutil.which("openssl")
    if not binary:
        return OpenSSLCapability(
            available=False,
            binary=None,
            version_text="Unavailable",
            supports_mlkem=False,
        )
    try:
        proc = subprocess.run(
            [binary, "version"],
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
        version_text = (proc.stdout or proc.stderr).strip().splitlines()[0]
    except Exception:
        return OpenSSLCapability(
            available=False,
            binary=binary,
            version_text="Unknown",
            supports_mlkem=False,
        )

    supports_mlkem = False
    # Check if this OpenSSL build actually recognizes X25519MLKEM768 (native in OpenSSL 3.5+)
    match = re.search(r"OpenSSL\s+(\d+)\.(\d+)", version_text)
    if match:
        major, minor = int(match.group(1)), int(match.group(2))
        if (major, minor) >= (3, 5):
            supports_mlkem = True

    if not supports_mlkem:
        try:
            list_proc = subprocess.run(
                [binary, "list", "-kem-algorithms"],
                capture_output=True,
                text=True,
                timeout=3,
                check=False,
            )
            combined = (list_proc.stdout or "") + (list_proc.stderr or "")
            if "ML-KEM-768" in combined or "MLKEM768" in combined:
                supports_mlkem = True
        except Exception:
            pass

    return OpenSSLCapability(
        available=True,
        binary=binary,
        version_text=version_text,
        supports_mlkem=supports_mlkem,
    )


def normalize_and_validate_target(raw_input: str) -> tuple[str, int]:
    """Validate target input to a safe public DNS hostname and TCP port."""
    cleaned = raw_input.strip()
    if not cleaned:
        raise ValueError("Please enter a public domain name such as github.com or sbi.co.in.")

    if "://" not in cleaned:
        cleaned = f"https://{cleaned}"

    parsed = urlparse(cleaned)
    if parsed.scheme not in ("https", "http"):
        raise ValueError("Only standard HTTPS domain probes are permitted.")

    hostname = (parsed.hostname or "").lower().rstrip(".")
    port = parsed.port or 443

    if port < 1 or port > 65535:
        raise ValueError("Port must be between 1 and 65535.")

    # Reject raw IP addresses explicitly so internal/metadata hosts cannot be probed directly
    try:
        ipaddress.ip_address(hostname)
        raise ValueError("Enter a public domain name rather than a raw IP address.")
    except ValueError as err:
        if "public domain name" in str(err):
            raise

    if hostname in ("localhost", "metadata.google.internal") or not HOSTNAME_RE.match(hostname):
        raise ValueError(
            "Invalid domain format. Try a public hostname like github.com, google.com, or sbi.co.in."
        )

    return hostname, port


def resolve_public_ip(hostname: str, port: int) -> str:
    """Resolve DNS and confirm every returned IP is globally routable (SSRF guard)."""
    try:
        infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise RuntimeError(f"DNS lookup failed for {hostname}: {exc}") from exc

    if not infos:
        raise RuntimeError(f"No DNS records found for {hostname}.")

    selected_ip: str | None = None
    for info in infos:
        ip_str = info[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if not ip_obj.is_global:
            raise ValueError(
                f"Blocked non-public address resolved for {hostname} (SSRF protection active)."
            )
        if selected_ip is None:
            selected_ip = ip_str

    assert selected_ip is not None
    return selected_ip


def _extract_attr(name: x509.Name, oid: x509.ObjectIdentifier, fallback: str = "Unknown") -> str:
    attrs = name.get_attributes_for_oid(oid)
    return str(attrs[0].value) if attrs else fallback


def _parse_certificate(der_bytes: bytes) -> dict[str, Any]:
    cert = x509.load_der_x509_certificate(der_bytes)
    pub_key = cert.public_key()

    if isinstance(pub_key, rsa.RSAPublicKey):
        algo = "RSA"
        key_size = pub_key.key_size
        algo_label = f"RSA-{key_size}"
        curve = None
    elif isinstance(pub_key, ec.EllipticCurvePublicKey):
        algo = "ECDSA"
        curve_name = pub_key.curve.name
        key_size = pub_key.key_size
        curve = curve_name
        short_curve = {
            "secp256r1": "P256",
            "secp384r1": "P384",
            "secp521r1": "P521",
        }.get(curve_name, curve_name.upper())
        algo_label = f"ECDSA-{short_curve}"
    elif isinstance(pub_key, ed25519.Ed25519PublicKey):
        algo = "Ed25519"
        key_size = 256
        curve = "curve25519"
        algo_label = "Ed25519"
    elif isinstance(pub_key, ed448.Ed448PublicKey):
        algo = "Ed448"
        key_size = 448
        curve = "curve448"
        algo_label = "Ed448"
    elif isinstance(pub_key, dsa.DSAPublicKey):
        algo = "DSA"
        key_size = pub_key.key_size
        curve = None
        algo_label = f"DSA-{key_size}"
    else:
        algo = type(pub_key).__name__
        key_size = 0
        curve = None
        algo_label = algo

    try:
        san_ext = cert.extensions.get_extension_for_oid(ExtensionOID.SUBJECT_ALTERNATIVE_NAME)
        dns_names = san_ext.value.get_values_for_type(x509.DNSName)
        san_count = len(dns_names)
    except x509.ExtensionNotFound:
        san_count = 0

    try:
        sig_hash = cert.signature_hash_algorithm.name.upper() if cert.signature_hash_algorithm else "UNKNOWN"
    except Exception:
        sig_hash = "UNKNOWN"

    sig_algo_name = cert.signature_algorithm_oid._name  # noqa: SLF001
    not_before = cert.not_valid_before_utc
    not_after = cert.not_valid_after_utc
    now = datetime.now(timezone.utc)
    days_remaining = max(0, (not_after - now).days) if not_after > now else (not_after - now).days

    fp_full = cert.fingerprint(hashes.SHA256()).hex().upper()
    subject_cn = _extract_attr(cert.subject, NameOID.COMMON_NAME, "N/A")
    issuer_cn = _extract_attr(cert.issuer, NameOID.COMMON_NAME, "")
    issuer_org = _extract_attr(cert.issuer, NameOID.ORGANIZATION_NAME, issuer_cn or "Unknown CA")

    return {
        "algorithm": algo,
        "algorithm_label": algo_label,
        "key_size": key_size,
        "curve": curve,
        "signature_algorithm": sig_algo_name,
        "signature_hash": sig_hash,
        "subject_cn": subject_cn,
        "issuer": issuer_org,
        "issuer_cn": issuer_cn or issuer_org,
        "san_count": san_count,
        "serial_number": format(cert.serial_number, "X"),
        "sha256_fingerprint": fp_full[:24],
        "not_before": not_before.isoformat(),
        "not_after": not_after.isoformat(),
        "days_remaining": days_remaining,
    }


def _probe_openssl_key_exchange(
    hostname: str,
    port: int,
    cap: OpenSSLCapability,
) -> dict[str, str | None]:
    """Use OpenSSL s_client to inspect exact negotiated TLS 1.3 / 1.2 key exchange group."""
    if not cap.available or not cap.binary:
        return {"group": None, "tls_version": None, "cipher": None, "group_bits": None}

    cmd = [
        cap.binary,
        "s_client",
        "-connect",
        f"{hostname}:{port}",
        "-servername",
        hostname,
        "-brief",
    ]
    if cap.supports_mlkem:
        cmd.extend(["-groups", "X25519MLKEM768:X25519:P-256:P-384"])

    try:
        proc = subprocess.run(
            cmd,
            input="Q\n",
            capture_output=True,
            text=True,
            timeout=PROBE_TIMEOUT_SECONDS,
            check=False,
        )
        output = (proc.stdout or "") + "\n" + (proc.stderr or "")
    except Exception:
        return {"group": None, "tls_version": None, "cipher": None, "group_bits": None}

    group: str | None = None
    group_bits: str | None = None
    tls_version: str | None = None
    cipher: str | None = None

    # OpenSSL prints "Server Temp Key: X25519MLKEM768, 1216 bits" or "ECDH, prime256v1, 256 bits"
    temp_key_match = re.search(
        r"(?:Server|Peer)\s+Temp\s+Key:\s*([^\r\n]+)",
        output,
        flags=re.IGNORECASE,
    )
    if temp_key_match:
        raw_val = temp_key_match.group(1).strip()
        parts = [p.strip() for p in raw_val.split(",")]
        if parts[0].upper() in ("ECDH", "DH") and len(parts) >= 2:
            group = parts[1]
            if len(parts) >= 3:
                group_bits = parts[2]
        else:
            group = parts[0]
            if len(parts) >= 2:
                group_bits = parts[1]

    # Match "Protocol version: TLSv1.3" or "Protocol  : TLSv1.3"
    proto_match = re.search(
        r"Protocol(?:\s+version)?\s*:\s*(TLSv1\.[0-3]|SSLv\d)",
        output,
        flags=re.IGNORECASE,
    )
    if proto_match:
        tls_version = proto_match.group(1)

    cipher_match = re.search(r"Cipher(?:\s+suite)?\s*:\s*([A-Z0-9_\-]+)", output)
    if cipher_match and cipher_match.group(1) != "0000":
        cipher = cipher_match.group(1)

    # Normalize standard curve aliases
    if group:
        alias_map = {
            "prime256v1": "secp256r1 (P-256)",
            "secp256r1": "secp256r1 (P-256)",
            "secp384r1": "secp384r1 (P-384)",
            "X25519": "X25519",
            "X25519MLKEM768": "X25519MLKEM768",
            "x25519_kyber768": "X25519Kyber768",
            "SecP256r1MLKEM768": "SecP256r1MLKEM768",
        }
        group = alias_map.get(group, group)

    return {
        "group": group,
        "group_bits": group_bits,
        "tls_version": tls_version,
        "cipher": cipher,
    }


def _python_tls_handshake(hostname: str, ip: str, port: int) -> tuple[dict[str, Any], bytes]:
    """Perform a Python ssl handshake, validating the chain first and falling back only for metadata."""
    chain_verified = False
    verify_error: str | None = None

    def _connect(verify: bool) -> tuple[str, str, int, bytes, float]:
        ctx = ssl.create_default_context()
        if not verify:
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
        start = time.perf_counter()
        with socket.create_connection((ip, port), timeout=PROBE_TIMEOUT_SECONDS) as raw_sock:
            with ctx.wrap_socket(raw_sock, server_hostname=hostname) as tls_sock:
                elapsed_ms = (time.perf_counter() - start) * 1000.0
                tls_ver = tls_sock.version() or "Unknown"
                cipher_tuple = tls_sock.cipher() or ("Unknown", "Unknown", 0)
                der_cert = tls_sock.getpeercert(binary_form=True)
                if not der_cert:
                    raise RuntimeError("Server did not present a leaf X.509 certificate.")
                return tls_ver, cipher_tuple[0], cipher_tuple[2] or 0, der_cert, elapsed_ms

    try:
        tls_ver, cipher_name, cipher_bits, der_cert, elapsed_ms = _connect(verify=True)
        chain_verified = True
    except ssl.SSLCertVerificationError as exc:
        verify_error = str(exc.verify_message or exc)
        tls_ver, cipher_name, cipher_bits, der_cert, elapsed_ms = _connect(verify=False)

    return (
        {
            "tls_version": tls_ver,
            "cipher_suite": cipher_name,
            "cipher_bits": cipher_bits,
            "handshake_ms": round(elapsed_ms, 1),
            "chain_verified": chain_verified,
            "verify_error": verify_error,
        },
        der_cert,
    )


def _derive_risk_and_claims(
    hostname: str,
    tls_info: dict[str, Any],
    cert: dict[str, Any],
    key_exchange_group: str,
    pqc_probe_capable: bool,
) -> dict[str, Any]:
    kex_upper = key_exchange_group.upper()
    cipher_upper = str(tls_info["cipher_suite"]).upper()
    tls_ver = str(tls_info["tls_version"])

    kex_pqc = any(tok in kex_upper for tok in ("MLKEM", "ML-KEM", "KYBER"))
    cert_pqc = any(
        tok in cert["algorithm_label"].upper() or tok in cert["signature_algorithm"].upper()
        for tok in ("ML-DSA", "MLDSA", "SLH-DSA", "DILITHIUM", "FALCON")
    )
    legacy_flag = (
        tls_ver in ("TLSv1", "TLSv1.0", "TLSv1.1", "SSLv3")
        or any(tok in cipher_upper for tok in ("3DES", "DES", "RC4", "NULL", "EXPORT"))
        or (cert["algorithm"] == "RSA" and cert["key_size"] < 2048)
    )

    if kex_pqc and cert_pqc:
        readiness_tier = "full_pqc"
        readiness_label = "Full Post-Quantum"
        summary = "Both key exchange and leaf certificate signature use post-quantum algorithms."
    elif kex_pqc:
        readiness_tier = "hybrid_kex"
        readiness_label = "Hybrid Key-Exchange Ready"
        summary = (
            f"Session confidentiality is protected by hybrid {key_exchange_group}, "
            f"but the leaf certificate ({cert['algorithm_label']}) still uses classical math "
            "and must migrate before CRQC arrival."
        )
    elif legacy_flag:
        readiness_tier = "legacy_urgent"
        readiness_label = "Legacy — Immediate Remediation"
        summary = (
            f"Endpoint negotiates outdated protocol/parameters ({tls_ver}, {cert['algorithm_label']}). "
            "Priority target for TrustGraph remediation and AegisPQC sidecar wrapping."
        )
    else:
        readiness_tier = "classical_modern"
        readiness_label = "Classical Modern (HNDL Exposed)"
        if pqc_probe_capable:
            summary = (
                f"Modern classical TLS ({tls_ver}, {key_exchange_group}, {cert['algorithm_label']}). "
                "Strong against classical attackers today, yet vulnerable to Harvest Now, Decrypt Later."
            )
        else:
            summary = (
                f"Observed modern classical TLS ({tls_ver}, {key_exchange_group}, {cert['algorithm_label']}). "
                "Note: this server environment uses OpenSSL < 3.5, so hybrid X25519MLKEM768 was not offered during the probe."
            )

    # Generate TrustGraph Claim-vs-Evidence reconciliation records (mirrors Slide 8)
    claims = [
        {
            "id": "kex-claim",
            "claim": "Endpoint supports hybrid post-quantum key exchange (X25519MLKEM768).",
            "observed": (
                f"Live handshake negotiated {key_exchange_group} over {tls_ver}."
                if kex_pqc
                else (
                    f"Handshake negotiated {key_exchange_group} (classical only)."
                    if pqc_probe_capable
                    else f"Probe offered classical groups only; observed {key_exchange_group}. Re-test with OpenSSL 3.5+ probe."
                )
            ),
            "verdict": (
                "VERIFIED"
                if kex_pqc
                else ("CONTRADICTED" if pqc_probe_capable else "UNVERIFIABLE")
            ),
            "next_step": (
                "Archive cryptographic evidence and schedule automated post-release rechecks."
                if kex_pqc
                else (
                    "Deploy AegisPQC hybrid sidecar or request vendor TLS 1.3 hybrid roadmap."
                    if pqc_probe_capable
                    else "Run probe from an OpenSSL 3.5+ vantage node to verify hybrid key-share support."
                )
            ),
        },
        {
            "id": "cert-claim",
            "claim": "Server identity certificates are quantum-safe (ML-DSA / SLH-DSA).",
            "observed": f"Leaf certificate for {hostname} uses {cert['algorithm_label']} ({cert['signature_algorithm']}).",
            "verdict": "VERIFIED" if cert_pqc else "CONTRADICTED",
            "next_step": (
                "Certificate meets FIPS 204/205 signature transition expectations."
                if cert_pqc
                else "Track CA migration schedule and log certificate renewal milestone before 2029."
            ),
        },
        {
            "id": "hsm-claim",
            "claim": "Stored private keys at rest use quantum-resistant hardware protection.",
            "observed": "Internal HSM and backend key storage cannot be observed from a public TLS handshake.",
            "verdict": "UNVERIFIABLE",
            "next_step": "Request vendor-signed CBOM attestation, HSM firmware version, or independent audit report.",
        },
    ]

    return {
        "key_exchange_quantum_safe": kex_pqc,
        "certificate_quantum_safe": cert_pqc,
        "legacy_flag": legacy_flag,
        "readiness_tier": readiness_tier,
        "readiness_label": readiness_label,
        "plain_english_summary": summary,
        "claims": claims,
    }


def scan_domain(raw_target: str) -> dict[str, Any]:
    """Execute a real TLS scan and return structured TrustGraph telemetry."""
    hostname, port = normalize_and_validate_target(raw_target)
    resolved_ip = resolve_public_ip(hostname, port)

    cap = detect_openssl()
    tls_info, der_cert = _python_tls_handshake(hostname, resolved_ip, port)
    cert = _parse_certificate(der_cert)
    ossl_info = _probe_openssl_key_exchange(hostname, port, cap)

    tls_version = ossl_info["tls_version"] or tls_info["tls_version"]
    cipher_suite = ossl_info["cipher"] or tls_info["cipher_suite"]
    if ossl_info["group"]:
        key_exchange_group = ossl_info["group"]
        probe_method = "openssl_s_client+cryptography"
    else:
        # Honest fallback when OpenSSL CLI cannot report temp key
        key_exchange_group = "ECDHE (X25519/P-256 — OpenSSL group unavailable)"
        probe_method = "python_ssl+cryptography"

    tls_info["tls_version"] = tls_version
    tls_info["cipher_suite"] = cipher_suite

    risk = _derive_risk_and_claims(
        hostname=hostname,
        tls_info=tls_info,
        cert=cert,
        key_exchange_group=key_exchange_group,
        pqc_probe_capable=cap.supports_mlkem,
    )

    now_iso = datetime.now(timezone.utc).isoformat()
    evidence_hash = hashlib.sha256(
        f"{hostname}:{port}:{tls_version}:{key_exchange_group}:{cert['sha256_fingerprint']}:{now_iso}".encode()
    ).hexdigest()[:16].upper()

    return {
        "target": hostname,
        "port": port,
        "resolved_ip": resolved_ip,
        "source": "live_tls",
        "probe_method": probe_method,
        "openssl_version": cap.version_text,
        "pqc_probe_capable": cap.supports_mlkem,
        "scanned_at": now_iso,
        "evidence_id": f"TG-{evidence_hash}",
        "tls_version": tls_version,
        "cipher_suite": cipher_suite,
        "cipher_bits": tls_info["cipher_bits"],
        "key_exchange_group": key_exchange_group,
        "key_exchange_bits": ossl_info["group_bits"],
        "handshake_ms": tls_info["handshake_ms"],
        "chain_verified": tls_info["chain_verified"],
        "verify_error": tls_info["verify_error"],
        "certificate": cert,
        "assessment": risk,
        "is_preset": False,
        "sample_label": None,
        "default_shelf_life_years": 7,
        "notes": (
            "Live TLS handshake completed using a real socket connection from the FastAPI scanner."
            if cap.supports_mlkem
            else (
                f"Live TLS handshake completed ({cap.version_text}). Because OpenSSL 3.5+ is not installed on this scanner host, hybrid X25519MLKEM768 negotiation could not be actively tested."
                if cap.available
                else "Live TLS handshake completed via Python ssl + cryptography. OpenSSL 3.5+ CLI is not installed on this host, so exact named key-exchange group / hybrid X25519MLKEM768 negotiation could not be actively probed."
            )
        ),
        "raw_capability": asdict(cap),
    }
