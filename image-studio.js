let activeImg = new Image();
let imgAspect = 1;
let baseName = "image";
let origBytes = 0;

function initImageUpload(event, callback) {
    const file = event.target.files[0];
    if (!file) return;

    baseName = file.name.replace(/\.[^/.]+$/, "");
    origBytes = file.size;

    const reader = new FileReader();
    reader.onload = function(e) {
        activeImg.onload = function() {
            imgAspect = activeImg.width / activeImg.height;
            const infoEl = document.getElementById('origInfo');
            if (infoEl) {
                infoEl.textContent = `Original: ${file.name} (${activeImg.width} × ${activeImg.height} px • ${(file.size / 1024).toFixed(1)} KB)`;
            }
            const workEl = document.getElementById('toolWorkspace');
            if (workEl) workEl.classList.remove('hidden');
            if (callback) callback();
        };
        activeImg.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function getBase64SizeKB(dataUrl) {
    const head = dataUrl.indexOf(',') + 1;
    const bytes = Math.round((dataUrl.length - head) * 0.75);
    return (bytes / 1024);
}

// --- 1. TARGET-KB COMPRESSOR (Binary Search Quality + Dimension Scaling) ---
function setTargetKb(kb) {
    document.getElementById('targetKbInput').value = kb;
    compressToTargetKb();
}

function compressToTargetKb() {
    if (!activeImg.src) return;
    const targetKb = parseFloat(document.getElementById('targetKbInput').value);
    if (!targetKb || targetKb <= 0) return;

    const canvas = document.getElementById('workCanvas');
    const ctx = canvas.getContext('2d');
    let scale = 1.0;
    let bestUrl = "";
    let finalKb = 0;

    // Try reducing JPEG quality first, then step down dimensions if needed for strict 20KB limits
    for (let attempt = 0; attempt < 6; attempt++) {
        const w = Math.max(50, Math.round(activeImg.width * scale));
        const h = Math.max(50, Math.round(activeImg.height * scale));
        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(activeImg, 0, 0, w, h);

        let low = 0.05, high = 0.98;
        for (let i = 0; i < 8; i++) {
            const mid = (low + high) / 2;
            const url = canvas.toDataURL('image/jpeg', mid);
            const kb = getBase64SizeKB(url);
            if (kb <= targetKb) {
                bestUrl = url;
                finalKb = kb;
                low = mid;
            } else {
                high = mid;
            }
        }
        if (bestUrl && finalKb <= targetKb) break;
        scale *= 0.8;
    }

    if (!bestUrl) {
        bestUrl = canvas.toDataURL('image/jpeg', 0.05);
        finalKb = getBase64SizeKB(bestUrl);
    }

    document.getElementById('previewImg').src = bestUrl;
    document.getElementById('resultStats').textContent =
        `Compressed Output: ${canvas.width} × ${canvas.height} px • ${finalKb.toFixed(1)} KB (Target: ≤ ${targetKb} KB)`;

    const dlBtn = document.getElementById('downloadBtn');
    dlBtn.href = bestUrl;
    dlBtn.download = `${baseName}-${Math.round(targetKb)}kb.jpg`;
}

// --- 2. PASSPORT & EXAM PHOTO MAKER (Center-Crop to Exact Ratio + Print Sheet) ---
function applyPassportPreset() {
    const val = document.getElementById('presetSelect').value;
    if (!val) return;
    const [w, h] = val.split('x').map(Number);
    document.getElementById('passW').value = w;
    document.getElementById('passH').value = h;
    renderPassportPhoto();
}

function renderPassportPhoto() {
    if (!activeImg.src) return;
    const targetW = parseInt(document.getElementById('passW').value, 10) || 413;
    const targetH = parseInt(document.getElementById('passH').value, 10) || 531;
    const addBorder = document.getElementById('addBorder').checked;

    const canvas = document.getElementById('workCanvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);

    // Smart center-crop to prevent face stretching
    const targetRatio = targetW / targetH;
    let sx = 0, sy = 0, sWidth = activeImg.width, sHeight = activeImg.height;
    if (imgAspect > targetRatio) {
        sWidth = activeImg.height * targetRatio;
        sx = (activeImg.width - sWidth) / 2;
    } else {
        sHeight = activeImg.width / targetRatio;
        sy = (activeImg.height - sHeight) / 2;
    }

    ctx.drawImage(activeImg, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);

    if (addBorder) {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = Math.max(2, Math.round(targetW * 0.01));
        ctx.strokeRect(0, 0, targetW, targetH);
    }

    const singleUrl = canvas.toDataURL('image/jpeg', 0.92);
    document.getElementById('previewImg').src = singleUrl;
    document.getElementById('resultStats').textContent =
        `Passport Photo Ready: ${targetW} × ${targetH} px • ${getBase64SizeKB(singleUrl).toFixed(1)} KB`;

    const dlSingle = document.getElementById('downloadSingleBtn');
    dlSingle.href = singleUrl;
    dlSingle.download = `${baseName}-passport-${targetW}x${targetH}.jpg`;

    // Also generate 4x6 inch printable sheet (1800 x 1200 px at 300 DPI) with 8 copies
    const sheet = document.getElementById('sheetCanvas');
    sheet.width = 1800;
    sheet.height = 1200;
    const sCtx = sheet.getContext('2d');
    sCtx.fillStyle = "#FFFFFF";
    sCtx.fillRect(0, 0, 1800, 1200);

    const cols = 4, rows = 2;
    const cellW = 390, cellH = Math.round(390 / targetRatio);
    const gapX = Math.floor((1800 - cols * cellW) / (cols + 1));
    const gapY = Math.floor((1200 - rows * cellH) / (rows + 1));

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x = gapX + c * (cellW + gapX);
            const y = gapY + r * (cellH + gapY);
            sCtx.drawImage(canvas, x, y, cellW, cellH);
        }
    }
    const dlSheet = document.getElementById('downloadSheetBtn');
    dlSheet.href = sheet.toDataURL('image/jpeg', 0.95);
    dlSheet.download = `${baseName}-4x6-print-sheet.jpg`;
}

// --- 3. FORMAT CONVERTER (JPG <-> PNG <-> WebP) ---
function convertImageFormat() {
    if (!activeImg.src) return;
    const format = document.getElementById('targetFormat').value;
    const quality = (parseInt(document.getElementById('convQuality').value, 10) || 90) / 100;

    const qualBox = document.getElementById('qualityGroup');
    if (qualBox) qualBox.style.display = (format === 'image/png') ? 'none' : 'block';

    const canvas = document.getElementById('workCanvas');
    canvas.width = activeImg.width;
    canvas.height = activeImg.height;
    const ctx = canvas.getContext('2d');

    if (format === 'image/jpeg') {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(activeImg, 0, 0);

    const dataUrl = canvas.toDataURL(format, quality);
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const newKb = getBase64SizeKB(dataUrl);

    document.getElementById('previewImg').src = dataUrl;
    document.getElementById('resultStats').textContent =
        `Converted (${ext.toUpperCase()}): ${canvas.width} × ${canvas.height} px • ${newKb.toFixed(1)} KB`;

    const dlBtn = document.getElementById('downloadBtn');
    dlBtn.href = dataUrl;
    dlBtn.download = `${baseName}.${ext}`;
}
