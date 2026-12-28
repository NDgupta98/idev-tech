function toggleFormat() {
    const isSpring = document.getElementById('cronFormat').value === 'spring';
    document.getElementById('secGroup').style.display = isSpring ? 'block' : 'none';
    document.getElementById('snippetHeader').textContent = isSpring
        ? 'Spring Boot @Scheduled Snippet'
        : 'Linux Crontab Entry';
    updateFromFields();
}

function applyPreset() {
    const val = document.getElementById('presetSelect').value;
    if (!val) return;
    const parts = val.split(' ');
    document.getElementById('fSec').value = parts[0];
    document.getElementById('fMin').value = parts[1];
    document.getElementById('fHour').value = parts[2];
    document.getElementById('fDom').value = parts[3];
    document.getElementById('fMonth').value = parts[4];
    document.getElementById('fDow').value = parts[5];
    updateFromFields();
}

function describeCron(isSpring, sec, min, hour, dom, month, dow) {
    const fields = isSpring ? [sec, min, hour, dom, month, dow] : [min, hour, dom, month, dow];
    if (fields.some(f => !f || /\s/.test(f))) {
        return "Invalid cron: all visible fields must contain non-empty tokens without spaces.";
    }

    const parts = [];
    if (isSpring && sec !== '0') {
        if (sec === '*') {
            parts.push('Every second');
        } else if (sec.indexOf('*/') === 0) {
            parts.push('Every ' + sec.slice(2) + ' seconds');
        } else {
            parts.push('At second ' + sec);
        }
    }

    if (min === '*' && hour === '*') {
        parts.push('every minute');
    } else if (min.indexOf('*/') === 0 && hour === '*') {
        parts.push('every ' + min.slice(2) + ' minutes');
    } else if (hour === '*') {
        parts.push('at minute ' + min + ' of every hour');
    } else if (hour.indexOf('*/') === 0) {
        parts.push('at minute ' + min + ', every ' + hour.slice(2) + ' hours');
    } else {
        const pad = v => (/^\d+$/.test(v) && v.length === 1) ? '0' + v : v;
        const timeStr = isSpring ? (pad(hour) + ':' + pad(min) + ':' + pad(sec)) : (pad(hour) + ':' + pad(min));
        parts.push('at ' + timeStr);
    }

    if (dom !== '*' && dom !== '?') parts.push('on day ' + dom + ' of the month');
    if (month !== '*') parts.push('in month ' + month);
    if (dow !== '*' && dow !== '?') parts.push('on day-of-week ' + dow);

    const sentence = parts.join(', ');
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function updateFromFields() {
    const isSpring = document.getElementById('cronFormat').value === 'spring';
    const sec = document.getElementById('fSec').value.trim();
    const min = document.getElementById('fMin').value.trim();
    const hour = document.getElementById('fHour').value.trim();
    const dom = document.getElementById('fDom').value.trim();
    const month = document.getElementById('fMonth').value.trim();
    const dow = document.getElementById('fDow').value.trim();

    const expr = isSpring
        ? [sec, min, hour, dom, month, dow].join(' ')
        : [min, hour, dom, month, dow].join(' ');

    document.getElementById('cronOutput').textContent = expr;
    document.getElementById('humanReadable').textContent = describeCron(isSpring, sec, min, hour, dom, month, dow);

    document.getElementById('javaSnippet').textContent = isSpring
        ? '@Scheduled(cron = "' + expr + '", zone = "Asia/Kolkata")\npublic void executeScheduledTask() {\n    // Your scheduled job logic here\n}'
        : expr + ' /path/to/your/script.sh >> /var/log/cron.log 2>&1';
}

function copyCron(btn) {
    navigator.clipboard.writeText(document.getElementById('cronOutput').textContent);
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => btn.textContent = orig, 1500);
}

function copySnippet(btn) {
    navigator.clipboard.writeText(document.getElementById('javaSnippet').textContent);
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => btn.textContent = orig, 1500);
}

window.onload = updateFromFields;
