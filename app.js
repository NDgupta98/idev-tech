function switchTab(tabName) {
    document.querySelectorAll('.tool-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById('panel-' + tabName).classList.remove('hidden');

    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('tab-' + tabName).classList.add('active');
}

function copyText(elementId, btn) {
    const text = document.getElementById(elementId).textContent;
    navigator.clipboard.writeText(text);
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => btn.textContent = orig, 1500);
}

// --- TOOL 1: JSON FORMATTER ---
function loadSampleFormatter() {
    document.getElementById('fmtInput').value = '{"service":"payment-api","status":"ACTIVE","port":8080,"features":["KYC","UPI","NEFT"]}';
    formatJson(false);
}

function formatJson(minify) {
    const raw = document.getElementById('fmtInput').value.trim();
    const out = document.getElementById('fmtOutput');
    if (!raw) { out.textContent = "// Paste JSON on the left first."; return; }
    try {
        const obj = JSON.parse(raw);
        const spaces = parseInt(document.getElementById('jsonIndent').value, 10);
        out.textContent = minify ? JSON.stringify(obj) : JSON.stringify(obj, null, spaces);
    } catch (e) {
        out.textContent = `// JSON Syntax Error:\n// ${e.message}`;
    }
}

// --- TOOL 2: JSON / XML TO JAVA POJO ---
function loadSamplePojo() {
    const type = document.getElementById('pojoInputType').value;
    if (type === 'json') {
        document.getElementById('pojoInput').value = JSON.stringify({
            orderId: "ORD-5521",
            totalAmount: 1499.99,
            paid: true,
            items: [{ sku: "ITEM-01", qty: 2 }]
        }, null, 4);
    } else {
        document.getElementById('pojoInput').value = `<Order>\n    <orderId>ORD-5521</orderId>\n    <totalAmount>1499.99</totalAmount>\n    <paid>true</paid>\n    <customer>\n        <name>Rohan</name>\n        <city>Mumbai</city>\n    </customer>\n</Order>`;
    }
    convertToPojo();
}

function xmlToJson(xmlNode) {
    let obj = {};
    if (xmlNode.nodeType === 1 && xmlNode.attributes.length > 0) {
        for (let j = 0; j < xmlNode.attributes.length; j++) {
            const attr = xmlNode.attributes.item(j);
            obj[attr.nodeName] = attr.nodeValue;
        }
    }
    if (xmlNode.hasChildNodes()) {
        const textOnly = xmlNode.childNodes.length === 1 && xmlNode.firstChild.nodeType === 3;
        if (textOnly) {
            const val = xmlNode.firstChild.nodeValue.trim();
            if (val === "true" || val === "false") return val === "true";
            if (!isNaN(val) && val !== "") return Number(val);
            return val;
        }
        for (let i = 0; i < xmlNode.childNodes.length; i++) {
            const item = xmlNode.childNodes.item(i);
            if (item.nodeType === 3) continue;
            const nodeName = item.nodeName;
            const childVal = xmlToJson(item);
            if (typeof obj[nodeName] === "undefined") {
                obj[nodeName] = childVal;
            } else {
                if (!Array.isArray(obj[nodeName])) obj[nodeName] = [obj[nodeName]];
                obj[nodeName].push(childVal);
            }
        }
    }
    return obj;
}

function toPascalCase(str) {
    return str.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/^[a-z]/, c => c.toUpperCase());
}

function toCamelCase(str) {
    const p = toPascalCase(str);
    return p.charAt(0).toLowerCase() + p.slice(1);
}

function getJavaType(key, value, classesMap, style, useAnn, isXml) {
    if (value === null) return "Object";
    if (typeof value === "string") return "String";
    if (typeof value === "boolean") return "boolean";
    if (typeof value === "number") return Number.isInteger(value) ? "int" : "double";
    if (Array.isArray(value)) {
        if (value.length === 0) return "List<Object>";
        const itemType = getJavaType(key, value[0], classesMap, style, useAnn, isXml);
        const boxed = itemType === "int" ? "Integer" : itemType === "double" ? "Double" : itemType === "boolean" ? "Boolean" : itemType;
        return `List<${boxed}>`;
    }
    if (typeof value === "object") {
        const nestedName = toPascalCase(key);
        buildJavaClass(nestedName, value, classesMap, style, useAnn, isXml);
        return nestedName;
    }
    return "Object";
}

function buildJavaClass(className, obj, classesMap, style, useAnn, isXml) {
    if (classesMap.has(className)) return;
    classesMap.set(className, "");
    const fields = Object.entries(obj).map(([k, v]) => ({
        rawKey: k,
        type: getJavaType(k, v, classesMap, style, useAnn, isXml),
        name: toCamelCase(k)
    }));

    const annTag = (raw) => !useAnn ? "" : isXml ? `@JacksonXmlProperty(localName = "${raw}")` : `@JsonProperty("${raw}")`;
    let code = "";

    if (style === "lombok") {
        code += `@Data\npublic class ${className} {\n`;
        fields.forEach(f => {
            if (useAnn) code += `    ${annTag(f.rawKey)}\n`;
            code += `    private ${f.type} ${f.name};\n`;
        });
        code += `}`;
    } else if (style === "record") {
        code += `public record ${className}(\n`;
        code += fields.map(f => `    ${useAnn ? annTag(f.rawKey) + " " : ""}${f.type} ${f.name}`).join(",\n");
        code += `\n) {}`;
    } else {
        code += `public class ${className} {\n`;
        fields.forEach(f => {
            if (useAnn) code += `    ${annTag(f.rawKey)}\n`;
            code += `    private ${f.type} ${f.name};\n`;
        });
        fields.forEach(f => {
            const cap = toPascalCase(f.name);
            code += `\n    public ${f.type} get${cap}() { return ${f.name}; }\n`;
            code += `    public void set${cap}(${f.type} ${f.name}) { this.${f.name} = ${f.name}; }\n`;
        });
        code += `}`;
    }
    classesMap.set(className, code);
}

function convertToPojo() {
    const input = document.getElementById('pojoInput').value.trim();
    const type = document.getElementById('pojoInputType').value;
    const rootName = toPascalCase(document.getElementById('rootClassName').value.trim() || "RootDto");
    const style = document.getElementById('outputStyle').value;
    const useAnn = document.getElementById('useAnnotations').checked;
    const out = document.getElementById('pojoOutput');

    if (!input) { out.textContent = "// Paste JSON or XML on the left first."; return; }

    try {
        let dataObj;
        if (type === 'json') {
            const parsed = JSON.parse(input);
            dataObj = Array.isArray(parsed) ? (parsed[0] || {}) : parsed;
        } else {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(input, "text/xml");
            if (xmlDoc.querySelector("parsererror")) throw new Error("Invalid XML structure.");
            dataObj = xmlToJson(xmlDoc.documentElement);
        }

        const classesMap = new Map();
        buildJavaClass(rootName, dataObj, classesMap, style, useAnn, type === 'xml');

        let imports = "import java.util.List;\n";
        if (useAnn) {
            imports += type === 'xml'
                ? "import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlProperty;\n"
                : "import com.fasterxml.jackson.annotation.JsonProperty;\n";
        }
        if (style === "lombok") imports += "import lombok.Data;\n";

        out.textContent = `${imports}\n${Array.from(classesMap.values()).join("\n\n")}`;
    } catch (e) {
        out.textContent = `// Conversion Error:\n// ${e.message}`;
    }
}

// --- TOOL 3: JAVA .CLASS BYTECODE INSPECTOR ---
function inspectClassFile(event) {
    const file = event.target.files[0];
    const out = document.getElementById('decompileOutput');
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const buffer = e.target.result;
        const view = new DataView(buffer);

        if (buffer.byteLength < 10 || view.getUint32(0) !== 0xCAFEBABE) {
            out.textContent = "// Error: Not a valid compiled Java .class file (missing 0xCAFEBABE magic header).";
            return;
        }

        const minor = view.getUint16(4);
        const major = view.getUint16(6);
        const javaVersions = { 52: "Java 8", 55: "Java 11", 61: "Java 17", 65: "Java 21", 67: "Java 23" };
        const jdkLabel = javaVersions[major] || `Major Version ${major}`;

        const bytes = new Uint8Array(buffer);
        const decoder = new TextDecoder("utf-8", { fatal: false });
        const rawText = decoder.decode(bytes);
        const tokens = rawText.match(/[a-zA-Z_$][a-zA-Z0-9_$/<>()[\];]{2,}/g) || [];
        const uniqueTokens = [...new Set(tokens)].slice(0, 60);

        const classHints = uniqueTokens.filter(t => t.includes('/'));
        const methodHints = uniqueTokens.filter(t => t.includes('(') && t.includes(')'));
        const fieldOrNames = uniqueTokens.filter(t => !t.includes('/') && !t.includes('('));

        let report = `// File: ${file.name} (${buffer.byteLength} bytes)\n`;
        report += `// Compiled Target: ${jdkLabel} (Bytecode ${major}.${minor})\n\n`;
        report += `// --- Referenced Classes & Signatures ---\n`;
        report += classHints.length ? classHints.map(c => `import ${c.replace(/\//g, '.')};`).join('\n') : "// None detected";
        report += `\n\n// --- Detected Method Descriptors ---\n`;
        report += methodHints.length ? methodHints.map(m => `// ${m}`).join('\n') : "// None detected";
        report += `\n\n// --- Constant Pool Identifiers & Strings ---\n`;
        report += fieldOrNames.join(', ');

        out.textContent = report;
    };
    reader.readAsArrayBuffer(file);
}
