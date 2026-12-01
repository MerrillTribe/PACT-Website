/* ======================================================
   PACT CERTIFICATION REQUIREMENTS

   Source:
   https://provoauxiliarycommunicationsteam.com/docs/training/certification/

   Level 1 - Participant
   Level 2 - Support
   Level 3 - Independent
   Level 4 - Leader

   Requirements are defined here.
   Individual completion records are tracked separately.
   ====================================================== */

export const OFFICIAL_URL =
  'https://provoauxiliarycommunicationsteam.com/docs/training/certification/';

export const LEVELS = [

  // ====================================================
  // LEVEL 1 — PARTICIPANT
  // ====================================================

  {
    level: 1,
    name: 'Participant',

    description:
      'Basic readiness, radio setup, and participation in training nets.',

    items: [
      {
        id: '1.1',
        title: 'Register for PACT',
        category: 'Prerequisites',
        type: 'prerequisite',
      },
      {
        id: '1.2',
        title: 'Join the PACT Telegram Group',
        category: 'Prerequisites',
        type: 'prerequisite',
      },
      {
        id: '1.3',
        title: '2m/70cm handheld radio',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'Spare battery for handheld radio',
          'Earpiece for handheld radio',
          'Upgraded handheld radio antenna (whip antenna)',
          'Handheld radio programmed with PACT Standard Load (coming soon)',
        ],
      },
      {
        id: '1.4',
        title: 'Maintain a documentation binder',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'PACT Field Manual (coming soon)',
          'Provo Street Map',
          'PACT District & Frequency Map',
          'Notebook',
          'Zipper pouch with writing utensils',
          'Radio manual for handheld radio',
        ],
      },
      {
        id: '1.5',
        title: 'Essentials',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'Multitool or pocketknife',
          'Reusable water bottle',
          'Personal first aid kit',
        ],
      },
      {
        id: '1.6',
        title: 'Purchase PACT Apparel',
        category: 'Optional',
        type: 'equipment',
        optional: true,
        details: [
          'PACT ballcap',
          'PACT T-shirt',
        ],
      },
      {
        id: '1.7',
        title: 'Participate in three Weekly Training Nets',
        category: 'Participation',
        type: 'net',
        requiredCount: 3,
      },
    ],
  },

  // ====================================================
  // LEVEL 2 — SUPPORT
  // ====================================================

  {
    level: 2,
    name: 'Support',

    description:
      'Consistent participation and ability to assist during PACT activities.',

    items: [
      {
        id: '2.1',
        title: 'Complete Level 1 Certification',
        category: 'Prerequisites',
        type: 'prerequisite',
        prerequisiteLevel: 1,
      },
      {
        id: '2.2',
        title: 'Portable 2m/70cm antenna',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'J-pole, ground plane, or equivalent portable antenna',
        ],
      },
      {
        id: '2.3',
        title: "50' coax with PL259 connectors (RG-8 or better)",
        category: 'Equipment',
        type: 'equipment',
      },
      {
        id: '2.4',
        title: 'One roll of electrical tape',
        category: 'Equipment',
        type: 'equipment',
      },
      {
        id: '2.5',
        title: 'Coaxial adapters',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'SO239 - SO239',
          'SO239 - PL259',
          'SO239 - BNC Male',
          'SO239 - BNC Female',
          'SO239 - SMA Male Pigtail',
          'SO239 - SMA Female Pigtail',
          'PL259 - BNC Male',
          'PL259 - BNC Female',
          'Any other adapters needed to connect your radio to PL259 coax',
        ],
      },
      {
        id: '2.6',
        title: 'USB cables',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'USB A - Micro USB',
          'USB A - USB C',
          'USB C - USB C',
        ],
      },
      {
        id: '2.7',
        title: 'Complete ICS-100.C',
        category: 'Training',
        type: 'course',
      },
      {
        id: '2.8',
        title: 'Complete ICS-700.B',
        category: 'Training',
        type: 'course',
      },
      {
        id: '2.9',
        title: 'Participate in five additional Weekly Training Nets',
        category: 'Participation',
        type: 'net',
        requiredCount: 5,
        note:
          'Nets must be different from those used for a previous certification level.',
      },
      {
        id: '2.10',
        title: 'Attend one Quarterly Interface',
        category: 'Participation',
        type: 'interface',
        requiredCount: 1,
      },
    ],
  },

  // ====================================================
  // LEVEL 3 — INDEPENDENT
  // ====================================================

  {
    level: 3,
    name: 'Independent',

    description:
      'Reliable independent operation during events, exercises, and activations.',

    items: [
      {
        id: '3.1',
        title: 'Complete Level 2 Certification',
        category: 'Prerequisites',
        type: 'prerequisite',
        prerequisiteLevel: 2,
      },
      {
        id: '3.2',
        title: 'Anderson Power Poles',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'Power pole to cigarette lighter',
          'Power pole to alligator clip',
          'Power pole to extension cable',
          'Power pole to three-way splitter',
        ],
      },
      {
        id: '3.3',
        title: 'Complete ICS-800.D',
        category: 'Training',
        type: 'course',
      },
      {
        id: '3.4',
        title: 'ARRL Basic EmComm',
        category: 'Optional',
        type: 'course',
        optional: true,
      },
      {
        id: '3.5',
        title: 'Participate in five additional Weekly Training Nets',
        category: 'Participation',
        type: 'net',
        requiredCount: 5,
        note:
          'Nets must be different from those used for a previous certification level.',
      },
      {
        id: '3.6',
        title: 'Attend one additional Quarterly Interface',
        category: 'Participation',
        type: 'interface',
        requiredCount: 1,
        note:
          'Must be different from those used for a previous certification level.',
      },
      {
        id: '3.7',
        title: 'Visit the Provo Emergency Operations Center',
        category: 'Participation',
        type: 'visit',
        requiredCount: 1,
        note:
          'Contact the Emergency Manager to schedule.',
      },
      {
        id: '3.8',
        title: 'Participate in two PACT-sponsored events/exercises',
        category: 'Participation',
        type: 'exercise',
        requiredCount: 2,
      },
      {
        id: '3.9',
        title: 'Serve as Net Control for one Weekly Training Net',
        category: 'Participation',
        type: 'netcontrol',
        requiredCount: 1,
        note:
          'Contact Net Control to schedule.',
      },
    ],
  },

  // ====================================================
  // LEVEL 4 — LEADER
  // ====================================================

  {
    level: 4,
    name: 'Leader',

    description:
      'Ability to lead teams and support coordination during operations.',

    items: [
      {
        id: '4.1',
        title: 'Complete Level 3 Certification',
        category: 'Prerequisites',
        type: 'prerequisite',
        prerequisiteLevel: 3,
      },
      {
        id: '4.2',
        title: 'LiFePO4 battery (20Ah minimum)',
        category: 'Equipment',
        type: 'equipment',
        details: [
          'Ability to connect using Anderson Power Poles',
          'Ability to charge battery with AC power',
        ],
      },
      {
        id: '4.3',
        title: 'Headlamp',
        category: 'Equipment',
        type: 'equipment',
      },
      {
        id: '4.4',
        title: '12VDC LED light with Anderson Power Poles',
        category: 'Equipment',
        type: 'equipment',
      },
      {
        id: '4.5',
        title: 'Participate in five additional Weekly Training Nets',
        category: 'Participation',
        type: 'net',
        requiredCount: 5,
        note:
          'Nets must be different from those used for a previous certification level.',
      },
      {
        id: '4.6',
        title: 'Attend two additional Quarterly Interfaces',
        category: 'Participation',
        type: 'interface',
        requiredCount: 2,
        note:
          'Must be different from those used for a previous certification level.',
      },
      {
        id: '4.7',
        title: 'Visit the Brigham Young University Emergency Operations Center',
        category: 'Participation',
        type: 'visit',
        requiredCount: 1,
      },
      {
        id: '4.8',
        title: 'Participate in one PACT-sponsored event/exercise',
        category: 'Participation',
        type: 'exercise',
        requiredCount: 1,
      },
      {
        id: '4.9',
        title: 'Serve as Net Control for three Weekly Training Nets',
        category: 'Participation',
        type: 'netcontrol',
        requiredCount: 3,
        note:
          'Contact Net Control to schedule.',
      },
    ],
  },

];
