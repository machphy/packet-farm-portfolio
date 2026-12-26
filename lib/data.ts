export const profile = {
  name: "Rajeev Kr Sharma",
  handle: "machphy",
  title: "SOC Analyst · Incident Response · Threat Detection",
  tagline: "I professionally overthink computers.",
  location: "Bengaluru, India",
  company: "Airtel Digital",
  email: "rajeevsharmamachphy@gmail.com",
  links: {
    github: "https://github.com/machphy",
    linkedin: "https://www.linkedin.com/in/rajeev-sharma-b0b10324b/",
    tryhackme: "https://tryhackme.com/p/rajeevsharmamach",
    credly: "https://www.credly.com/users/rajeev-sharma.an79053",
    cve: "https://nvd.nist.gov/vuln/detail/CVE-2025-67485",
  },
  summary:
    "SOC Analyst working across SIEM operations, alert triage, threat detection and incident response in a high-volume enterprise environment. I correlate logs, EDR/NDR telemetry and SOAR playbooks to find and contain threats. I'm also a published CVE researcher and a former Red Team intern, and I write Python to automate the boring parts of security.",
  stats: [
    { label: "Alerts triaged / shift", value: "90+" },
    { label: "False positives cut", value: "35%" },
    { label: "CVE published", value: "1" },
    { label: "Detection accuracy (RCIMAT)", value: "92%" },
  ],
};

export type Season = {
  season: string;
  role: string;
  org: string;
  period: string;
  crop: string;
  points: string[];
};

export const seasons: Season[] = [
  {
    season: "Season 3 · Harvest",
    role: "Security Operations Center (SOC) Analyst",
    org: "Airtel Digital",
    period: "Jun 2025 – Present",
    crop: "🌾",
    points: [
      "Triage 90+ security alerts per shift in IBM QRadar: offense analysis, correlation, and escalation of high-severity incidents.",
      "Investigate endpoint and network threats with CrowdStrike Falcon and Darktrace NDR: suspicious processes, command lines, anomalous traffic.",
      "Run IR and enrichment workflows in Cortex XSOAR, and build and refine playbooks to cut manual investigation time.",
      "Cut false positives by 35% by tuning SIEM detection rules with L2 teams, plus Python log-processing automation.",
    ],
  },
  {
    season: "Season 2 · Growing",
    role: "Cyber Security Intern, Red Team",
    org: "Airtel Digital, Gurugram",
    period: "Nov 2024 – Feb 2025",
    crop: "🌱",
    points: [
      "Web and mobile app security assessments with Burp Suite, OWASP ZAP and DVWA.",
      "Found and exploited OWASP Top 10 issues; Android app analysis with APKTool and ADB.",
      "Mapped attack surfaces with Nmap; wrote reports with root cause, impact and remediation.",
      "Converted from intern to full-time SOC Analyst based on performance.",
    ],
  },
  {
    season: "Season 1 · Sowing",
    role: "B.Tech, Computer Science",
    org: "ITM GIDA, Gorakhpur",
    period: "2021 – 2025",
    crop: "🌰",
    points: [
      "First-author paper accepted at CIST 2025 (Paper Code: CIST-25-T1-6515).",
      "Built RCIMAT, a real-time EDR/SIEM simulation platform with ML-based detection.",
      "TryHackMe SOC Level 1 path: incident response, SIEM, threat detection, red team fundamentals.",
    ],
  },
];

export type SkillField = { name: string; layer: string; items: { n: string; lvl: number }[] };

export const skillFields: SkillField[] = [
  {
    name: "Security Operations & IR",
    layer: "L7",
    items: [
      { n: "Alert triage", lvl: 95 },
      { n: "SIEM correlation", lvl: 90 },
      { n: "Detection engineering", lvl: 80 },
      { n: "Threat hunting", lvl: 75 },
      { n: "Incident response", lvl: 85 },
    ],
  },
  {
    name: "SIEM · EDR · NDR · SOAR",
    layer: "L6",
    items: [
      { n: "IBM QRadar", lvl: 92 },
      { n: "CrowdStrike Falcon", lvl: 82 },
      { n: "Darktrace NDR", lvl: 78 },
      { n: "Cortex XSOAR", lvl: 80 },
    ],
  },
  {
    name: "Networking & Protocols",
    layer: "L3/L4",
    items: [
      { n: "TCP/IP", lvl: 85 },
      { n: "DNS", lvl: 82 },
      { n: "HTTP/TLS", lvl: 85 },
      { n: "Nmap recon", lvl: 88 },
    ],
  },
  {
    name: "AppSec & Pentesting",
    layer: "L7",
    items: [
      { n: "OWASP Top 10", lvl: 90 },
      { n: "Burp Suite", lvl: 88 },
      { n: "OWASP ZAP / SQLmap", lvl: 80 },
      { n: "Android (APKTool, ADB)", lvl: 70 },
    ],
  },
  {
    name: "Code & Automation",
    layer: "L5",
    items: [
      { n: "Python", lvl: 88 },
      { n: "Bash", lvl: 80 },
      { n: "Flask / REST APIs", lvl: 78 },
      { n: "Go / JS", lvl: 60 },
    ],
  },
  {
    name: "Platforms",
    layer: "L1/L2",
    items: [
      { n: "Linux (Ubuntu)", lvl: 90 },
      { n: "Windows", lvl: 78 },
      { n: "Docker", lvl: 70 },
      { n: "VMware / VirtualBox", lvl: 80 },
    ],
  },
];

export type FlowNode = { id: string; label: string; sub?: string; icon: string };
export type Featured = {
  repo: string;
  title: string;
  blurb: string;
  stack: string[];
  flow: FlowNode[];
  badge?: string;
};

export const featured: Featured[] = [
  {
    repo: "mad-proxy",
    title: "mad-proxy",
    badge: "CVE-2025-67485",
    blurb:
      "Transparent HTTP/HTTPS interception proxy with domain-level block/allow rules. I found an HTTPS policy bypass caused by SNI/Host header mismatch, fixed it in v0.4, and disclosed it responsibly (CVSS 5.3, CWE-693).",
    stack: ["Python", "TLS", "mitm", "iptables"],
    flow: [
      { id: "c", label: "Client", sub: "L7 HTTPS", icon: "💻" },
      { id: "t", label: "iptables", sub: "L3 redirect", icon: "🧱" },
      { id: "p", label: "mad-proxy", sub: "SNI == Host?", icon: "🕵️" },
      { id: "r", label: "Policy", sub: "allow / block", icon: "📜" },
      { id: "i", label: "Internet", sub: ":443", icon: "🌐" },
    ],
  },
  {
    repo: "Real-Time-Cyber-Incident-Monitoring-and-Analysis-Tool",
    title: "RCIMAT: Real-Time Incident Monitoring",
    badge: "★ most starred",
    blurb:
      "Full-stack EDR/SIEM simulation platform. Random Forest and LSTM models reach 92% detection accuracy, with live dashboards, threat-intel feeds, entropy-based anomaly detection and automated IP blocking.",
    stack: ["Python", "Flask", "scikit-learn", "Socket.IO", "PostgreSQL"],
    flow: [
      { id: "l", label: "Logs", sub: "syslog / net", icon: "📥" },
      { id: "f", label: "Features", sub: "entropy, rates", icon: "⚙️" },
      { id: "m", label: "RF + LSTM", sub: "92% acc", icon: "🧠" },
      { id: "d", label: "Dashboard", sub: "Socket.IO", icon: "📊" },
      { id: "b", label: "Auto-block", sub: "iptables drop", icon: "⛔" },
    ],
  },
  {
    repo: "C2-Infrastructure-Security",
    title: "C2 Infrastructure Detection",
    blurb:
      "Detection engineering for command-and-control infrastructure: beaconing patterns, suspicious TLS fingerprints, and IOC correlation turned into detections.",
    stack: ["Python", "Detection", "Threat Intel"],
    flow: [
      { id: "h", label: "Host", sub: "beacon 60s", icon: "🖥️" },
      { id: "s", label: "Switch", sub: "SPAN port", icon: "🔀" },
      { id: "n", label: "Sensor", sub: "JA3 / timing", icon: "📡" },
      { id: "r", label: "Rule", sub: "match IOC", icon: "🎯" },
      { id: "a", label: "Alert", sub: "SOC queue", icon: "🚨" },
    ],
  },
  {
    repo: "malicious-domains",
    title: "malicious-domains",
    blurb:
      "Pulls in public OSINT malicious-domain feeds, normalizes and deduplicates IOCs, and generates ready-to-use blocklists.",
    stack: ["Python", "OSINT", "IOC"],
    flow: [
      { id: "f", label: "OSINT feeds", sub: "N sources", icon: "🛰️" },
      { id: "n", label: "Normalize", sub: "punycode, case", icon: "🧹" },
      { id: "d", label: "Dedupe", sub: "set()", icon: "🧺" },
      { id: "o", label: "Blocklist", sub: "DNS sinkhole", icon: "🚫" },
    ],
  },
  {
    repo: "PolyProxy_polymorphic-proxy-tunneling-system",
    title: "PolyProxy",
    blurb:
      "Research project on advanced tunneling and virtual networking with FRP: multi-hop tunnels and network virtualization.",
    stack: ["Go", "FRP", "Tunneling"],
    flow: [
      { id: "a", label: "Agent", sub: "behind NAT", icon: "📦" },
      { id: "t", label: "Tunnel", sub: "TCP mux", icon: "🚇" },
      { id: "r", label: "Relay", sub: "frps", icon: "🗼" },
      { id: "o", label: "Operator", sub: "L4 forward", icon: "🧑‍💻" },
    ],
  },
];

export const trophies = [
  {
    icon: "🏆",
    title: "CVE-2025-67485",
    text: "HTTPS policy bypass in mad-proxy. Published via GitHub Security Advisory and NVD.",
    href: "https://nvd.nist.gov/vuln/detail/CVE-2025-67485",
  },
  {
    icon: "📜",
    title: "CIST 2025 paper",
    text: "First author, peer-reviewed cybersecurity paper. Paper Code: CIST-25-T1-6515.",
  },
  {
    icon: "🛡️",
    title: "TryHackMe: SOC Level 1",
    text: "Hands-on labs: incident response, SIEM operations, threat detection.",
    href: "https://tryhackme.com/p/rajeevsharmamach",
  },
  {
    icon: "🎖️",
    title: "Credly badges",
    text: "Verified certifications and badges.",
    href: "https://www.credly.com/users/rajeev-sharma.an79053",
  },
  {
    icon: "🚀",
    title: "Intern → full-time",
    text: "Converted from Red Team intern to SOC Analyst at Airtel Digital.",
  },
];

export const OSI = [
  { n: 7, name: "Application", pdu: "Data", hdr: "HTTP GET /", color: "#f97316", farm: "Farmer orders seeds" },
  { n: 6, name: "Presentation", pdu: "Data", hdr: "TLS 1.3 encrypt", color: "#eab308", farm: "Seeds sealed in a sack" },
  { n: 5, name: "Session", pdu: "Data", hdr: "session id 0x7a", color: "#84cc16", farm: "Delivery booked" },
  { n: 4, name: "Transport", pdu: "Segment", hdr: "TCP :51234 → :443", color: "#22c55e", farm: "Sacks numbered on the trailer" },
  { n: 3, name: "Network", pdu: "Packet", hdr: "IP 10.0.0.7 → 142.250.x", color: "#06b6d4", farm: "Route picked: village road" },
  { n: 2, name: "Data Link", pdu: "Frame", hdr: "MAC aa:bb → cc:dd", color: "#6366f1", farm: "Tractor to the next gate" },
  { n: 1, name: "Physical", pdu: "Bits", hdr: "0101 1100 …", color: "#a855f7", farm: "Wheels on the dirt" },
];
