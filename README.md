# TrustGraph — Interactive Post-Quantum Assurance Workbench

Built for the **IIT Delhi Hackathon • Cybersecurity Track**  
Team: **Mallikarjun S P** (Team Lead) · M S Ramaiah Institute of Technology, Bengaluru

> *"Verifying the cryptography India's financial institutions buy, before the quantum deadline."*

## What's Inside

An interactive, zero-login platform styled with a completely original 4-color **60 / 20 / 10 / 10** workbench palette (distinct from the pitch deck):

- **60% Stone White** (`#F5F6F4`) — airy modern workspace canvas (+ `#FFFFFF` raised bento cards)
- **20% Deep Forest Pine** (`#12352C`) — trustworthy anchor, active workspace nav, primary CTAs
- **10% Graphite Slate** (`#1E2220`) — crisp prose, tabular metrics, monospace consoles
- **10% Burnt Copper** (`#B84E27`) — warm interactive accents, sliders, attack alerts, highlights

### Four Interactive Modules (+ Plain-English Story)

1. **Live Domain & Endpoint Quantum-Readiness Scanner (`Module 1`)**
   - Real FastAPI TLS handshake backend (`/api/scan`) extracting negotiated TLS version, key exchange group (including `X25519MLKEM768` when running on OpenSSL 3.5+), leaf X.509 certificate algorithm, key size, issuer, and fingerprint.
   - Instant deterministic fallback profiles so judges experience zero waiting even during Render free-tier cold starts (always honestly labeled as `Live TLS Handshake` vs `Instant Baseline Profile`).
   - Interactive **Mosca Risk Theorem** slider (`X + Y > Z`) with plain-English verdict.
   - Integrated **TrustGraph Vendor Claim Reconciliation** (`VERIFIED` / `CONTRADICTED` / `UNVERIFIABLE`).
   - One-click **CycloneDX v1.6 CBOM (`.json`)** download generated right in the browser.

2. **Interactive Zero-Code Sidecar Traffic Simulator (`Module 2`)**
   - Live animated packet & handshake lab for **AegisPQC**, TrustGraph's optional zero-code Rust sidecar proxy.
   - Compare **Classical TLS (RSA-2048 + ECDHE)**, **Naive Raw PQC (ML-KEM-768 + ML-DSA-65)** overflowing the 1,500-byte TCP MTU, and **AegisPQC Hybrid Proxy (X25519 + ML-KEM-768 + TLS 1.3 PSK Caching)** at ~3.1 KB / ~2.9 ms with zero legacy backend code changes.
   - Interactive FIPS 203/204 byte-size chart directly grounded in the pitch deck benchmarks.

3. **Live Anti-Downgrade Attack & Policy Playground (`Module 3`)**
   - Click **Simulate MITM Cipher-Downgrade Attack** to watch an attacker strip `X25519MLKEM768` from the `ClientHello` packet.
   - Toggle `enforce_hybrid_only: true | false` inside a live YAML policy panel.
   - Structured JSON security telemetry audit console + live **Blocked Downgrades** counter.

4. **Interactive Enterprise ROI & Migration Calculator (`Module 4`)**
   - Adjust **Microservices / APIs (10–500)** and **Legacy Codebase Age (Modern → Legacy Monolith)** with INR (₹) / USD ($) toggle.
   - Live side-by-side comparison vs. manual refactoring, plus an **RBI Q-SAFE 2027 / 2028 / 2029** compliance deadline ruler.

## Local Development

### 1. Frontend (React + Vite + TypeScript)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Even without the backend running, every button works instantaneously via deterministic fallback profiles.

### 2. Backend (Optional for Live TLS Probes)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Vite automatically proxies `/api` requests to `http://127.0.0.1:8000`.

## Free Deployment (Zero-Login Demo)

- **Backend → Render (`free` tier)**: Import the repository using [`render.yaml`](render.yaml). Note your Render URL (e.g., `https://trustgraph-tls-scanner.onrender.com`).
- **Frontend → Vercel**: Set the project **Root Directory** to `frontend`, framework preset **Vite**, and add environment variable `VITE_API_BASE_URL` pointing to your Render backend URL.
