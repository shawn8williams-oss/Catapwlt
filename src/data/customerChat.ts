export interface ChatQuestion {
  id: string;
  label: string; // What the technician clicks to ask
  reply: string; // Realistic, non-technical response from the customer
  followUpHint?: string; // Subtle natural clue revealed in the reply
  delayMs?: number;
}

export interface ChatBubble {
  id: string;
  sender: string;
  role: string;
  isTechnician: boolean;
  time: string;
  text: string;
  isColleague?: boolean;
}

export interface ScenarioChatConfig {
  scenarioId: string;
  customerName: string;
  customerRole: string;
  openingMessage: string;
  openingTime: string;
  questions: ChatQuestion[];
  impatientNudges: {
    id: string;
    text: string;
    afterSeconds: number;
  }[];
  repairedReply: string;
}

export const SCENARIO_CHATS: Record<string, ScenarioChatConfig> = {
  'demo-sandbox': {
    scenarioId: 'demo-sandbox',
    customerName: 'Alex Rivera',
    customerRole: 'Operations Trainee',
    openingTime: '08:40',
    openingMessage:
      'Hi! Every time I click Print on my manifest sheet, nothing comes out of the dispatch printer. Everyone else next to me is printing fine though!',
    questions: [
      {
        id: 'demo-q1',
        label: 'Did any error pop up when you clicked Print?',
        reply:
          'Yeah, a little box popped up saying something about "the local print spooler service is not running". No idea what a spooler is, sorry!',
      },
      {
        id: 'demo-q2',
        label: 'Can you still open websites and shared folders?',
        reply:
          'Yep, internet and shared folders are completely fine—it is literally just printing from my computer.',
      },
    ],
    impatientNudges: [],
    repairedReply:
      'Oh brilliant, my manifest just started printing! Thanks for sorting that so quickly.',
  },

  'case-1': {
    scenarioId: 'case-1',
    customerName: 'Hannah Patel',
    customerRole: 'Front Desk & Reception',
    openingTime: '08:47',
    openingMessage:
      'Morning! Sorry to bother you first thing, but my internet is completely dead. I cannot open the courier website or my webmail and I have two drivers waiting at the desk!',
    questions: [
      {
        id: 'c1-q1',
        label: 'Can you still open company files on the shared drive?',
        reply:
          'Oh hang on, let me click the Reception folder... yes! That opens straight away! So why is my browser saying there is no internet?!',
      },
      {
        id: 'c1-q2',
        label: 'Is anyone else near Reception having the same problem?',
        reply:
          'No, I just asked Sam at the next desk and his courier page loads fine. It seems to just be my computer.',
      },
      {
        id: 'c1-q3',
        label: 'Did anyone use your desk or change anything since Friday?',
        reply:
          'Not that I know of—I shut down Friday at 5pm. Weirdly though, my monitor was already awake when I walked in at 8:30, like someone rebooted it overnight.',
      },
      {
        id: 'c1-q4',
        label: 'Have you tried turning it off and on again?',
        reply:
          'Haha yes, I rebooted it twice before logging the ticket! Still shows that little globe icon with "No Internet access" in the bottom corner.',
      },
    ],
    impatientNudges: [
      {
        id: 'c1-nudge-1',
        afterSeconds: 75,
        text: 'Any luck yet? The DPD driver is tapping his foot at the counter—I really need that booking page back!',
      },
      {
        id: 'c1-nudge-2',
        afterSeconds: 165,
        text: 'Still showing the little globe icon down by the clock here. Let me know if you need me to click anything on my end.',
      },
    ],
    repairedReply:
      'Yes!! The courier portal just popped right up! Thank you so much—still super creepy that my PC was touched on a Sunday night though.',
  },

  'case-2': {
    scenarioId: 'case-2',
    customerName: 'David Okafor',
    customerRole: 'Warehouse Dispatch Coordinator',
    openingTime: '08:54',
    openingMessage:
      'IT, I need help urgently! My dispatch PC will not open the order system, the shared drive, or the internet. Nothing loads at all and I have three lorries waiting in Bay 2.',
    questions: [
      {
        id: 'c2-q1',
        label: 'Does ANYTHING on the office network work from your PC?',
        reply:
          'Actually, yeah—that is the weirdest part! I accidentally hit print on an old test label and the big dispatch label printer right next to me spat it straight out. How can the printer work if the network is dead?!',
      },
      {
        id: 'c2-q2',
        label: 'Did you unplug or swap the network cable under your desk?',
        reply:
          'Nope, I have not touched a single cable. The little green light on the back of the PC is blinking away normally.',
      },
      {
        id: 'c2-q3',
        label: 'Do you have a note of the printer or server addresses you use?',
        reply:
          'Hold on, IT stuck a text file on my Desktop called DISPATCH_IPS.TXT ages ago with all the numbers in it. Feel free to look at it!',
      },
      {
        id: 'c2-q4',
        label: 'Were you in early this morning or did anything look odd at login?',
        reply:
          'I got in just before 8am. Everything worked fine Friday, though the warehouse guard did mention seeing a light on in the server cupboard late last night.',
      },
    ],
    impatientNudges: [
      {
        id: 'c2-nudge-1',
        afterSeconds: 80,
        text: 'Sorry to push, mate—warehouse manager is asking when we can get Bay 2 cleared. Any idea why only my printer works?',
      },
      {
        id: 'c2-nudge-2',
        afterSeconds: 175,
        text: 'Still getting errors trying to open the ERP app here. Just shout if you want me to test it again.',
      },
    ],
    repairedReply:
      'Boom—the order system and file server just connected! Absolute lifesaver, getting those lorries out now.',
  },

  'case-3': {
    scenarioId: 'case-3',
    customerName: 'Claire Bennett',
    customerRole: 'Senior Finance Accountant',
    openingTime: '09:05',
    openingMessage:
      'Hi IT, every single one of my browser bookmarks has stopped working this morning! I cannot open the ERP site, the intranet, or even Google—the browser just says it cannot find the site.',
    questions: [
      {
        id: 'c3-q1',
        label: 'Did any of the company links show a different error message?',
        reply:
          'Actually yes! Most of them just say "site cannot be reached", EXCEPT when I clicked my Files shortcut earlier—a scary red warning popped up saying "Your connection is not private / invalid security certificate" before failing!',
      },
      {
        id: 'c3-q2',
        label: 'Can you still access anything if you type a number address instead of a name?',
        reply:
          'Wait, let me check that cheat sheet on my Desktop... I typed 192.168.10.10 into the address bar and THAT actually loaded the server page! Why do numbers work when normal web names do not?!',
      },
      {
        id: 'c3-q3',
        label: 'Are other people in Finance seeing the same thing?',
        reply:
          'No, Tom across from me is in the ERP system right now. It is only my PC, and I have the Q4 tariff sheet due to the director at 10am!',
      },
      {
        id: 'c3-q4',
        label: 'Did you install any browser extensions or updates recently?',
        reply:
          'Definitely not, I am not even allowed to install things on this machine. I just locked it Friday afternoon and came back to this mess.',
      },
    ],
    impatientNudges: [
      {
        id: 'c3-nudge-1',
        afterSeconds: 85,
        text: 'Quick check-in—I have the Q4 finance briefing at 10:00 and I really do not trust that red certificate warning I saw earlier.',
      },
      {
        id: 'c3-nudge-2',
        afterSeconds: 180,
        text: 'Still getting "site cannot be reached" on erp.meridian.local over here. How is it looking?',
      },
    ],
    repairedReply:
      'Just refreshed both ERP and Files—they loaded cleanly with the proper padlock icon! Thank you, that certificate warning really spooked me.',
  },

  'case-4': {
    scenarioId: 'case-4',
    customerName: 'Priya Nair',
    customerRole: 'HR & Payroll Manager',
    openingTime: '09:18',
    openingMessage:
      'Hi, something really strange is happening on my computer. Whenever I try to open my Payroll Exports folder on the C drive, Windows pops up "Access is denied"! I use that folder every single week!',
    questions: [
      {
        id: 'c4-q1',
        label: 'Did anything else stop working on your PC this morning?',
        reply:
          'Yes! A pop-up from our Meridian Audit Sync app appeared right after login saying it failed to start. I tried clicking Retry twice and it just fails again.',
      },
      {
        id: 'c4-q2',
        label: 'Can you still reach the internet and normal email?',
        reply:
          'Internet and email are totally fine—unlike Reception and Finance earlier! It is just my Payroll folder and that audit program.',
      },
      {
        id: 'c4-q3',
        label: 'Has anyone left the company recently who had IT access?',
        reply:
          'Wait a second... yes! Martin Halvorsen, our temporary IT contractor, finished his contract on Friday at 5pm. I even left a reminder note on my Desktop to double-check IT disabled his login!',
      },
      {
        id: 'c4-q4',
        label: 'Were there sensitive files inside that Payroll Exports folder?',
        reply:
          'Yes—the full Q4 staff payroll summary CSV is sitting right in there. Please tell me nobody else got into it...',
      },
    ],
    impatientNudges: [
      {
        id: 'c4-nudge-1',
        afterSeconds: 85,
        text: 'Any update? If someone locked me out of Payroll_Exports on purpose, we need to know who touched it right away.',
      },
      {
        id: 'c4-nudge-2',
        afterSeconds: 180,
        text: 'Still getting Access Denied when I double-click the folder. Also still seeing that Audit Sync error.',
      },
    ],
    repairedReply:
      'I am back in Payroll_Exports and the Audit Sync icon went green! Please escalate Martin’s account straight to Sarah—this cannot be a coincidence.',
  },

  'case-5': {
    scenarioId: 'case-5',
    customerName: 'Sarah Jenkins',
    customerRole: 'IT Operations Manager',
    openingTime: '09:32',
    openingMessage:
      'Drop routine tickets—our network monitor just spiked red on SRV-FILE01. Huge sustained outbound traffic and heavy disk reads on the Finance & HR shares, with zero backups scheduled. You are connected to SRV-FILE01 now.',
    questions: [
      {
        id: 'c5-q1',
        label: 'Could this just be a legitimate backup or Windows Update?',
        reply:
          'Definitely not. Backups only run at 01:00 AM, and WSUS patches are paused until Wednesday. Something on SRV-FILE01 is actively pushing data out right now.',
      },
      {
        id: 'c5-q2',
        label: 'Should I just unplug SRV-FILE01 or stop file sharing?',
        reply:
          'Hold off on killing LanmanServer or SQL—the entire warehouse and finance team depend on them. Find the exact offending process and remote IP first so we cut ONLY the bad traffic.',
      },
      {
        id: 'c5-q3',
        label: 'What should I look for after finding the process ID?',
        reply:
          'Trace the PID to its service and check WHERE the executable lives on disk. Real Windows services live in System32—not ProgramData or Temp. Check that folder for any logs or manifests too.',
      },
    ],
    impatientNudges: [
      {
        id: 'c5-nudge-1',
        afterSeconds: 90,
        text: 'Traffic on SRV-FILE01 is still pinned above 80 Mbps outbound! Check active connections with netstat -ano and match the PID ASAP.',
      },
    ],
    repairedReply:
      'Outbound traffic on SRV-FILE01 just plummeted back to normal! Security is heading straight to Comms Room Switch Port 24—get ready for DC-CORE-01 next.',
  },

  'case-6': {
    scenarioId: 'case-6',
    customerName: 'Sarah Jenkins',
    customerRole: 'IT Operations Manager',
    openingTime: '09:48',
    openingMessage:
      'Security confirmed an unlabelled black mini-PC (MAINT-NODE-04) plugged into Comms Switch Port 24! Do not let them pull the cable until you audit DC-CORE-01 and wipe EVERY persistence layer m.halvorsen planted before the 10:00 AM upload.',
    questions: [
      {
        id: 'c6-q1',
        label: 'Why can’t we just disable m.halvorsen’s account and call it done?',
        reply:
          'Because experienced attackers leave backup persistence—like scheduled tasks or hidden services that re-enable their account or upload data even if you disable the login. Check tasks, services, AND network connections.',
      },
      {
        id: 'c6-q2',
        label: 'Did Security or IR leave any correlation logs on DC-CORE-01?',
        reply:
          'Yes, I dropped the badge & switch correlation files right into your starting directory (C:\\Logs\\IR). Run dir and read them—they tie every single Monday ticket together.',
      },
      {
        id: 'c6-q3',
        label: 'What are the exact three layers I need to contain?',
        reply:
          'Three layers: (1) Account & Admin group access, (2) Rogue Windows service & scheduled task persistence, and (3) Outbound firewall blocks plus cleaning rogue DNS/hosts entries. Verify all three before closing!',
      },
    ],
    impatientNudges: [
      {
        id: 'c6-nudge-1',
        afterSeconds: 100,
        text: 'Clock is ticking toward 10:00 AM! Make sure you check Accounts, Services, Scheduled Tasks, and active sockets on DC-CORE-01.',
      },
    ],
    repairedReply:
      'All three layers verified clean! Security just pulled Switch Port 24—zero files reached 203.0.113.47. Incredible shift today.',
  },
};
