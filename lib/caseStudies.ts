import { featured, type FlowNode } from "./data";

export type CaseStudy = {
  repo: string;
  title: string;
  tagline: string;
  role: string;
  year: string;
  kind: string;
  badge?: string;
  problem: string[];
  approach: { step: string; detail: string }[];
  flow: FlowNode[];
  flowNote: string;
  challenges: { title: string; detail: string }[];
  results: string[];
  learned: string[];
  stack: string[];
  links: { label: string; href: string }[];
};

const flowOf = (repo: string) => featured.find((f) => f.repo === repo)?.flow ?? [];

export const caseStudies: CaseStudy[] = [
  {
    repo: "mad-proxy",
    title: "mad-proxy: Malicious Activity Detection Proxy",
    tagline: "A policy-driven HTTP/HTTPS interception proxy, plus the bypass I found in it, fixed and disclosed as a CVE.",
    role: "Author · security researcher",
    year: "2025",
    kind: "Security tool + vulnerability research",
    badge: "CVE-2025-67485",
    problem: [
      "Developers and small teams often want to see and control what their browser talks to, without deploying an enterprise secure web gateway.",
      "A local proxy that can read HTTPS traffic and enforce allow/block rules is the lightweight answer. But a proxy like that is only as good as its policy check: if a request can slip past the rule engine, the protection is an illusion.",
    ],
    approach: [
      { step: "Intercept", detail: "Built on mitmproxy so the browser's HTTP and HTTPS traffic flows through a local proxy (proxy_server.py), with a trusted root certificate for TLS interception." },
      { step: "Decide", detail: "Wrote a policy engine (policy_engine.py) that matches every request against domain rules in a simple YAML file (config.yaml): allow, block, log." },
      { step: "Observe", detail: "Real-time terminal logging of allowed and blocked requests so the user can see exactly what was enforced and why." },
      { step: "Attack my own tool", detail: "Reviewed the TLS and domain-matching logic as an attacker would, looking for requests that reach the internet without hitting a policy decision." },
      { step: "Fix and disclose", detail: "Root-caused the bypass, shipped the fix in v0.4, and published it through a GitHub Security Advisory and NVD." },
    ],
    flow: flowOf("mad-proxy"),
    flowNote: "The fix makes the SNI ⇄ Host check mandatory before the policy decision, so a mismatched request can no longer bypass the rules.",
    challenges: [
      { title: "SNI vs Host header mismatch", detail: "The policy matched on one identity of the request while the connection actually went to another. A client could present a harmless-looking value to the rule engine and still reach a blocked domain over HTTPS." },
      { title: "Fixing without breaking browsing", detail: "Validation had to be strict enough to stop the bypass but not break legitimate HTTPS sites, CDNs or redirects, so I tested against real browser traffic before releasing v0.4." },
      { title: "Responsible disclosure", detail: "I documented impact and root cause properly (CVSS 5.3, CWE-693: Protection Mechanism Failure) instead of just pushing a quiet patch." },
    ],
    results: [
      "CVE-2025-67485 assigned and published via GitHub Security Advisory and NVD",
      "Fix released in v0.4, with users told to upgrade",
      "A working YAML-driven block/allow proxy for Firefox, Chrome and Brave",
      "Written SOP for running and operating the proxy",
    ],
    learned: [
      "Security controls fail at the seams, here between the TLS layer and the application-layer check.",
      "Testing your own tool like an attacker is part of building it.",
      "A clear advisory (impact, root cause, fixed version) matters as much as the patch.",
    ],
    stack: ["Python", "mitmproxy", "TLS / SNI", "YAML policies", "Linux"],
    links: [
      { label: "GitHub repo", href: "https://github.com/machphy/mad-proxy" },
      { label: "NVD record", href: "https://nvd.nist.gov/vuln/detail/CVE-2025-67485" },
    ],
  },
  {
    repo: "Real-Time-Cyber-Incident-Monitoring-and-Analysis-Tool",
    title: "RCIMAT: Real-Time Cyber Incident Monitoring & Analysis Tool",
    tagline: "Collect incidents in real time, classify them with machine learning, and show them on a live dashboard.",
    role: "Full-stack + ML developer",
    year: "2024",
    kind: "SOC platform · final-year project",
    badge: "★ most starred",
    problem: [
      "Security incident information is scattered across logs, news sites and social media, and analysts lose time collecting it by hand before they can even start triage.",
      "The goal was one place that gathers incident data continuously, labels each incident by category and severity, and shows trends as they happen.",
    ],
    approach: [
      { step: "Build the network", detail: "Set up a private intranet of five systems connected through a central switch, with a central log server that collects their security logs and forwards them to the SIEM." },
      { step: "Collect", detail: "Added ingestion pipelines that scrape public sources (news sites and social media) alongside the intranet logs, scheduled so data keeps flowing in." },
      { step: "Classify", detail: "Trained scikit-learn models (with Pandas and NumPy for features) to classify incidents by type and severity; models are saved and loaded with Pickle." },
      { step: "Serve", detail: "A Flask REST API to store, query and retrieve incidents, backed by MongoDB and PostgreSQL." },
      { step: "Visualise", detail: "A React dashboard with live incident feeds, trend charts and analytical reports for monitoring." },
    ],
    flow: flowOf("Real-Time-Cyber-Incident-Monitoring-and-Analysis-Tool"),
    flowNote: "Logs and scraped incidents land in one pipeline, the classifier tags them, and the dashboard updates live.",
    challenges: [
      { title: "Messy, unlabeled input", detail: "Scraped text and raw logs have no consistent format, so normalising them into features the model could learn from was most of the ML work." },
      { title: "Real-time without overload", detail: "Ingestion jobs had to keep feeding data without hammering the sources or blocking the API. Scheduling and separating the pipeline from the web server solved it." },
      { title: "A realistic lab", detail: "Wiring five physical machines, a switch and a central log server taught me how log forwarding to a SIEM really works, not just in theory." },
    ],
    results: [
      "End-to-end platform: collection → classification → REST API → live dashboard",
      "Private five-host intranet with centralised log collection into the SIEM",
      "My most-starred repository on GitHub",
      "Containerised with Docker for consistent deployment",
    ],
    learned: [
      "Data quality decides model quality.",
      "How log pipelines and SIEM forwarding work end to end.",
      "Designing APIs and dashboards that SOC analysts can actually use.",
    ],
    stack: ["Python", "Flask", "React", "Scikit-learn", "Pandas", "NumPy", "MongoDB", "PostgreSQL", "Docker"],
    links: [{ label: "GitHub repo", href: "https://github.com/machphy/Real-Time-Cyber-Incident-Monitoring-and-Analysis-Tool" }],
  },
  {
    repo: "C2-Infrastructure-Security",
    title: "C2 Infrastructure Security: Detection & Defense Framework",
    tagline: "Catching command-and-control beaconing from network metadata alone, without decrypting a single byte.",
    role: "Detection engineer (blue team research)",
    year: "2025",
    kind: "Detection engineering",
    problem: [
      "Attackers use C2 channels to control compromised hosts, keep persistence and exfiltrate data. Most C2 traffic today is encrypted and blends in with normal HTTPS, so payload inspection doesn't help.",
      "SOC teams need detections that work on what they can always see: timing, destinations, DNS and TLS metadata.",
    ],
    approach: [
      { step: "Model the behaviour", detail: "Characterised C2 traffic as periodic outbound connections to a consistent IP and port over encrypted protocols, with very regular beacon intervals." },
      { step: "Generate safe data", detail: "Produced synthetic flow data that mimics realistic beaconing instead of running live malware, so the work stays ethical and reproducible." },
      { step: "Build the detector", detail: "beacon_detector.py groups flows by source, destination and port, calculates inter-arrival times, and flags low standard deviation as automated beaconing." },
      { step: "Turn it into SIEM logic", detail: "Wrote vendor-agnostic SIEM rules, QRadar-style correlation rules, DNS anomaly detections and IOC lists for enrichment." },
      { step: "Map to ATT&CK", detail: "Mapped detections to TA0011 Command and Control, T1071 Application Layer Protocol and T1573 Encrypted Channel." },
    ],
    flow: flowOf("C2-Infrastructure-Security"),
    flowNote: "Weak signals (timing, DNS entropy, TLS fingerprint, IOC match) are combined into one high-confidence, prioritised alert.",
    challenges: [
      { title: "False positives from legit schedulers", detail: "Updaters, backups and health checks also beacon. Adaptive per-host baselining compares each host to its own normal behaviour instead of one global threshold." },
      { title: "No payload visibility", detail: "The framework never decrypts traffic, so every signal had to come from metadata: connection regularity, destination consistency, DNS structure and TLS handshake traits." },
      { title: "Making it SOC-ready", detail: "Each detection had to plug into a real workflow: SIEM alert → IOC enrichment during triage → hunting pivots → isolate host or block IP." },
    ],
    results: [
      "A Python beacon detector that flags automated flows, e.g. avg interval 15.00s with stddev 0.00 across 8 connections",
      "Ready-to-adapt SIEM, QRadar and DNS anomaly rules plus IOC lists",
      "Layered detection: timing + baselining + DNS entropy + TLS fingerprint + IOC + risk scoring",
      "A reusable detection blueprint for SOC and threat-hunting teams",
    ],
    learned: [
      "Encrypted C2 can still be caught by how it behaves.",
      "Combining several weak signals beats any single signature.",
      "Good detections ship with context (ATT&CK, IOCs and a response action).",
    ],
    stack: ["Python", "pandas", "numpy", "Network flows", "QRadar rules", "MITRE ATT&CK", "Threat intel"],
    links: [{ label: "GitHub repo", href: "https://github.com/machphy/C2-Infrastructure-Security" }],
  },
  {
    repo: "malicious-domains",
    title: "malicious-domains: Open Threat Intel Feed Aggregator",
    tagline: "19+ public threat feeds turned into one clean, de-duplicated domain list that a SOC can use right away.",
    role: "Author · threat intel engineering",
    year: "2025",
    kind: "Threat intelligence pipeline",
    problem: [
      "Public threat-intel feeds are useful but messy: every source has its own format, lots of overlap, and stray URLs, IPs and paths mixed in.",
      "Analysts need one normalised list they can drop into a SIEM lookup, a DNS sinkhole or a firewall blocklist without cleaning it by hand every time.",
    ],
    approach: [
      { step: "Ingest losslessly", detail: "Raw feeds are stored untouched in sources/, so nothing upstream is ever lost or modified." },
      { step: "Extract strictly", detail: "combine_feeds.py pulls only valid domains with a strict regex, dropping URLs, IPs, paths and protocols." },
      { step: "De-duplicate and sort", detail: "Domains are de-duplicated and written in a deterministic sorted order, so Git diffs show exactly what changed between runs." },
      { step: "Publish formats", detail: "Outputs domains.txt (one per line for DNS and firewalls) and domains.csv (with a header for SIEM lookups and SOAR enrichment)." },
      { step: "Automate", detail: "update_feeds.sh refreshes the sources and can run from cron or a GitHub Action, making the pipeline CI/CD-ready." },
    ],
    flow: flowOf("malicious-domains"),
    flowNote: "Each layer has one job: sources stay raw, scripts normalise, and output/ holds the clean artifacts.",
    challenges: [
      { title: "Inconsistent feed formats", detail: "Hosts files, plain lists and CSVs with comments all had to go through one parser without letting junk through." },
      { title: "Stable, reviewable output", detail: "Idempotent runs and deterministic ordering mean a rerun with the same input produces the same file, which makes changes easy to review." },
      { title: "Usable by real tools", detail: "Documented how to load the output into Pi-hole/Bind/Unbound, Fortigate and Palo Alto blocklists, SIEM lookups and Cortex XSOAR playbooks." },
    ],
    results: [
      "One unified IOC dataset from 19+ raw feeds",
      "TXT and CSV outputs ready for DNS, firewall, SIEM and SOAR use",
      "Documented architecture, data model and feed sources",
      "Pipeline ready for scheduled updates",
    ],
    learned: [
      "Threat intel is a data-engineering problem first.",
      "Deterministic output makes security data auditable.",
      "Ship the integration guide with the data.",
    ],
    stack: ["Python", "Bash", "Regex", "OSINT feeds", "CSV/TXT IOC formats"],
    links: [{ label: "GitHub repo", href: "https://github.com/machphy/malicious-domains" }],
  },
  {
    repo: "PolyProxy_polymorphic-proxy-tunneling-system",
    title: "PolyProxy: Proxy Tunneling & Network Virtualisation Research",
    tagline: "Learning how attackers and admins tunnel through NAT and firewalls with FRP, so the traffic can be recognised and controlled.",
    role: "Researcher",
    year: "2025",
    kind: "Network research",
    problem: [
      "Reverse-proxy tunnels like FRP expose services that sit behind NAT and firewalls to the internet. Admins use them for remote access, and attackers use the same technique to keep a way back into a network.",
      "To defend against it, you first need to understand exactly how these tunnels are configured and what they look like on the wire.",
    ],
    approach: [
      { step: "Client ↔ server model", detail: "Ran frpc on a private machine and frps on a public server, forwarding local TCP/UDP services out through the relay." },
      { step: "Scale with port ranges", detail: "Used port range mapping (Go templates) to generate many proxies from a single config block." },
      { step: "Extend with plugins", detail: "Explored client plugins (http_proxy, socks5, static_file, http2https and more) and server-side manage plugins." },
      { step: "SSH tunnel gateway", detail: "Tested FRP's SSH gateway mode, where ssh -R alone creates a TCP proxy without running frpc." },
      { step: "Document", detail: "Wrote structured documentation of features, configs and commands for adaptive tunneling setups." },
    ],
    flow: flowOf("PolyProxy_polymorphic-proxy-tunneling-system"),
    flowNote: "The agent behind NAT dials out to the relay, so inbound firewall rules never see a new connection. This is exactly why tunnels are hard to spot.",
    challenges: [
      { title: "Outbound-only connections", detail: "Because the agent connects out, classic inbound firewall rules miss it. Understanding this changes how egress traffic should be monitored." },
      { title: "Config sprawl", detail: "Dozens of proxies quickly become unmanageable, and templated port ranges kept the configs readable." },
      { title: "Authentication surface", detail: "Plugins like http_proxy expose credentials and ports. Each one is a new attack surface if it's left open." },
    ],
    results: [
      "Working multi-proxy FRP setups, including plugins and an SSH gateway",
      "Clear reference documentation for tunneling configurations",
      "A defender's view of how tunnels look on the wire, which feeds into egress monitoring and C2 detection work",
    ],
    learned: [
      "Most tunnels are just long-lived outbound connections, so watch egress.",
      "The same technique is a tool or a threat depending on who uses it.",
      "Hands-on networking makes detection work much more concrete.",
    ],
    stack: ["Go", "FRP", "TCP/UDP", "SSH", "TOML configs"],
    links: [{ label: "GitHub repo", href: "https://github.com/machphy/PolyProxy_polymorphic-proxy-tunneling-system" }],
  },
];

export const caseStudyByRepo = new Map(caseStudies.map((c) => [c.repo, c]));
