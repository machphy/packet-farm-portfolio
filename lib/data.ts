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
    "SOC Analyst at Airtel Digital. I monitor IBM QRadar alerts on a 30-minute SLA across 16 African OpCos, correlating PA Firewall, WAF, Active Directory, infrastructure and EDR logs to separate true positives from noise. I investigate endpoints with CrowdStrike Falcon and build Cortex XSOAR playbooks in Python to automate response. Before that I was a Red Team intern, and I found and fixed CVE-2025-67485.",
  stats: [
    { label: "African OpCos monitored", value: "16" },
    { label: "Alert response SLA", value: "30m" },
    { label: "CVE published (CVSS 5.3)", value: "1" },
    { label: "Tech events led", value: "20+" },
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
    role: "Security Operations Center Analyst",
    org: "Airtel Digital",
    period: "Jun 2025 – Present",
    crop: "🌾",
    points: [
      "SIEM monitoring & investigation: work IBM QRadar alerts within a 30-minute SLA across 16 African OpCos.",
      "Correlate PA Firewall, CWAF/WAF, infrastructure, Active Directory and EDR logs to confirm true positives and escalate incidents.",
      "Investigate CrowdStrike Falcon alerts with Advanced Search across hosts, servers and user activity.",
      "Design and maintain Cortex XSOAR playbooks in Python (UCD format) to automate response actions.",
      "Weed out false positives and escalate high-severity incidents to L2 with full logs and investigation notes.",
    ],
  },
  {
    season: "Season 2 · Growing",
    role: "Cyber Security Intern (Red Team)",
    org: "Airtel Digital, Gurugram",
    period: "Nov 2024 – Feb 2025",
    crop: "🌱",
    points: [
      "Tested web applications for OWASP Top 10 vulnerabilities with Burp Suite.",
      "Wrote findings up with root cause, exploitation impact and remediation steps.",
      "Promoted to full-time Security Analyst based on performance and hands-on SOC work.",
    ],
  },
  {
    season: "Season 1 · Sowing",
    role: "B.Tech, Computer Science & Engineering",
    org: "ITM GIDA, Gorakhpur",
    period: "2021 – 2025",
    crop: "🌰",
    points: [
      "First author of a peer-reviewed paper at CIST 2025 (Paper Code: CIST-25-T1-6515).",
      "Microsoft Learn Student Ambassador (Alpha), Jul 2024 – Jun 2025: ran workshops and learning programs.",
      "Event Manager, Parampara Fest 2024: led 20+ technical events including hackathons and bug-bounty contests.",
      "Built RCIMAT, a real-time cyber incident monitoring platform on a private intranet.",
    ],
  },
];

export type SeedPacket = {
  name: string;
  crop: string;
  variety: string;
  color: string;
  skills: string[];
  proof: string[];
  grownAt: string;
};

export const seedPackets: SeedPacket[] = [
  {
    name: "SOC & Incident Response",
    crop: "🌾",
    variety: "Blue-team wheat",
    color: "#f59e0b",
    skills: ["Security monitoring", "Incident investigation", "Incident escalation", "Incident response", "Severity-based prioritization", "IOC analysis", "Threat detection"],
    proof: [
      "Work alerts on a 30-minute SLA across 16 African OpCos",
      "Escalate high-severity incidents to L2 with logs and investigation notes",
    ],
    grownAt: "Airtel Digital SOC",
  },
  {
    name: "SIEM & Log Analysis",
    crop: "🌽",
    variety: "QRadar corn",
    color: "#16a34a",
    skills: ["IBM QRadar", "Offense investigation", "Log correlation", "Log analysis", "Alert monitoring"],
    proof: [
      "Correlate PA Firewall, CWAF/WAF, AD, infrastructure and EDR events",
      "Separate true positives from noise before escalating",
    ],
    grownAt: "Airtel Digital SOC",
  },
  {
    name: "EDR, NDR & SOAR",
    crop: "🍅",
    variety: "Falcon tomatoes",
    color: "#dc2626",
    skills: ["CrowdStrike Falcon", "Darktrace", "Cortex XSOAR", "Alert investigation", "Playbook development", "Security automation"],
    proof: [
      "Hunt endpoint activity with Falcon Advanced Search",
      "Build XSOAR playbooks in Python (UCD format) to automate response",
    ],
    grownAt: "Airtel Digital SOC",
  },
  {
    name: "Security Testing",
    crop: "🥕",
    variety: "Red-team carrots",
    color: "#ea580c",
    skills: ["Burp Suite", "Nmap", "OWASP Top 10", "Root cause analysis", "Responsible disclosure"],
    proof: [
      "Red Team intern: OWASP Top 10 testing on web apps",
      "Found, fixed and disclosed CVE-2025-67485 in mad-proxy",
    ],
    grownAt: "Red Team internship + research",
  },
  {
    name: "Programming, Automation & DevOps",
    crop: "🌻",
    variety: "Python sunflowers",
    color: "#7c3aed",
    skills: ["Python", "Git & GitHub", "Flask", "React", "REST APIs", "Docker", "MongoDB", "PostgreSQL", "Scikit-learn"],
    proof: [
      "Python automations for XSOAR",
      "Built RCIMAT end to end: APIs, ML, dashboard",
      "80+ public repos on GitHub",
    ],
    grownAt: "Work, projects and GitHub",
  },
];

export const toolbelt = [
  "IBM QRadar", "CrowdStrike Falcon", "Darktrace", "Cortex XSOAR", "Burp Suite", "Nmap", "Python", "Flask",
  "React", "Docker", "PostgreSQL", "MongoDB", "Git", "Linux", "Scikit-learn", "Palo Alto FW logs", "Active Directory",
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
      "Full-stack platform for real-time incident collection, ML classification and threat visualization. I wired five machines into a private intranet through a central switch, forwarded their logs to a central server and the SIEM, classified incidents with scikit-learn, and served it all through REST APIs and a live dashboard.",
    stack: ["Python", "Flask", "React", "Scikit-learn", "MongoDB", "PostgreSQL", "Docker"],
    flow: [
      { id: "h", label: "5 hosts", sub: "private intranet", icon: "🖥️" },
      { id: "s", label: "Switch", sub: "central", icon: "🔀" },
      { id: "l", label: "Log server", sub: "collect + forward", icon: "📥" },
      { id: "m", label: "ML classify", sub: "scikit-learn", icon: "🧠" },
      { id: "d", label: "Dashboard", sub: "React + REST", icon: "📊" },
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
    text: "HTTPS policy bypass in mad-proxy. CVSS 5.3, CWE-693. Published via GitHub Security Advisory and NVD.",
    href: "https://nvd.nist.gov/vuln/detail/CVE-2025-67485",
  },
  {
    icon: "📜",
    title: "CIST 2025 paper",
    text: "First author, peer-reviewed. Accepted 20 Apr 2025 · CIST-25-T1-6515.",
  },
  {
    icon: "🚀",
    title: "Intern → Analyst",
    text: "Promoted from Red Team intern to full-time Security Analyst at Airtel Digital.",
  },
  {
    icon: "🪟",
    title: "Microsoft Student Ambassador",
    text: "Alpha ambassador, 2024–25. Ran technical workshops and learning programs.",
  },
  {
    icon: "🎪",
    title: "Event Manager",
    text: "Parampara Fest 2024: 20+ technical events, hackathons and bug-bounty contests.",
  },
  {
    icon: "🛡️",
    title: "TryHackMe",
    text: "Hands-on SOC and offensive security labs.",
    href: "https://tryhackme.com/p/rajeevsharmamach",
  },
  {
    icon: "🎖️",
    title: "Credly badges",
    text: "Verified cybersecurity credentials and technical badges.",
    href: "https://www.credly.com/users/rajeev-sharma.an79053",
  },
];
