function base64UrlDecode(str) {
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
        base64 += '=';
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
}

function formatTimestamp(unixSeconds) {
    if (typeof unixSeconds !== 'number') return 'N/A';
    const date = new Date(unixSeconds * 1000);
    return date.toUTCString() + ' (' + date.toLocaleString() + ')';
}

function decodeJwt() {
    const raw = document.getElementById('jwtInput').value.trim();
    const headerOut = document.getElementById('jwtHeader');
    const payloadOut = document.getElementById('jwtPayload');
    const statusBox = document.getElementById('tokenStatus');
    const claimsTable = document.getElementById('claimsSummary');

    if (!raw) {
        headerOut.textContent = '// Decoded JWT Header will appear here...';
        payloadOut.textContent = '// Decoded JWT Payload claims will appear here...';
        statusBox.classList.add('hidden');
        claimsTable.classList.add('hidden');
        return;
    }

    const parts = raw.split('.');
    if (parts.length !== 3) {
        headerOut.textContent = '// Error: Invalid JWT format. A standard JWT must have 3 dot-separated parts (Header.Payload.Signature).';
        payloadOut.textContent = '// Unable to parse payload.';
        statusBox.classList.add('hidden');
        claimsTable.classList.add('hidden');
        return;
    }

    try {
        const headerObj = JSON.parse(base64UrlDecode(parts[0]));
        const payloadObj = JSON.parse(base64UrlDecode(parts[1]));

        headerOut.textContent = JSON.stringify(headerObj, null, 4);
        payloadOut.textContent = JSON.stringify(payloadObj, null, 4);

        // Check expiration (exp) and issued-at (iat) claims
        statusBox.classList.remove('hidden');
        const nowSec = Math.floor(Date.now() / 1000);

        if (typeof payloadObj.exp === 'number') {
            if (payloadObj.exp < nowSec) {
                statusBox.style.background = '#fef2f2';
                statusBox.style.borderColor = '#fecaca';
                statusBox.style.color = '#991b1b';
                statusBox.innerHTML = '<strong>Expired Token:</strong> Expired on ' + formatTimestamp(payloadObj.exp);
            } else {
                const minsLeft = Math.floor((payloadObj.exp - nowSec) / 60);
                statusBox.style.background = '#ecfdf5';
                statusBox.style.borderColor = '#a7f3d0';
                statusBox.style.color = '#065f46';
                statusBox.innerHTML = '<strong>Valid Time Window:</strong> Expires in ~' + minsLeft + ' minutes (' + formatTimestamp(payloadObj.exp) + ')';
            }
        } else {
            statusBox.style.background = '#f8fafc';
            statusBox.style.borderColor = '#e2e8f0';
            statusBox.style.color = '#334155';
            statusBox.innerHTML = '<strong>No Expiration Claim:</strong> This token does not contain an <code>exp</code> timestamp.';
        }

        // Populate key timestamps summary
        claimsTable.classList.remove('hidden');
        document.getElementById('claimAlg').textContent = (headerObj.alg || 'Unknown') + ' (' + (headerObj.typ || 'JWT') + ')';
        document.getElementById('claimIss').textContent = payloadObj.iss || '—';
        document.getElementById('claimSub').textContent = payloadObj.sub || '—';
        document.getElementById('claimIat').textContent = payloadObj.iat ? formatTimestamp(payloadObj.iat) : '—';
        document.getElementById('claimExp').textContent = payloadObj.exp ? formatTimestamp(payloadObj.exp) : '—';

    } catch (err) {
        headerOut.textContent = '// Decoding Error: ' + err.message;
        payloadOut.textContent = '// Make sure the token uses valid Base64URL encoding.';
        statusBox.classList.add('hidden');
        claimsTable.classList.add('hidden');
    }
}

function loadSampleJwt() {
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" })).replace(/=/g, '');
    const now = Math.floor(Date.now() / 1000);
    const payload = btoa(JSON.stringify({
        sub: "user_98765",
        name: "Developer User",
        role: "ROLE_ADMIN",
        iss: "https://idev.org.uk",
        iat: now - 300,
        exp: now + 3600
    })).replace(/=/g, '');
    const fakeSig = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";

    document.getElementById('jwtInput').value = header + '.' + payload + '.' + fakeSig;
    decodeJwt();
}

function copyText(elementId, btn) {
    navigator.clipboard.writeText(document.getElementById(elementId).textContent);
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => btn.textContent = orig, 1500);
}

window.onload = loadSampleJwt;
