import { DeckTab, ScenarioConfig, ScenarioProgress } from '../types/game';

export const REQUIRED_LEARN_QUESTIONS = 2;
export const REQUIRED_LEARN_COMMANDS = 2;

export interface LearnCoachStep {
  phase: string;
  headline: string;
  why: string;
  actionTab?: DeckTab;
  actionLabel?: string;
  showCommandHintsCta?: boolean;
}

export interface CommandHintOption {
  id: string;
  command: string;
  isRight: boolean;
  whatItDoes: string;
  whyForScenario: string;
  matchesExecuted: (rawCmd: string) => boolean;
}

export interface CommandEvaluationFeedback {
  command: string;
  isRight: boolean;
  whatItDoes: string;
  whyForScenario: string;
  canRunInTerminal?: boolean;
  alreadyExecuted?: boolean;
}

/**
 * Mixed right & wrong candidate commands for "Command Hints" in Learn as you play mode.
 * Deliberately ordered so correct and incorrect choices are mixed evenly.
 */
export const SCENARIO_COMMAND_HINTS: Record<string, CommandHintOption[]> = {
  'case-1': [
    {
      id: 'c1-hint-icacls',
      command: 'icacls C:\\Payroll_Exports',
      isRight: false,
      whatItDoes: 'Displays NTFS folder permissions (Allow/Deny rules) for users and groups.',
      whyForScenario:
        'Not the right fit here — Hannah can already open shared folders without Access Denied errors. Her fault is external internet routing, not local folder permissions.',
      matchesExecuted: (raw) => /^icacls\b/i.test(raw.trim()),
    },
    {
      id: 'c1-hint-ipconfig',
      command: 'ipconfig /all',
      isRight: true,
      whatItDoes: 'Shows full IPv4 adapter settings: IP address, Subnet Mask, DHCP status, Default Gateway, and DNS servers.',
      whyForScenario:
        'Right for Case 1 — since internal LAN shares work while external websites fail, inspecting the Default Gateway immediately shows whether traffic can leave the office subnet.',
      matchesExecuted: (raw) => /^ipconfig(\s+\/all)?$/i.test(raw.trim()),
    },
    {
      id: 'c1-hint-spooler',
      command: 'sc query Spooler',
      isRight: false,
      whatItDoes: 'Checks whether the local Windows Print Spooler background service is running or stopped.',
      whyForScenario:
        'Not the right fit here — Hannah reported dead internet access in her browser, not a printing problem.',
      matchesExecuted: (raw) => /^sc\s+(query|qc)\s+spooler\b/i.test(raw.trim()),
    },
    {
      id: 'c1-hint-ping',
      command: 'ping 8.8.8.8',
      isRight: true,
      whatItDoes: 'Sends ICMP echo probes directly to an external IP address to test outbound routing without relying on DNS.',
      whyForScenario:
        'Right for Case 1 — proving external IP packets time out while internal LAN shares work confirms a routing/gateway fault rather than a DNS issue.',
      matchesExecuted: (raw) => /^(ping|tracert)\s+(8\.8\.8\.8|192\.168\.10\.1|192\.168\.10\.10|192\.168\.10\.254)\b/i.test(raw.trim()),
    },
    {
      id: 'c1-hint-arp',
      command: 'arp -a',
      isRight: true,
      whatItDoes: 'Lists IP addresses and hardware MAC addresses of active devices responding on the local LAN.',
      whyForScenario:
        'Right for Case 1 — it exposes the real office gateway (192.168.10.1) and reveals whether any unfamiliar device is sitting on the subnet.',
      matchesExecuted: (raw) => /^arp\s+-a$/i.test(raw.trim()),
    },
  ],

  'case-2': [
    {
      id: 'c2-hint-nslookup',
      command: 'nslookup erp.meridian.local',
      isRight: false,
      whatItDoes: 'Queries a DNS server to resolve a domain hostname into an IP address.',
      whyForScenario:
        'Not the right fit here — David cannot even reach the core servers or gateway by IP, while his nearby label printer works. Check IP addressing and subnetting before DNS.',
      matchesExecuted: (raw) => /^nslookup\b/i.test(raw.trim()),
    },
    {
      id: 'c2-hint-ipconfig',
      command: 'ipconfig /all',
      isRight: true,
      whatItDoes: 'Displays the workstation IPv4 address, Subnet Mask, Default Gateway, and DNS configuration.',
      whyForScenario:
        'Right for Case 2 — inspecting the Subnet Mask reveals why .74 can reach nearby printer .80 while being completely cut off from .1, .5, and .10.',
      matchesExecuted: (raw) => /^ipconfig(\s+\/all)?$/i.test(raw.trim()),
    },
    {
      id: 'c2-hint-route',
      command: 'route print',
      isRight: true,
      whatItDoes: 'Prints the Windows IPv4 routing table showing which IP range is treated as local On-link vs. routed.',
      whyForScenario:
        'Right for Case 2 — it proves Windows narrowed the local network range to 192.168.10.64/26, stranding gateway 192.168.10.1 outside the local subnet.',
      matchesExecuted: (raw) => /^route\s+print$/i.test(raw.trim()),
    },
    {
      id: 'c2-hint-netuser',
      command: 'net user d.okafor',
      isRight: false,
      whatItDoes: 'Displays a Windows/domain user account status, last logon timestamp, and group memberships.',
      whyForScenario:
        'Not the right fit here — David is already signed in normally. His dispatch PC has a network isolation fault, not a locked user account.',
      matchesExecuted: (raw) => /^net\s+user\b/i.test(raw.trim()),
    },
    {
      id: 'c2-hint-ping',
      command: 'ping 192.168.10.1',
      isRight: true,
      whatItDoes: 'Tests direct Layer 3 network reachability to the office router IP address.',
      whyForScenario:
        'Right for Case 2 — comparing a failed ping to gateway .1 (or server .10) against a working ping to printer .80 proves partial LAN subnet isolation.',
      matchesExecuted: (raw) => /^ping\s+(192\.168\.10\.1|192\.168\.10\.10|192\.168\.10\.80|8\.8\.8\.8)\b/i.test(raw.trim()),
    },
  ],

  'case-3': [
    {
      id: 'c3-hint-ipconfig',
      command: 'ipconfig /all',
      isRight: true,
      whatItDoes: 'Lists full network interface settings including which DNS server IP Windows sends name lookups to.',
      whyForScenario:
        'Right for Case 3 — Claire can reach 192.168.10.10 by number but not by name, so checking her configured DNS server immediately catches a rogue DNS entry.',
      matchesExecuted: (raw) => /^ipconfig(\s+\/all|\s+\/displaydns)?$/i.test(raw.trim()),
    },
    {
      id: 'c3-hint-route',
      command: 'route print',
      isRight: false,
      whatItDoes: 'Displays the IPv4 routing table showing local subnets and gateway paths.',
      whyForScenario:
        'Not the right fit here — Claire already proved raw IP 192.168.10.10 loads fine, so IP routing is healthy. Focus on DNS and local name overrides.',
      matchesExecuted: (raw) => /^route\s+print$/i.test(raw.trim()),
    },
    {
      id: 'c3-hint-nslookup',
      command: 'nslookup erp.meridian.local 192.168.10.5',
      isRight: true,
      whatItDoes: 'Queries a specific DNS server directly (192.168.10.5) to test whether it resolves a hostname accurately.',
      whyForScenario:
        'Right for Case 3 — querying DC-CORE-01 directly proves the company DNS server is healthy and isolates the misconfiguration to Claire’s workstation.',
      matchesExecuted: (raw) => /^nslookup\s+\S+/i.test(raw.trim()),
    },
    {
      id: 'c3-hint-tasklist',
      command: 'tasklist /svc',
      isRight: false,
      whatItDoes: 'Lists all running processes, their PIDs, and any hosted Windows services.',
      whyForScenario:
        'Not the right fit here — Finance’s broken bookmarks and certificate warning point to name resolution (DNS/hosts), not a runaway background process.',
      matchesExecuted: (raw) => /^tasklist\b/i.test(raw.trim()),
    },
    {
      id: 'c3-hint-hosts',
      command: 'type C:\\Windows\\System32\\drivers\\etc\\hosts',
      isRight: true,
      whatItDoes: 'Displays the local Windows hosts file, which overrides DNS before Windows asks any server.',
      whyForScenario:
        'Right for Case 3 — checking the hosts file explains Claire’s scary certificate warning by revealing a hardcoded hijack redirecting files.meridian.local to a rogue IP.',
      matchesExecuted: (raw) => /^type\s+.*hosts$/i.test(raw.trim()),
    },
  ],

  'case-4': [
    {
      id: 'c4-hint-ping',
      command: 'ping 8.8.8.8',
      isRight: false,
      whatItDoes: 'Tests external internet reachability with ICMP echo requests.',
      whyForScenario:
        'Not the right fit here — Priya confirmed internet and email work normally. Her ticket is about Access Denied on a local folder and a stopped service.',
      matchesExecuted: (raw) => /^ping\b/i.test(raw.trim()),
    },
    {
      id: 'c4-hint-icacls',
      command: 'icacls C:\\Payroll_Exports',
      isRight: true,
      whatItDoes: 'Displays every NTFS Allow and Deny permission entry applied to a folder.',
      whyForScenario:
        'Right for Case 4 — in Windows NTFS an explicit DENY always beats ALLOW, so auditing the folder ACL exposes why Priya is locked out despite being in HR-Payroll.',
      matchesExecuted: (raw) => /^icacls\s+.*payroll_exports/i.test(raw.trim()),
    },
    {
      id: 'c4-hint-arp',
      command: 'arp -a',
      isRight: false,
      whatItDoes: 'Shows the LAN ARP cache mapping local IP addresses to hardware MAC addresses.',
      whyForScenario:
        'Not the right fit here — Access Denied on a C: drive folder and a local service failure are Windows permissions/service faults, not Layer 2 switching.',
      matchesExecuted: (raw) => /^arp\b/i.test(raw.trim()),
    },
    {
      id: 'c4-hint-sc',
      command: 'sc qc MeridianAuditSvc',
      isRight: true,
      whatItDoes: 'Inspects a Windows service’s configuration, binary path, start type, and logon account.',
      whyForScenario:
        'Right for Case 4 — checking MeridianAuditSvc reveals why the Audit Sync app fails to start after overnight account/service tampering.',
      matchesExecuted: (raw) => /^sc\s+(qc|query)\s+meridianauditsvc/i.test(raw.trim()),
    },
    {
      id: 'c4-hint-netuser',
      command: 'net user m.halvorsen',
      isRight: true,
      whatItDoes: 'Shows whether a user account is active or disabled, when it last logged on, and its group memberships.',
      whyForScenario:
        'Right for Case 4 — Priya mentioned contractor Martin finished Friday, so auditing his account checks whether it is still enabled and used overnight.',
      matchesExecuted: (raw) => /^net\s+user\s+m\.halvorsen/i.test(raw.trim()),
    },
  ],

  'case-5': [
    {
      id: 'c5-hint-flushdns',
      command: 'ipconfig /flushdns',
      isRight: false,
      whatItDoes: 'Clears the local Windows DNS resolver cache.',
      whyForScenario:
        'Not the right fit here — SRV-FILE01 is actively streaming data outbound right now; flushing DNS cache won’t show you which process or IP is causing the spike.',
      matchesExecuted: (raw) => /^ipconfig\s+\/flushdns$/i.test(raw.trim()),
    },
    {
      id: 'c5-hint-netstat',
      command: 'netstat -ano',
      isRight: true,
      whatItDoes: 'Lists all active TCP/UDP connections, foreign IP:port endpoints, and the owning Process ID (PID).',
      whyForScenario:
        'Right for Case 5 — it immediately exposes the live outbound data stream to 192.168.10.214:8443 and gives you the exact PID to trace.',
      matchesExecuted: (raw) => /^netstat(\s+-[a-z]+)?$/i.test(raw.trim()),
    },
    {
      id: 'c5-hint-tasklist',
      command: 'tasklist /svc',
      isRight: true,
      whatItDoes: 'Displays every running executable alongside its PID and the Windows service hosting it.',
      whyForScenario:
        'Right for Case 5 — matching the PID from netstat -ano against tasklist /svc identifies the exact rogue executable and service pushing data out.',
      matchesExecuted: (raw) => /^tasklist(\s+\/svc)?$/i.test(raw.trim()),
    },
    {
      id: 'c5-hint-icacls',
      command: 'icacls C:\\Payroll_Exports',
      isRight: false,
      whatItDoes: 'Inspects NTFS folder permissions on a local directory.',
      whyForScenario:
        'Not the right fit here — you have an active server network spike on SRV-FILE01; inspect live connections and processes first to locate the data leak.',
      matchesExecuted: (raw) => /^icacls\b/i.test(raw.trim()),
    },
    {
      id: 'c5-hint-sc',
      command: 'sc qc MeridianSyncHelper',
      isRight: true,
      whatItDoes: 'Queries a Windows service’s BINARY_PATH_NAME and startup configuration.',
      whyForScenario:
        'Right for Case 5 — checking the binary path proves MeridianSyncHelper launches out of C:\\ProgramData\\WinCache rather than legitimate System32.',
      matchesExecuted: (raw) => /^sc\s+(qc|query)\s+meridiansynchelper/i.test(raw.trim()),
    },
  ],

  'case-6': [
    {
      id: 'c6-hint-timeline',
      command: 'type C:\\Logs\\IR\\timeline.log',
      isRight: true,
      whatItDoes: 'Reads the Incident Response correlation log file in C:\\Logs\\IR.',
      whyForScenario:
        'Right for Case 6 — it links all five earlier tickets to the rogue hardware on Switch Port 24 and lists the persistence layers planted on DC-CORE-01.',
      matchesExecuted: (raw) => /^type\s+.*timeline\.log$/i.test(raw.trim()),
    },
    {
      id: 'c6-hint-spooler',
      command: 'sc query Spooler',
      isRight: false,
      whatItDoes: 'Checks whether the local Print Spooler service is running.',
      whyForScenario:
        'Not the right fit here — DC-CORE-01 is facing an active 10:00 AM exfiltration deadline involving admin accounts, rogue services, and scheduled tasks—not printing.',
      matchesExecuted: (raw) => /^sc\s+(query|qc)\s+spooler\b/i.test(raw.trim()),
    },
    {
      id: 'c6-hint-admins',
      command: 'net localgroup Administrators',
      isRight: true,
      whatItDoes: 'Lists all user accounts and groups granted full Administrator rights on this server.',
      whyForScenario:
        'Right for Case 6 — Layer 1 containment requires proving whether m.halvorsen escalated himself into the Administrators group on DC-CORE-01.',
      matchesExecuted: (raw) => /^net\s+(localgroup\s+administrators|user\s+m\.halvorsen)/i.test(raw.trim()),
    },
    {
      id: 'c6-hint-schtasks',
      command: 'schtasks /query',
      isRight: true,
      whatItDoes: 'Lists scheduled tasks configured to run automatically on the machine.',
      whyForScenario:
        'Right for Case 6 — Layer 2 containment requires uncovering hidden scheduled persistence like MeridianNightlyPush queued for 10:00 AM.',
      matchesExecuted: (raw) => /^schtasks\b/i.test(raw.trim()),
    },
    {
      id: 'c6-hint-printer',
      command: 'ping 192.168.10.80',
      isRight: false,
      whatItDoes: 'Sends ICMP echo probes to test reachability to the dispatch label printer.',
      whyForScenario:
        'Not the right fit here — pinging the warehouse printer won’t uncover Domain Controller persistence, admin escalation, or external relay sockets.',
      matchesExecuted: (raw) => /^ping\s+192\.168\.10\.80\b/i.test(raw.trim()),
    },
  ],
};

/**
 * Mixed verification commands for Step 3 (Post-Fix Verification) in Learn Mode.
 * Teaches students to prove recovery in the terminal before closing a ticket.
 */
export const SCENARIO_VERIFICATION_HINTS: Record<string, CommandHintOption[]> = {
  'case-1': [
    {
      id: 'c1-ver-ipconfig',
      command: 'ipconfig /all',
      isRight: true,
      whatItDoes: 'Re-checks Ethernet0 IPv4 configuration after applying the repair.',
      whyForScenario:
        'Right for verification — confirms Default Gateway is now 192.168.10.1 and DHCP is restored.',
      matchesExecuted: (raw) => /^ipconfig(\s+\/all)?$/i.test(raw.trim()),
    },
    {
      id: 'c1-ver-ping',
      command: 'ping 8.8.8.8',
      isRight: true,
      whatItDoes: 'Tests live outbound ICMP connectivity to the public internet.',
      whyForScenario:
        'Right for verification — getting 4 replies from 8.8.8.8 proves Hannah’s internet routing is actually working again.',
      matchesExecuted: (raw) => /^ping\s+(8\.8\.8\.8|portal\.meridianfreight\.co\.uk)\b/i.test(raw.trim()),
    },
    {
      id: 'c1-ver-spooler',
      command: 'sc query Spooler',
      isRight: false,
      whatItDoes: 'Checks the Print Spooler service state.',
      whyForScenario:
        'Doesn’t verify this fix — Hannah’s ticket was external internet routing, so you need to verify her gateway and external ping instead.',
      matchesExecuted: (raw) => /^sc\s+query\s+spooler/i.test(raw.trim()),
    },
  ],
  'case-2': [
    {
      id: 'c2-ver-ipconfig',
      command: 'ipconfig /all',
      isRight: true,
      whatItDoes: 'Confirms the active Subnet Mask and IPv4 configuration on WS-DSP-07.',
      whyForScenario:
        'Right for verification — proves the Subnet Mask is back to 255.255.255.0 (/24) instead of .192.',
      matchesExecuted: (raw) => /^ipconfig(\s+\/all)?$/i.test(raw.trim()),
    },
    {
      id: 'c2-ver-ping',
      command: 'ping 192.168.10.10',
      isRight: true,
      whatItDoes: 'Tests reachability to SRV-FILE01 (or gateway 192.168.10.1).',
      whyForScenario:
        'Right for verification — proves Dispatch can now reach core company servers across the full /24 subnet.',
      matchesExecuted: (raw) => /^ping\s+(192\.168\.10\.1|192\.168\.10\.10|8\.8\.8\.8)\b/i.test(raw.trim()),
    },
    {
      id: 'c2-ver-tasklist',
      command: 'tasklist /svc',
      isRight: false,
      whatItDoes: 'Lists running processes and services.',
      whyForScenario:
        'Doesn’t verify a subnet repair — re-check ipconfig /all or ping 192.168.10.1 / 192.168.10.10 to prove LAN connectivity.',
      matchesExecuted: (raw) => /^tasklist/i.test(raw.trim()),
    },
  ],
  'case-3': [
    {
      id: 'c3-ver-nslookup',
      command: 'nslookup erp.meridian.local',
      isRight: true,
      whatItDoes: 'Resolves erp.meridian.local using the workstation’s default DNS server.',
      whyForScenario:
        'Right for verification — proves WS-FIN-04 now queries DC-CORE-01 (192.168.10.5) automatically and resolves ERP to 192.168.10.10.',
      matchesExecuted: (raw) => /^nslookup\s+\S+/i.test(raw.trim()),
    },
    {
      id: 'c3-ver-ping-files',
      command: 'ping files.meridian.local',
      isRight: true,
      whatItDoes: 'Tests end-to-end name resolution and reachability for files.meridian.local.',
      whyForScenario:
        'Right for verification — proves the hijacked hosts entry is gone and files.meridian.local resolves to 192.168.10.10 (not .214).',
      matchesExecuted: (raw) => /^(ping\s+files\.meridian\.local|type\s+.*hosts)$/i.test(raw.trim()),
    },
    {
      id: 'c3-ver-arp',
      command: 'arp -a',
      isRight: false,
      whatItDoes: 'Displays cached LAN IP-to-MAC entries.',
      whyForScenario:
        'Doesn’t verify DNS or hosts cleanup — run nslookup or ping files.meridian.local to prove name resolution is clean.',
      matchesExecuted: (raw) => /^arp\b/i.test(raw.trim()),
    },
  ],
  'case-4': [
    {
      id: 'c4-ver-icacls',
      command: 'icacls C:\\Payroll_Exports',
      isRight: true,
      whatItDoes: 'Audits the current NTFS permissions on Payroll_Exports.',
      whyForScenario:
        'Right for verification — confirms the explicit DENY rule and rogue contractor entry are gone so Priya can open Payroll.',
      matchesExecuted: (raw) => /^icacls\s+.*payroll_exports/i.test(raw.trim()),
    },
    {
      id: 'c4-ver-sc',
      command: 'sc query MeridianAuditSvc',
      isRight: true,
      whatItDoes: 'Checks whether MeridianAuditSvc is now in STATE: 4 RUNNING.',
      whyForScenario:
        'Right for verification — confirms the audit sync service started cleanly after fixing its logon account.',
      matchesExecuted: (raw) => /^sc\s+(query|qc)\s+meridianauditsvc/i.test(raw.trim()),
    },
    {
      id: 'c4-ver-route',
      command: 'route print',
      isRight: false,
      whatItDoes: 'Shows the IPv4 routing table.',
      whyForScenario:
        'Doesn’t verify local NTFS permissions or Windows services — use icacls and sc query MeridianAuditSvc.',
      matchesExecuted: (raw) => /^route\b/i.test(raw.trim()),
    },
  ],
  'case-5': [
    {
      id: 'c5-ver-netstat',
      command: 'netstat -ano',
      isRight: true,
      whatItDoes: 'Checks active TCP connections on SRV-FILE01.',
      whyForScenario:
        'Right for verification — proves the exfiltration connection to 192.168.10.214:8443 is completely severed while healthy SMB/SQL remain.',
      matchesExecuted: (raw) => /^netstat/i.test(raw.trim()),
    },
    {
      id: 'c5-ver-sc',
      command: 'sc query MeridianSyncHelper',
      isRight: true,
      whatItDoes: 'Confirms the rogue service is STOPPED and DISABLED.',
      whyForScenario:
        'Right for verification — proves MeridianSyncHelper cannot restart itself automatically.',
      matchesExecuted: (raw) => /^sc\s+(query|qc)\s+meridiansynchelper/i.test(raw.trim()),
    },
    {
      id: 'c5-ver-ipconfig',
      command: 'ipconfig /all',
      isRight: false,
      whatItDoes: 'Shows the server’s IP address and gateway settings.',
      whyForScenario:
        'Doesn’t prove exfiltration stopped — run netstat -ano and sc query MeridianSyncHelper to confirm containment.',
      matchesExecuted: (raw) => /^ipconfig/i.test(raw.trim()),
    },
  ],
  'case-6': [
    {
      id: 'c6-ver-user',
      command: 'net user m.halvorsen',
      isRight: true,
      whatItDoes: 'Verifies whether m.halvorsen’s domain account is disabled.',
      whyForScenario:
        'Right for verification — proves Layer 1 containment (Account active: No).',
      matchesExecuted: (raw) => /^net\s+(user\s+m\.halvorsen|localgroup\s+administrators)/i.test(raw.trim()),
    },
    {
      id: 'c6-ver-schtasks',
      command: 'schtasks /query',
      isRight: true,
      whatItDoes: 'Verifies scheduled tasks on DC-CORE-01.',
      whyForScenario:
        'Right for verification — proves Layer 2 persistence (MeridianNightlyPush) is Disabled before 10:00 AM.',
      matchesExecuted: (raw) => /^(schtasks|netstat)/i.test(raw.trim()),
    },
    {
      id: 'c6-ver-arp',
      command: 'arp -a',
      isRight: false,
      whatItDoes: 'Lists cached LAN hardware MAC addresses.',
      whyForScenario:
        'Doesn’t confirm Domain Controller containment — verify with net user m.halvorsen, schtasks /query, and netstat -ano.',
      matchesExecuted: (raw) => /^arp\b/i.test(raw.trim()),
    },
  ],
};

/**
 * In Learn as you play mode, subtly highlights critical abnormal lines inside
 * Windows command output so beginners learn HOW to spot clues inside raw text.
 */
export function getTerminalHighlightAnnotation(
  scenarioId: string,
  lineText: string
): string | null {
  const t = lineText;
  if (!t || t.trim().length < 4) return null;

  if (scenarioId === 'case-1') {
    if (/Default Gateway.*192\.168\.10\.254/i.test(t)) return 'Wrong Gateway (.254 does not exist!)';
    if (/DHCP Enabled.*No/i.test(t)) return 'Static override (should be DHCP: Yes)';
    if (/192\.168\.10\.1\s+00-1a-2b-3c-4d-01/i.test(t)) return 'Real office gateway IP (.1)';
    if (/192\.168\.10\.214/i.test(t)) return 'Unfamiliar device on LAN';
    if (/m\.halvorsen/i.test(t)) return 'Who changed Ethernet0 overnight';
  }

  if (scenarioId === 'case-2') {
    if (/Subnet Mask.*255\.255\.255\.192/i.test(t)) return 'Wrong /26 Mask (should be 255.255.255.0)';
    if (/192\.168\.10\.64\s+255\.255\.255\.192/i.test(t)) return 'Local range narrowed to .64–.127';
    if (/m\.halvorsen/i.test(t)) return 'Remote netsh change at 02:14 AM';
  }

  if (scenarioId === 'case-3') {
    if (/DNS Servers.*192\.168\.10\.214/i.test(t)) return 'Hijacked DNS (should be 192.168.10.5)';
    if (/192\.168\.10\.214\s+files\.meridian\.local/i.test(t)) return 'Poisoned hosts override!';
    if (/dc-core-01\.meridian\.local/i.test(t)) return 'Real company DNS server is healthy';
  }

  if (scenarioId === 'case-4') {
    if (/\(DENY\)|:\(D\)|DENY/i.test(t) && /HR-Payroll|p\.nair/i.test(t)) return 'Explicit DENY overrides ALLOW!';
    if (/WIN32_EXIT_CODE\s*:\s*1069/i.test(t)) return 'Error 1069 = Service logon failure';
    if (/SERVICE_START_NAME.*m\.halvorsen/i.test(t)) return 'Service altered to contractor account';
    if (/Account active\s+Yes/i.test(t)) return 'Former contractor account still ACTIVE';
  }

  if (scenarioId === 'case-5') {
    if (/192\.168\.10\.214:8443/i.test(t)) return 'Active exfiltration stream (PID 4812)';
    if (/winupd_sync\.exe/i.test(t)) return 'Rogue executable hosting MeridianSyncHelper';
    if (/ProgramData\\WinCache/i.test(t)) return 'Suspicious path (not System32!)';
    if (/203\.0\.113\.47/i.test(t)) return 'External upload target (10:00 AM)';
  }

  if (scenarioId === 'case-6') {
    if (/m\.halvorsen/i.test(t)) return 'Former contractor account / privilege';
    if (/MeridianNightlyPush/i.test(t)) return 'Rogue 10:00 AM scheduled task';
    if (/MaintRelaySvc/i.test(t)) return 'Rogue persistence service';
    if (/203\.0\.113\.47/i.test(t)) return 'External relay endpoint';
  }

  return null;
}

/**
 * Counts how many distinct RELEVANT (correct) diagnostic commands the student has executed
 * for the given scenario. Evidence discoveries also count so any alternative valid diagnostic
 * command (e.g. reading forensic logs or netstat on Case 6) is always fairly credited.
 */
export function countCorrectLearnCommands(
  scenarioId: string,
  progress: ScenarioProgress
): number {
  const hints = SCENARIO_COMMAND_HINTS[scenarioId] || [];
  const rightHints = hints.filter((h) => h.isRight);
  const matchedHintIds = new Set<string>();

  for (const cmd of progress.commandHistory) {
    for (const h of rightHints) {
      if (h.matchesExecuted(cmd)) {
        matchedHintIds.add(h.id);
      }
    }
  }

  return Math.max(matchedHintIds.size, progress.discoveredEvidenceIds.length);
}

/**
 * Evaluates a command typed manually by the student in Learn Mode, returning
 * educational feedback explaining what it does and why it was right or wrong here.
 */
export function evaluateManualCommandForLearn(
  scenarioId: string,
  rawCmd: string,
  commandCategory: 'diagnostic' | 'repair' | 'navigation' | 'utility' | 'clear' | 'invalid',
  uncoveredNewEvidence: boolean
): CommandEvaluationFeedback | null {
  const trimmed = rawCmd.trim();
  if (
    !trimmed ||
    commandCategory === 'navigation' ||
    commandCategory === 'utility' ||
    commandCategory === 'clear' ||
    commandCategory === 'repair'
  ) {
    return null;
  }

  const hints = SCENARIO_COMMAND_HINTS[scenarioId] || [];
  const matchedHint = hints.find((h) => h.matchesExecuted(trimmed));
  if (matchedHint) {
    return {
      command: trimmed,
      isRight: matchedHint.isRight,
      whatItDoes: matchedHint.whatItDoes,
      whyForScenario: matchedHint.whyForScenario,
      alreadyExecuted: true,
    };
  }

  if (uncoveredNewEvidence) {
    return {
      command: trimmed,
      isRight: true,
      whatItDoes: 'Gathered live diagnostic or forensic data directly from the target host.',
      whyForScenario:
        'Right for this scenario — that command uncovered verified evidence and logged it to your Evidence tab!',
      alreadyExecuted: true,
    };
  }

  if (commandCategory === 'diagnostic') {
    return {
      command: trimmed,
      isRight: false,
      whatItDoes: 'Valid Windows diagnostic command that inspects a different subsystem on this machine.',
      whyForScenario:
        'Not the main fault area for this ticket — compare what the user told you in Ticket & Chat, or open Command Hints to see candidate commands.',
      alreadyExecuted: true,
    };
  }

  return null;
}

/**
 * Generates contextual "Learn as you play" coaching for Cases 1–6.
 * Enforces the 2-question + 2-correct-command gate before prompting to Diagnose & Fix.
 */
export function getLearnCoachStep(
  scenario: ScenarioConfig,
  progress: ScenarioProgress,
  activeTab: DeckTab,
  askedQuestionIds: string[],
  correctCommandCount: number
): LearnCoachStep | null {
  if (progress.status === 'solved') {
    return {
      phase: 'Case Complete',
      headline: 'Great work — review your Debrief or move to the next ticket',
      why: 'Every evidence log and verification step has been saved to your Case File and shift score.',
    };
  }

  const allRepairsDone = scenario.requiredRepairIds.every((id) =>
    progress.completedRepairIds.includes(id)
  );
  const allVerified = progress.verifiedCheckIds.length >= scenario.verifications.length;

  const questionsDone = askedQuestionIds.length >= REQUIRED_LEARN_QUESTIONS;
  const commandsDone = correctCommandCount >= REQUIRED_LEARN_COMMANDS;

  // Before diagnosis/repair is done, enforce 2 chat questions AND 2 correct diagnostic commands
  if (!progress.hypothesisSolved && !allRepairsDone) {
    if (!questionsDone) {
      const remaining = REQUIRED_LEARN_QUESTIONS - askedQuestionIds.length;
      return {
        phase: `Step 1 · Interview User (${askedQuestionIds.length}/${REQUIRED_LEARN_QUESTIONS})`,
        headline:
          askedQuestionIds.length === 0
            ? 'Ask the user at least 2 questions in Ticket & Chat first'
            : `Ask ${remaining} more question in Ticket & Chat to finish triage`,
        why: 'Real users rarely know technical terms. Asking follow-up questions reveals what still works vs. what is broken so you pick the right Windows commands next.',
        actionTab: activeTab !== 'ticket' ? 'ticket' : undefined,
        actionLabel: 'Open Ticket & Chat',
      };
    }

    if (!commandsDone) {
      const remaining = REQUIRED_LEARN_COMMANDS - correctCommandCount;
      let focusHint =
        'Type a Windows diagnostic command into the terminal on the left to test what the user described.';

      if (scenario.id === 'case-1') {
        focusHint =
          'Hannah can reach LAN shares but not external websites. Run commands to inspect her IPv4/gateway configuration, test external reachability, or inspect local LAN devices.';
      } else if (scenario.id === 'case-2') {
        focusHint =
          'David’s PC reaches nearby printer .80 but not gateway .1 or server .10. Run commands to check his IP/subnet mask, routing table, or gateway reachability.';
      } else if (scenario.id === 'case-3') {
        focusHint =
          'Claire can open 192.168.10.10 by IP but names fail and Files gave a certificate warning. Run commands to inspect DNS settings, query DC-CORE-01 directly, or read the hosts file.';
      } else if (scenario.id === 'case-4') {
        focusHint =
          'Priya has Access Denied on Payroll_Exports and Audit Sync failed, while her network works fine. Run commands to inspect folder NTFS permissions, the service config, or the contractor account.';
      } else if (scenario.id === 'case-5') {
        focusHint =
          'SRV-FILE01 is pushing heavy outbound traffic with no backups running. Run commands to inspect live network sockets/PIDs, match the PID to its service, or inspect the service path.';
      } else if (scenario.id === 'case-6') {
        focusHint =
          'Audit DC-CORE-01 before 10:00 AM. Run commands to read the IR timeline log, check local Administrators, inspect scheduled tasks, or check outbound relay sockets.';
      }

      return {
        phase: `Step 2 · Run Commands (${correctCommandCount}/${REQUIRED_LEARN_COMMANDS})`,
        headline:
          correctCommandCount === 0
            ? 'Enter at least 2 relevant Windows commands in the Terminal'
            : `Run ${remaining} more relevant command in the Terminal to unlock Diagnose & Fix`,
        why: `${focusHint} Type your own command in the terminal, or click Command Hints if you are stuck.`,
        showCommandHintsCta: true,
      };
    }

    // Both gates met (2+ questions AND 2+ correct commands) -> unlocked!
    return {
      phase: 'Step 3 · Ready to Diagnose',
      headline: 'Gate unlocked — test your root-cause hypothesis in Diagnose & Fix!',
      why: 'You interviewed the user and gathered real terminal evidence. Open Diagnose & Fix, compare each option against your command output, and select the true root cause.',
      actionTab: activeTab !== 'diagnose' ? 'diagnose' : undefined,
      actionLabel: 'Open Diagnose & Fix',
    };
  }

  // Hypothesis confirmed, waiting on repair
  if (progress.hypothesisSolved && !allRepairsDone) {
    return {
      phase: 'Step 4 · Apply Remediation',
      headline: 'Apply the technical fix for this host',
      why: 'Use the Diagnose & Fix workbench (or type the Windows repair command straight into the terminal) to fix the underlying fault without breaking healthy services.',
      actionTab: activeTab !== 'diagnose' ? 'diagnose' : undefined,
      actionLabel: 'Go to Repair Step',
    };
  }

  // Repairs done, waiting on verification
  if (allRepairsDone && !allVerified) {
    const pendingVer = scenario.verifications.find(
      (v) => !progress.verifiedCheckIds.includes(v.id)
    );
    return {
      phase: 'Step 5 · Verify Recovery (+150 Bonus)',
      headline: pendingVer ? `Verify: ${pendingVer.label}` : 'Prove the fix worked in the terminal',
      why: pendingVer
        ? `${pendingVer.description} Real IT technicians never close a ticket until command output proves the fix worked.`
        : 'Re-run your diagnostic commands in the terminal to verify the host has recovered.',
    };
  }

  // Verified! Ready to close ticket
  return {
    phase: 'Close Ticket',
    headline: 'All checks verified — close the ticket for full bonus marks!',
    why: 'Open the Diagnose & Fix tab and click Close Ticket & Open Diagnostic Debrief to lock in your score and append the clue to your Case File.',
    actionTab: activeTab !== 'diagnose' ? 'diagnose' : undefined,
    actionLabel: 'Close Ticket',
  };
}
