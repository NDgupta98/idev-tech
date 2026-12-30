# idev-tech — Free Client-Side Developer & Media Utilities

Live Website: **[https://idev.org.uk](https://idev.org.uk)**

**idev-tech** is a fast, privacy-first suite of browser-based utilities built for Java, Spring Boot, and web developers. Every tool runs **100% locally in your browser** using vanilla JavaScript and HTML5 Canvas—meaning your JSON payloads, XML schemas, JWT tokens, compiled `.class` files, and images are never uploaded to or stored on any server.

---

## Included Tools

* **[JSON Formatter & Validator](https://idev.org.uk)** — Beautify, minify, and validate REST API JSON payloads locally with 2-space or 4-space indentation.
* **[JSON & XML to Java POJO Generator](https://idev.org.uk)** — Convert nested JSON objects, arrays, and XML payloads into **Lombok (`@Data`)** classes, immutable **Java 17+ `record` types**, or plain Java beans with optional Jackson annotations.
* **[Java `.class` Bytecode Inspector](https://idev.org.uk)** — Inspect compiled Java `.class` files offline to check target JDK bytecode versions (Java 8 through 23), referenced class imports, and method descriptors.
* **[Spring Cron Expression Generator & Explainer](https://idev.org.uk)** — Build, validate, and translate 6-field Spring `@Scheduled` and 5-field Linux crontab expressions with ready-to-paste Java snippets.
* **[JWT Decoder & Token Inspector](https://idev.org.uk)** — Decode JSON Web Token headers, payload claims, and `exp`/`iat` timestamps safely inside browser memory.
* **[Free Online Image Resizer & Format Converter](https://idev.org.uk)** — Resize photos by exact pixels, compress file size in KB, and convert between JPG, PNG, and WebP formats using HTML5 Canvas.

---

## Key Features

* **100% Client-Side Privacy:** Zero backend API calls or database storage—all processing clears immediately when you close or refresh your tab.
* **Zero External Framework Bloat:** Built with pure semantic HTML5, modern CSS3, and Vanilla JavaScript for near-instant load times.
* **SEO & Accessibility Ready:** Includes Schema.org `WebApplication` & `FAQPage` structured data, canonical URLs, and XML sitemaps.

---

## Project Structure

```text
idev-tech/
├── index.html           # Main hub (JSON Formatter, POJO Generator, .class Inspector)
├── app.js               # Core logic for JSON, XML-to-POJO, and bytecode parsing
├── cron-generator.html  # Spring @Scheduled & Unix cron expression builder
├── cron.js              # Cron parser and plain-English translator
├── jwt-decoder.html     # Client-side JWT decoder and expiration checker
├── jwt.js               # Base64URL decoder and timestamp validator
├── image-resizer.html   # HTML5 Canvas image resizer, compressor, and converter
├── style.css            # Shared responsive stylesheet
├── sitemap.xml          # Search engine sitemap
├── robots.txt           # Crawler rules
├── privacy-policy.html  # Privacy disclosure
├── terms.html           # Terms of service
└── contact.html         # Support contact page
```

---

## Deployment

Hosted on **Cloudflare Pages** with continuous deployment from GitHub (`master` branch) and global HTTPS.
