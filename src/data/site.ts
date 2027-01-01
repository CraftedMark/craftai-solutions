export interface TelemetryMeta {
  origin: string;
  coords: string;
  status: string;
  email: string;
}

export interface ExtrusionLayer {
  id: 'physical' | 'matrix' | 'software';
  index: string;
  code: string;
  word: string;
  summary: string;
  spec: string;
}

export interface PatchBay {
  id: 'unifi' | 'ai' | 'software' | 'infra';
  port: string;
  code: string;
  tag: string;
  scopeLabel: string;
  title: string;
  summary: string;
  before: string;
  after: string;
  window: string;
  deliverables: string[];
  monolithFocus: number;
}

export interface CorridorStep {
  num: string;
  code: string;
  title: string;
  gate: string;
  cadence: string;
  desc: string;
}

export interface LedgerStat {
  value: number;
  prefix?: string;
  suffix: string;
  code: string;
  label: string;
}

export const telemetryMeta: TelemetryMeta = {
  origin: 'LOS ANGELES, CA',
  coords: '34.0522 N / 118.2437 W',
  status: 'UPLINK READY',
  email: 'mark@craftai.solutions',
};

export const extrusionLayers: ExtrusionLayer[] = [
  {
    id: 'physical',
    index: '01',
    code: 'STRATUM 01 // PHYSICAL FABRIC',
    word: 'Physical Fabric.',
    summary:
      'Site-surveyed UniFi Wi-Fi 7, 10G SFP+ switching, access control, and camera security built as one deterministic backbone.',
    spec: '10GBASE-LR · VLAN SEGMENTED · POE++',
  },
  {
    id: 'matrix',
    index: '02',
    code: 'STRATUM 02 // WORKFLOW MATRIX',
    word: 'Workflow Matrix.',
    summary:
      'Custom AI agents wired directly into your ERP, CRM, Slack, and document pipelines so repetitive operations execute reliably.',
    spec: 'AGENT ROUTING · DETERMINISTIC GUARDRAILS',
  },
  {
    id: 'software',
    index: '03',
    code: 'STRATUM 03 // APPLICATION CORE',
    word: 'Bespoke Software.',
    summary:
      'Operational web consoles, native Apple apps, and hardened PostgreSQL APIs shaped around how your team actually works.',
    spec: 'WEB + NATIVE · POSTGRESQL · ZERO BLOAT',
  },
];

export const patchBays: PatchBay[] = [
  {
    id: 'unifi',
    port: 'PORT 01',
    code: 'SFP-01 // 10G-LR',
    tag: 'Networks',
    scopeLabel: 'UniFi Networks',
    title: 'UniFi Network Architecture',
    summary:
      'Enterprise rack design, clean cabling, seamless roaming, and unified security cameras managed through a single controller.',
    before: 'Consumer mesh drops, flat insecure Wi-Fi, blind camera spots, mystery outages.',
    after: 'Redundant UniFi 10G fiber switching, isolated VLANs, Protect NVR, live telemetry.',
    window: '1 to 3 weeks typical cutover',
    deliverables: [
      'RF site surveys and floorplan heatmaps',
      'Rack switching, SFP+ fiber trunks and clean patching',
      'UniFi Protect cameras and door access control',
      'WireGuard VPN and multi-site interconnects',
      'Proactive link monitoring and firmware governance',
    ],
    monolithFocus: 0,
  },
  {
    id: 'ai',
    port: 'PORT 02',
    code: 'MTX-02 // VEC-BUS',
    tag: 'Automation',
    scopeLabel: 'AI Automation',
    title: 'AI Workflow Automation',
    summary:
      'Production AI agents and event-driven automations that move orders, documents, and approvals across your tools without copy-paste.',
    before: 'Manual spreadsheet re-entry, stalled inbox handoffs, brittle zap chains.',
    after: 'Auditable AI pipelines connected to your real databases, APIs, and Slack.',
    window: '2 to 4 weeks to production pilot',
    deliverables: [
      'Operational bottleneck audit and ROI scoping',
      'Custom AI agents with human-in-the-loop checkpoints',
      'ERP, CRM, EDI, and Slack/email integrations',
      'PDF, invoice and document extraction pipelines',
      'Exception alerts and full execution audit logs',
    ],
    monolithFocus: 1,
  },
  {
    id: 'software',
    port: 'PORT 03',
    code: 'APP-03 // CORE-IO',
    tag: 'Development',
    scopeLabel: 'Custom Software',
    title: 'Custom Software & Native Apps',
    summary:
      'Fast internal consoles, customer portals, and native iOS/macOS applications engineered for clarity and long-term ownership.',
    before: 'Rigid SaaS workarounds, five disconnected logins, slow legacy dashboards.',
    after: 'One purpose-built interface over a clean, documented database you own.',
    window: '4 to 8 weeks from spec to v1',
    deliverables: [
      'Operational web apps and internal consoles',
      'Native iOS, iPadOS and macOS Swift applications',
      'PostgreSQL schema design, migrations and fast APIs',
      'Docker, VPS and on-prem deployment automation',
      'Source ownership, runbooks and ongoing iteration',
    ],
    monolithFocus: 2,
  },
  {
    id: 'infra',
    port: 'PORT 04',
    code: 'OPS-04 // GUARD',
    tag: 'Stewardship',
    scopeLabel: 'IT Infrastructure',
    title: 'IT Infrastructure Management',
    summary:
      'Linux and macOS servers, automated encrypted offsite backups, SSO hardening, and uptime monitoring handled quietly in the background.',
    before: 'Untested backups, shared passwords, nobody watching disk or certificate expiry.',
    after: 'Verified 3-2-1 backups, least-privilege access, automated health probes.',
    window: 'Continuous retainer or turnkey hardening',
    deliverables: [
      'Server provisioning, TLS/reverse-proxy and firewalling',
      'Automated offsite backups with restore drills',
      'SSO, network segmentation and secret hygiene',
      '24/7 uptime probes and instant outage routing',
      'Direct Slack and phone escalation to on-call engineers',
    ],
    monolithFocus: 3,
  },
];

export const trunkSummary = {
  id: 'all',
  port: 'TRUNK',
  code: 'BUS-ALL // FULL STACK',
  tag: 'Unified Stack',
  title: 'All Four Layers, One Signal Path',
  summary:
    'Combine rack switching, automated pipelines, operational software, and ongoing monitoring under one engineering team that owns how every layer talks to the next.',
  before: 'Three vendors blaming each other whenever Wi-Fi, ERP syncs, or internal apps stall.',
  after: 'Single topology, unified documentation, one direct accountability line from fiber to UI.',
  window: 'Phased rollout scoped in week 1',
  deliverables: [
    'End-to-end site, network and workflow audit',
    'Unified UniFi switching, security and remote access',
    'AI automations integrated with live operational data',
    'Custom operator dashboards and internal tools',
    'Verified backups, uptime probes and direct SLA support',
  ],
};

export const corridorSteps: CorridorStep[] = [
  {
    num: '01',
    code: 'PHASE.01',
    title: 'Discovery & Audit',
    gate: 'GATE: HONEST BASELINE',
    cadence: 'DAYS 1 TO 3',
    desc: 'We walk your current rack, software stack, and bottlenecks. No jargon, no vendor upsell, just a plain map of what is solid and what breaks under load.',
  },
  {
    num: '02',
    code: 'PHASE.02',
    title: 'Architecture & Fixed Plan',
    gate: 'GATE: SIGNED SCOPE & COST',
    cadence: 'WEEK 1',
    desc: 'You get an explicit topology, deliverable list, schedule, and fixed cost before a single cable is pulled or repository branch is created.',
  },
  {
    num: '03',
    code: 'PHASE.03',
    title: 'Build, Cutover & Handoff',
    gate: 'GATE: VERIFIED IN PROD',
    cadence: 'WEEKS 2+',
    desc: 'We configure hardware, wire automations, ship tested software, and execute low-downtime cutovers with runbooks and training so your team owns it.',
  },
  {
    num: '04',
    code: 'PHASE.04',
    title: 'Telemetry & Direct Support',
    gate: 'GATE: CONTINUOUS UPTIME',
    cadence: 'ONGOING',
    desc: 'Monitoring watches links, backups, certs, and queues while giving you a direct line to the engineers who built your stack. No tier-one ticket queues after go-live.',
  },
];

export const ledgerStats: LedgerStat[] = [
  {
    value: 500,
    suffix: '+',
    code: 'NODES.DEPLOYED',
    label: 'Switches, APs, cameras and endpoints running',
  },
  {
    value: 50,
    suffix: '+',
    code: 'SYSTEMS.SHIPPED',
    label: 'Businesses and operational floors wired',
  },
  {
    value: 100,
    suffix: '%',
    code: 'RETENTION.RATE',
    label: 'Clients staying on after initial go-live',
  },
  {
    value: 1,
    prefix: '<',
    suffix: 'd',
    code: 'SLA.RESPONSE',
    label: 'Senior engineering response window',
  },
];

export interface PracticePod {
  code: string;
  title: string;
  focus: string;
}

export const practicePods: PracticePod[] = [
  {
    code: 'POD.01 // NET',
    title: 'Network & RF Architects',
    focus: 'UniFi 10G switching, Wi-Fi 7, fiber trunks, Protect and Access',
  },
  {
    code: 'POD.02 // AI',
    title: 'AI & Workflow Engineers',
    focus: 'Autonomous agents, ERP and EDI pipelines, human-in-the-loop ops',
  },
  {
    code: 'POD.03 // APP',
    title: 'Software & Data Systems',
    focus: 'Web consoles, native Apple apps, hardened PostgreSQL APIs',
  },
  {
    code: 'POD.04 // OPS',
    title: 'Infrastructure & Reliability',
    focus: 'Linux and macOS servers, verified 3-2-1 backups, 24/7 telemetry',
  },
];

export const practiceGuarantees = [
  'Senior specialists across hardware, AI, and software on every build',
  'Full topology docs, source ownership, and team handoff training',
  'Direct engineering response within one business day from Los Angeles',
];
