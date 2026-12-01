import { MachineState, ScenarioConfig } from '../types/game';

export interface BootcampLesson {
  id: string;
  step: number;
  commandLabel: string;
  exampleCommand: string;
  category: 'Networking' | 'DNS' | 'Processes & Ports' | 'Services & Permissions';
  title: string;
  whyItMatters: string;
  whatToLookFor: string;
  matchesCommand: (rawCmd: string) => boolean;
}

export const BOOTCAMP_MACHINE: MachineState = {
  hostname: 'WS-LAB-01',
  osName: 'Microsoft Windows 11 Pro (Training Lab)',
  osVersion: '10.0.22631 N/A Build 22631',
  domain: 'meridian.local',
  currentUser: 'MERIDIAN\\j.tech',
  currentDir: 'C:\\Users\\j.tech',
  bootTime: '24/11/2026, 08:00:00',
  adapterName: 'Ethernet0',
  adapterDescription: 'Intel(R) Ethernet Connection (14) I219-LM',
  macAddress: 'D4-3D-7E-11-90-55',
  dhcpEnabled: true,
  ipAddress: '192.168.10.55',
  subnetMask: '255.255.255.0',
  defaultGateway: '192.168.10.1',
  dnsServers: ['192.168.10.5'],
  dhcpServer: '192.168.10.5',
  realGatewayIp: '192.168.10.1',
  realDnsIp: '192.168.10.5',
  dhcpAssignedIp: '192.168.10.55',
  lanHosts: [
    { ip: '192.168.10.1', hostname: 'GW-CORE-01', mac: '00-1a-2b-3c-4d-01', respondsToPing: true, isGateway: true },
    { ip: '192.168.10.5', hostname: 'DC-CORE-01', mac: '00-1a-2b-3c-4d-05', respondsToPing: true, isDnsServer: true },
    { ip: '192.168.10.10', hostname: 'SRV-FILE01', mac: '00-1a-2b-3c-4d-10', respondsToPing: true },
    { ip: '192.168.10.80', hostname: 'PRN-DSP-01', mac: '3c-52-82-44-10-80', respondsToPing: true },
  ],
  internalDnsRecords: [
    { hostname: 'dc-core-01.meridian.local', ip: '192.168.10.5', ttl: 3600 },
    { hostname: 'srv-file01.meridian.local', ip: '192.168.10.10', ttl: 3600 },
    { hostname: 'erp.meridian.local', ip: '192.168.10.10', ttl: 1800 },
    { hostname: 'files.meridian.local', ip: '192.168.10.10', ttl: 1800 },
  ],
  rogueDnsActive: false,
  rogueDnsRecords: [],
  externalDnsRecords: [
    { hostname: 'portal.meridianfreight.co.uk', ip: '198.51.100.24', ttl: 300 },
    { hostname: 'dns.google', ip: '8.8.8.8', ttl: 300 },
  ],
  hostsFile: {},
  dnsCache: [
    { hostname: 'erp.meridian.local', ip: '192.168.10.10', ttl: 1680 },
  ],
  arpCache: [
    { ip: '192.168.10.1', mac: '00-1a-2b-3c-4d-01', type: 'dynamic' },
    { ip: '192.168.10.5', mac: '00-1a-2b-3c-4d-05', type: 'dynamic' },
    { ip: '192.168.10.10', mac: '00-1a-2b-3c-4d-10', type: 'dynamic' },
  ],
  services: [
    { name: 'Spooler', displayName: 'Print Spooler', state: 'RUNNING', startType: 'AUTO_START', binaryPath: 'C:\\Windows\\System32\\spoolsv.exe', account: 'LocalSystem', exitCode: 0, pid: 2210 },
    { name: 'Dnscache', displayName: 'DNS Client', state: 'RUNNING', startType: 'AUTO_START', binaryPath: 'C:\\Windows\\System32\\svchost.exe -k NetworkService', account: 'NT AUTHORITY\\NetworkService', exitCode: 0, pid: 1180 },
    { name: 'Dhcp', displayName: 'DHCP Client', state: 'RUNNING', startType: 'AUTO_START', binaryPath: 'C:\\Windows\\System32\\svchost.exe -k LocalServiceNetworkRestricted', account: 'NT AUTHORITY\\LocalService', exitCode: 0, pid: 1024 },
  ],
  processes: [
    { name: 'System', pid: 4, sessionName: 'Services', memUsageKb: 148 },
    { name: 'svchost.exe', pid: 1024, sessionName: 'Services', memUsageKb: 18100, services: ['Dhcp'] },
    { name: 'svchost.exe', pid: 1180, sessionName: 'Services', memUsageKb: 14800, services: ['Dnscache'] },
    { name: 'spoolsv.exe', pid: 2210, sessionName: 'Services', memUsageKb: 21400, services: ['Spooler'] },
    { name: 'msedge.exe', pid: 4012, sessionName: 'Console', memUsageKb: 118400 },
  ],
  netConnections: [
    { proto: 'TCP', localAddress: '192.168.10.55:49210', foreignAddress: '192.168.10.10:445', state: 'ESTABLISHED', pid: 4 },
    { proto: 'TCP', localAddress: '192.168.10.55:49218', foreignAddress: '192.168.10.5:389', state: 'ESTABLISHED', pid: 1180 },
    { proto: 'TCP', localAddress: '192.168.10.55:49302', foreignAddress: '198.51.100.24:443', state: 'ESTABLISHED', pid: 4012 },
  ],
  users: [
    { username: 'j.tech', fullName: 'Junior Systems Technician', active: true, lastLogon: '24/11/2026 08:05:12', groups: ['Domain Users', 'IT-Support'], comment: 'Training Lab Account' },
  ],
  localAdmins: ['Administrator', 'MERIDIAN\\Domain Admins', 'MERIDIAN\\IT-Support'],
  acls: {
    'C:\\PAYROLL_EXPORTS': [
      { principal: 'NT AUTHORITY\\SYSTEM', permissions: '(OI)(CI)(F)', type: 'ALLOW' },
      { principal: 'MERIDIAN\\HR-Payroll', permissions: '(OI)(CI)(M)', type: 'ALLOW' },
    ],
  },
  scheduledTasks: [
    { name: 'AD-Nightly-Backup', nextRun: '25/11/2026 01:00:00', status: 'Ready', runAs: 'SYSTEM', command: 'C:\\Windows\\System32\\wbadmin.exe start backup' },
  ],
  firewallBlockedIps: [],
  files: {
    'C:\\LOGS\\LAB_NOTES.TXT':
      'Welcome to WS-LAB-01! Everything on this machine is configured cleanly so you can learn what HEALTHY Windows command output looks like before investigating faults.',
    'C:\\WINDOWS\\SYSTEM32\\DRIVERS\\ETC\\HOSTS':
      '# Standard healthy Windows hosts file\r\n127.0.0.1       localhost',
  },
};

export const BOOTCAMP_SCENARIO_STUB: ScenarioConfig = {
  id: 'bootcamp-lab',
  number: 0,
  code: 'LAB-101',
  title: 'Command Bootcamp (Healthy Baseline)',
  difficulty: 'Practice Lesson',
  focusArea: 'Core Windows Troubleshooting Commands',
  ticket: {
    id: 'LAB-101',
    reportedAt: 'Training Lab',
    reporterName: 'Sarah Jenkins',
    reporterRole: 'IT Operations Manager',
    reporterAccount: 'MERIDIAN\\s.jenkins',
    workstation: 'WS-LAB-01',
    priority: 'Standard',
    subject: 'Practice all 10 core commands on a healthy workstation',
    description: 'Practice running every command you will need during your shift on a healthy baseline PC.',
    observedSymptoms: [],
  },
  initialMachine: BOOTCAMP_MACHINE,
  evidence: [],
  hypotheses: [],
  repairs: [],
  requiredRepairIds: [],
  verifications: [],
  hints: [],
  debrief: {
    fault: '',
    symptoms: '',
    evidence: [],
    diagnosis: '',
    resolution: '',
    realWorldLesson: '',
  },
  caseFileClue: {
    id: 'lab-clue',
    caseNumber: 0,
    caseCode: 'LAB-101',
    eventTime: 'Lab',
    title: '',
    summary: '',
    hostInvolved: 'WS-LAB-01',
    indicators: [],
  },
};

export const BOOTCAMP_LESSONS: BootcampLesson[] = [
  {
    id: 'boot-ipconfig',
    step: 1,
    commandLabel: 'ipconfig /all',
    exampleCommand: 'ipconfig /all',
    category: 'Networking',
    title: 'Inspect Full IPv4 Network Configuration',
    whyItMatters:
      'Always your first check for any network issue. Shows whether the PC uses DHCP or a static IP, its Subnet Mask, Default Gateway, and DNS Server.',
    whatToLookFor:
      'Notice a healthy Meridian PC has DHCP Enabled: Yes, Mask 255.255.255.0, Gateway 192.168.10.1, and DNS 192.168.10.5.',
    matchesCommand: (raw) => /^ipconfig\s+\/all$/i.test(raw.trim()),
  },
  {
    id: 'boot-ping',
    step: 2,
    commandLabel: 'ping 192.168.10.1',
    exampleCommand: 'ping 192.168.10.1',
    category: 'Networking',
    title: 'Test Connectivity With Ping',
    whyItMatters:
      'Sends ICMP echo requests to test if another device replies. Pinging a local IP (192.168.10.1) vs an external IP (8.8.8.8) proves whether a fault is inside the office or outside.',
    whatToLookFor:
      'Healthy output shows 4 replies with "0% loss" and fast response times (<1ms on LAN).',
    matchesCommand: (raw) => /^ping\s+\S+/i.test(raw.trim()),
  },
  {
    id: 'boot-tracert',
    step: 3,
    commandLabel: 'tracert 8.8.8.8',
    exampleCommand: 'tracert 8.8.8.8',
    category: 'Networking',
    title: 'Trace the Route Hop-by-Hop',
    whyItMatters:
      'Shows every router ("hop") your packets pass through to reach a destination. Immediately reveals whether packets die at Hop 1 (your own gateway) or further out on the internet.',
    whatToLookFor:
      'Hop 1 should always be the office router gw-core-01.meridian.local [192.168.10.1].',
    matchesCommand: (raw) => /^tracert\s+\S+/i.test(raw.trim()),
  },
  {
    id: 'boot-arp',
    step: 4,
    commandLabel: 'arp -a',
    exampleCommand: 'arp -a',
    category: 'Networking',
    title: 'Inspect the Local ARP Cache (IP ↔ MAC)',
    whyItMatters:
      'Lists IP addresses and hardware MAC addresses of nearby devices on the same LAN. Useful for spotting the real router IP or unrecognised rogue hardware.',
    whatToLookFor:
      'Healthy Meridian LAN shows 192.168.10.1, .5, and .10 with consistent 00-1a-2b-3c-4d-xx MAC addresses.',
    matchesCommand: (raw) => /^arp\s+-a$/i.test(raw.trim()),
  },
  {
    id: 'boot-route',
    step: 5,
    commandLabel: 'route print',
    exampleCommand: 'route print',
    category: 'Networking',
    title: 'Read the IPv4 Routing Table',
    whyItMatters:
      'Shows which IP range Windows considers "On-link" (reachable directly) vs what gets sent to the Default Gateway (0.0.0.0). Crucial for catching wrong subnet masks!',
    whatToLookFor:
      'Look for 192.168.10.0 with Netmask 255.255.255.0 (On-link) and 0.0.0.0 pointing to Gateway 192.168.10.1.',
    matchesCommand: (raw) => /^route\s+print$/i.test(raw.trim()),
  },
  {
    id: 'boot-nslookup',
    step: 6,
    commandLabel: 'nslookup erp.meridian.local',
    exampleCommand: 'nslookup erp.meridian.local',
    category: 'DNS',
    title: 'Test DNS Name Resolution',
    whyItMatters:
      'Translates human hostnames (like erp.meridian.local) into IP addresses and tells you WHICH DNS server answered. You can even test a specific server with "nslookup <name> 192.168.10.5".',
    whatToLookFor:
      'Healthy output shows Server: dc-core-01.meridian.local (192.168.10.5) resolving erp.meridian.local to 192.168.10.10.',
    matchesCommand: (raw) => /^nslookup\s+\S+/i.test(raw.trim()),
  },
  {
    id: 'boot-netstat',
    step: 7,
    commandLabel: 'netstat -ano',
    exampleCommand: 'netstat -ano',
    category: 'Processes & Ports',
    title: 'Inspect Active Network Connections & PIDs',
    whyItMatters:
      'Lists every open port and active connection along with the Process ID (PID) owning it. Essential for spotting suspicious outbound traffic or data leaks on servers.',
    whatToLookFor:
      'Read the Foreign Address column (where data is going) and note the PID on the right so you can look up which program owns it.',
    matchesCommand: (raw) => /^netstat(\s+-[a-z]+)?$/i.test(raw.trim()),
  },
  {
    id: 'boot-tasklist',
    step: 8,
    commandLabel: 'tasklist /svc',
    exampleCommand: 'tasklist /svc',
    category: 'Processes & Ports',
    title: 'Match Process IDs (PIDs) to Programs & Services',
    whyItMatters:
      'Pair this with netstat -ano! It shows every running program name, its PID, and which Windows Service launched it.',
    whatToLookFor:
      'Compare PIDs from netstat -ano against this list to identify which executable is using the network.',
    matchesCommand: (raw) => /^tasklist(\s+\/svc)?$/i.test(raw.trim()),
  },
  {
    id: 'boot-sc',
    step: 9,
    commandLabel: 'sc query Spooler',
    exampleCommand: 'sc query Spooler',
    category: 'Services & Permissions',
    title: 'Check Windows Service Health',
    whyItMatters:
      'Checks whether a background Windows service is RUNNING or STOPPED (and shows error codes like 1069 Logon Failure). Use "sc qc <service>" to see its file path and logon account.',
    whatToLookFor:
      'A healthy service shows STATE: 4 RUNNING and WIN32_EXIT_CODE: 0.',
    matchesCommand: (raw) => /^sc\s+(query|qc)(\s+\S+)?$/i.test(raw.trim()),
  },
  {
    id: 'boot-icacls',
    step: 10,
    commandLabel: 'icacls C:\\Payroll_Exports',
    exampleCommand: 'icacls C:\\Payroll_Exports',
    category: 'Services & Permissions',
    title: 'Audit Folder NTFS Permissions (ACL)',
    whyItMatters:
      'Displays exactly which users and groups are ALLOWED or DENIED access to a folder. Remember: in Windows NTFS, an explicit DENY always overrides ALLOW!',
    whatToLookFor:
      'Healthy Payroll_Exports grants access only to SYSTEM and MERIDIAN\\HR-Payroll—with zero DENY rules and no unauthorised users.',
    matchesCommand: (raw) => /^icacls\s+\S+/i.test(raw.trim()),
  },
];
