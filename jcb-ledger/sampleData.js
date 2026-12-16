// Pre-loaded May JCB, Tractor/Trali, Diesel, Jama & Expense sample dataset
window.JCB_SAMPLE_DATA = [
  // ===== 1 MAY =====
  {
    id: 'm01-1', date: '2026-05-01', type: 'diesel',
    machine: 'JCB', liters: 90, amount: null, notes: '1 May JCB diesel 90L'
  },
  {
    id: 'm01-2', date: '2026-05-01', type: 'diesel',
    machine: 'Tractor', liters: 20, amount: null, notes: '1 May Tractor diesel 20L'
  },
  {
    id: 'm01-3', date: '2026-05-01', type: 'jama',
    party: 'Dinesh doctor', amount: 8000, verified: true, notes: '8000 jama'
  },
  {
    id: 'm01-4', date: '2026-05-01', type: 'jcb_work',
    party: 'Dinesh doctor', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '12:30', end: '1:20', minutes: 50 },
      { start: '2:40', end: '4:00', minutes: 80 }
    ],
    notes: 'Total 2:10 min * 1200 = 2600'
  },
  {
    id: 'm01-5', date: '2026-05-01', type: 'trip_work',
    party: 'Pass se (Local)', driver: 'Chotu da', unit: 'trali', count: 6, ratePerUnit: 325, isJama: false,
    notes: '6 pass se'
  },
  {
    id: 'm01-6', date: '2026-05-01', type: 'trip_work',
    party: 'Gagan sir', driver: 'Chotu da', unit: 'trali', count: 9, ratePerUnit: 600, isJama: false,
    notes: '9 trali gagan sir'
  },
  {
    id: 'm01-7', date: '2026-05-01', type: 'trip_work',
    party: 'Pass se (Local)', driver: 'Rakesh gami', unit: 'trali', count: 4, ratePerUnit: 325, isJama: false,
    notes: '4 trali (10*325 = 3250 group)'
  },
  {
    id: 'm01-8', date: '2026-05-01', type: 'trip_work',
    party: 'Gagan sir', driver: 'Rakesh gami', unit: 'trali', count: 9, ratePerUnit: 600, isJama: false,
    notes: '9 gagan sir'
  },
  {
    id: 'm01-9', date: '2026-05-01', type: 'trip_work',
    party: 'Gagan sir', driver: 'Mahesh da', unit: 'trali', count: 8, ratePerUnit: 600, isJama: false,
    notes: '8 gagan sir (26*600 = 15600 group)'
  },

  // ===== 2 MAY =====
  {
    id: 'm02-1', date: '2026-05-02', type: 'diesel',
    machine: 'Mahesh da', liters: 20, amount: null, notes: '20 Mahesh da'
  },
  {
    id: 'm02-2', date: '2026-05-02', type: 'diesel',
    machine: 'Chotu da', liters: 20, amount: null, notes: '20 chotu da'
  },
  {
    id: 'm02-3', date: '2026-05-02', type: 'diesel',
    machine: 'JCB', liters: 32, amount: null, notes: '32 jcb'
  },
  {
    id: 'm02-4', date: '2026-05-02', type: 'expense',
    person: 'Kamal da', category: 'Kist', amount: 6000, notes: '6000 kamal da kist'
  },
  {
    id: 'm02-5', date: '2026-05-02', type: 'jcb_work',
    party: 'Dinesh doctor', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '8:10', end: '10:20', minutes: 130 },
      { start: '2:40', end: '3:35', minutes: 55 }
    ],
    notes: ''
  },
  {
    id: 'm02-6', date: '2026-05-02', type: 'trip_work',
    party: 'Gagan sir', driver: 'Rakesh gami', unit: 'trali', count: 4, ratePerUnit: 600, isJama: false,
    notes: '4 Gagan'
  },
  {
    id: 'm02-7', date: '2026-05-02', type: 'trip_work',
    party: 'Gagan sir', driver: 'Chotu da', unit: 'trali', count: 5, ratePerUnit: 600, isJama: false,
    notes: 'Chotu da 5'
  },
  {
    id: 'm02-8', date: '2026-05-02', type: 'trip_work',
    party: 'Pass se (Local)', driver: 'Chotu da', unit: 'trali', count: 4, ratePerUnit: 325, isJama: false,
    notes: '4 pass'
  },
  {
    id: 'm02-9', date: '2026-05-02', type: 'trip_work',
    party: 'Gagan sir', driver: 'Mahesh da', unit: 'trali', count: 5, ratePerUnit: 600, isJama: false,
    notes: 'Mahesh da 5'
  },
  {
    id: 'm02-10', date: '2026-05-02', type: 'trip_work',
    party: 'Pass se (Local)', driver: 'Mahesh da', unit: 'trali', count: 6, ratePerUnit: 325, isJama: false,
    notes: '6 pass'
  },
  {
    id: 'm02-11', date: '2026-05-02', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 10, ratePerUnit: null, isJama: false,
    notes: '10 truck'
  },
  {
    id: 'm02-12', date: '2026-05-02', type: 'trip_work',
    party: 'Vashu Guradiya', driver: 'Tractor', unit: 'trali', count: 4, ratePerUnit: null, isJama: false,
    notes: '4 trali'
  },

  // ===== 3 MAY =====
  {
    id: 'm03-1', date: '2026-05-03', type: 'jcb_work',
    party: 'Dr indore', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '12:10', end: '12:25', minutes: 15 },
      { start: '5:55', end: '7:20', minutes: 85 }
    ],
    notes: 'Total 1:40 min'
  },
  {
    id: 'm03-2', date: '2026-05-03', type: 'expense',
    person: 'Maintenance', category: 'Tyre / Repair', amount: 900, notes: '900 tyre'
  },

  // ===== 4 MAY =====
  {
    id: 'm04-1', date: '2026-05-04', type: 'jcb_work',
    party: 'Piyush seth (Sagar)', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '1:45', end: '4:30', minutes: 165 }
    ],
    notes: ''
  },
  {
    id: 'm04-2', date: '2026-05-04', type: 'trip_work',
    party: 'Jagdish Da skim', driver: 'Tractor', unit: 'trali', count: 9, ratePerUnit: null, isJama: false,
    notes: '9 trali'
  },
  {
    id: 'm04-3', date: '2026-05-04', type: 'trip_work',
    party: 'Jagdish Da skim', driver: 'Mahindra', unit: 'trali', count: 7, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 7'
  },
  {
    id: 'm04-4', date: '2026-05-04', type: 'jcb_work',
    party: 'Jagdish Da skim', ratePerHour: 1200, isJama: true,
    slots: [
      { start: '7:55', end: '8:35', minutes: 40 },
      { start: '9:50', end: '1:35', minutes: 225 },
      { start: '1:55', end: '2:15', minutes: 20 }
    ],
    notes: 'Jama'
  },

  // ===== 5 MAY =====
  {
    id: 'm05-1', date: '2026-05-05', type: 'expense',
    person: 'Kamal da', category: 'Advance / Cash', amount: 1000, notes: '1000 kamal da'
  },

  // ===== 6 MAY =====
  {
    id: 'm06-1', date: '2026-05-06', type: 'jcb_work',
    party: 'Chotu da', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '10:00', end: '10:15', minutes: 15 }
    ],
    notes: ''
  },
  {
    id: 'm06-2', date: '2026-05-06', type: 'trip_work',
    party: 'Chotu da (Site)', driver: 'Chotu da', unit: 'trali', count: 7, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 7'
  },
  {
    id: 'm06-3', date: '2026-05-06', type: 'trip_work',
    party: 'Chotu da (Site)', driver: 'Mahindra', unit: 'trali', count: 7, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 7'
  },

  // ===== 7 MAY =====
  {
    id: 'm07-1', date: '2026-05-07', type: 'trip_work',
    party: 'Vijay', driver: 'Truck', unit: 'truck', count: 3, ratePerUnit: null, isJama: false,
    notes: 'Vijay 3 truck'
  },
  {
    id: 'm07-2', date: '2026-05-07', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 10, ratePerUnit: null, isJama: false,
    notes: '10 truck'
  },
  {
    id: 'm07-3', date: '2026-05-07', type: 'trip_work',
    party: 'Vashu Guradiya', driver: 'Tractor', unit: 'trali', count: 6, ratePerUnit: null, isJama: false,
    notes: '6 trali'
  },

  // ===== 8 MAY =====
  {
    id: 'm08-1', date: '2026-05-08', type: 'diesel',
    machine: 'JCB / General', liters: 60, amount: null, notes: '60 liter'
  },
  {
    id: 'm08-2', date: '2026-05-08', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 8, ratePerUnit: null, isJama: false,
    notes: '8 truck'
  },
  {
    id: 'm08-3', date: '2026-05-08', type: 'expense',
    person: 'Suren da', category: 'Sadi / Event', amount: 3000, notes: '3000 suren da sadi'
  },
  {
    id: 'm08-4', date: '2026-05-08', type: 'expense',
    person: 'Kamal da', category: 'Advance / Cash', amount: 200, notes: '200 kamal da'
  },

  // ===== 9 MAY =====
  {
    id: 'm09-1', date: '2026-05-09', type: 'jama',
    party: 'Sidhi ganj', amount: 20000, verified: true, notes: '20000 ✓'
  },
  {
    id: 'm09-2', date: '2026-05-09', type: 'diesel',
    machine: 'JCB', liters: null, amount: 9000, notes: '9000 jcb'
  },
  {
    id: 'm09-3', date: '2026-05-09', type: 'diesel',
    machine: 'Chotu da', liters: null, amount: 2500, notes: '2500 chotu da'
  },
  {
    id: 'm09-4', date: '2026-05-09', type: 'diesel',
    machine: 'Mahindra', liters: null, amount: 2500, notes: '2500 Mahindra'
  },
  {
    id: 'm09-5', date: '2026-05-09', type: 'jcb_work',
    party: 'Sidhi ganj', ratePerHour: 1200, isJama: true,
    slots: [
      { start: '2:30', end: '9:00', minutes: 390 }
    ],
    notes: ''
  },
  {
    id: 'm09-6', date: '2026-05-09', type: 'expense',
    person: 'Kamal da', category: 'Advance / Cash', amount: 5000, notes: '5000 kamal da'
  },

  // ===== 10 MAY =====
  {
    id: 'm10-1', date: '2026-05-10', type: 'jama',
    party: 'Sidhi ganj', amount: 10000, verified: true, notes: '10000 ✓'
  },
  {
    id: 'm10-2', date: '2026-05-10', type: 'jcb_work',
    party: 'Sidhi ganj', ratePerHour: 1200, isJama: true,
    slots: [
      { start: '7:00', end: '1:00', minutes: 360 },
      { start: '2:00', end: '8:00', minutes: 360 }
    ],
    notes: ''
  },
  {
    id: 'm10-3', date: '2026-05-10', type: 'diesel',
    machine: 'JCB', liters: null, amount: 7000, notes: '7000 jcb'
  },

  // ===== 12 MAY =====
  {
    id: 'm12-1', date: '2026-05-12', type: 'jama',
    party: 'Sidhi ganj', amount: 20000, verified: true, notes: 'Sidhi gunj 20,000 ✓'
  },
  {
    id: 'm12-2', date: '2026-05-12', type: 'jcb_work',
    party: 'Sidhi ganj', ratePerHour: 1200, isJama: true,
    slots: [
      { start: '6:40', end: '9:00', minutes: 140 },
      { start: '6:30', end: '10:30', minutes: 240 },
      { start: '12:00', end: '1:00 am', minutes: 60 }
    ],
    notes: 'Sidhi gunj night shift'
  },
  {
    id: 'm12-3', date: '2026-05-12', type: 'diesel',
    machine: 'JCB', liters: null, amount: 6000, notes: '6000 diesel jcb'
  },
  {
    id: 'm12-4', date: '2026-05-12', type: 'expense',
    person: 'Suren da', category: 'Advance / Cash', amount: 600, notes: '600 suren'
  },

  // ===== 13 MAY =====
  {
    id: 'm13-1', date: '2026-05-13', type: 'jcb_work',
    party: 'General / Site', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '8:40', end: '1:30', minutes: 290 },
      { start: '2:00', end: '3:20', minutes: 80 }
    ],
    notes: 'Raw note: 2:3:20'
  },

  // ===== 14 MAY =====
  {
    id: 'm14-1', date: '2026-05-14', type: 'expense',
    person: 'Kamal da', category: 'Recharge / Mobile', amount: 300, notes: '300 recharge kamal da'
  },
  {
    id: 'm14-2', date: '2026-05-14', type: 'trip_work',
    party: 'Vijay', driver: 'Truck', unit: 'truck', count: 1, ratePerUnit: null, isJama: false,
    notes: 'Vijay 1'
  },
  {
    id: 'm14-3', date: '2026-05-14', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 9, ratePerUnit: null, isJama: false,
    notes: 'Pankaj Chapda 9'
  },
  {
    id: 'm14-4', date: '2026-05-14', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahindra', unit: 'trali', count: 9, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 9'
  },
  {
    id: 'm14-5', date: '2026-05-14', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 9, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 9'
  },
  {
    id: 'm14-6', date: '2026-05-14', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 9, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 9'
  },
  {
    id: 'm14-7', date: '2026-05-14', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: '1 trali ghr'
  },
  {
    id: 'm14-8', date: '2026-05-14', type: 'trip_work',
    party: 'Vashu Guradiya', driver: 'Tractor', unit: 'trali', count: 11, ratePerUnit: null, isJama: false,
    notes: 'Vashu Guradiya 11'
  },
  {
    id: 'm14-9', date: '2026-05-14', type: 'trip_work',
    party: 'Parkash da', driver: 'Tractor', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Parkash da 2'
  },
  {
    id: 'm14-10', date: '2026-05-14', type: 'trip_work',
    party: 'Kishor da', driver: 'Tractor', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Kishor da 2'
  },
  {
    id: 'm14-11', date: '2026-05-14', type: 'trip_work',
    party: 'Ashok da', driver: 'Tractor', unit: 'trali', count: 14, ratePerUnit: null, isJama: false,
    notes: 'Ashok da 14'
  },

  // ===== 15 MAY =====
  {
    id: 'm15-1', date: '2026-05-15', type: 'jcb_work',
    party: 'Sagar thekedar', ratePerHour: 1200, isJama: false,
    slots: [{ start: '8:20', end: '8:55', minutes: 35 }],
    notes: ''
  },
  {
    id: 'm15-2', date: '2026-05-15', type: 'jcb_work',
    party: 'Advocate Makundgad', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '9:30', end: '12:05', minutes: 155 },
      { start: '12:50', end: '3:15', minutes: 145 },
      { start: '7:40', end: '8:15', minutes: 35 }
    ],
    notes: ''
  },
  {
    id: 'm15-3', date: '2026-05-15', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 14, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 14'
  },
  {
    id: 'm15-4', date: '2026-05-15', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahindra', unit: 'trali', count: 13, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 13'
  },
  {
    id: 'm15-5', date: '2026-05-15', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 13, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 13'
  },
  {
    id: 'm15-6', date: '2026-05-15', type: 'jcb_work',
    party: 'Kishor da', ratePerHour: 1200, isJama: false,
    slots: [{ start: '8:45', end: '9:10', minutes: 25 }],
    notes: ''
  },
  {
    id: 'm15-7', date: '2026-05-15', type: 'jcb_work',
    party: 'Ganesh Chouhan', ratePerHour: 1200, isJama: false,
    slots: [{ start: '10:05', end: '10:35', minutes: 30 }],
    notes: ''
  },

  // ===== 16 MAY =====
  {
    id: 'm16-1', date: '2026-05-16', type: 'diesel',
    machine: 'JCB / General', liters: 71, amount: null, notes: '71 liter'
  },
  {
    id: 'm16-2', date: '2026-05-16', type: 'expense',
    person: 'Suren da', category: 'Advance / Cash', amount: 500, notes: '500 suren da'
  },
  {
    id: 'm16-3', date: '2026-05-16', type: 'jama',
    party: 'Vashu Guradiya', amount: 2000, verified: true, notes: '2000 vashu da'
  },
  {
    id: 'm16-4', date: '2026-05-16', type: 'jcb_work',
    party: 'Inder jatav', ratePerHour: 1200, isJama: true,
    slots: [{ start: '9:05', end: '10:15', minutes: 70 }],
    notes: 'jama'
  },
  {
    id: 'm16-5', date: '2026-05-16', type: 'jcb_work',
    party: 'Dharmendra Bhamori', ratePerHour: 1200, isJama: true,
    slots: [{ start: '10:15', end: '11:00', minutes: 45 }],
    notes: 'jama'
  },
  {
    id: 'm16-6', date: '2026-05-16', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahindra', unit: 'trali', count: 10, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 10'
  },
  {
    id: 'm16-7', date: '2026-05-16', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 10, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 10'
  },
  {
    id: 'm16-8', date: '2026-05-16', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 10, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 10'
  },
  {
    id: 'm16-9', date: '2026-05-16', type: 'trip_work',
    party: 'Vashu Guradiya', driver: 'Tractor', unit: 'trali', count: 11, ratePerUnit: null, isJama: false,
    notes: 'Vashu da 11'
  },
  {
    id: 'm16-10', date: '2026-05-16', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 7, ratePerUnit: null, isJama: false,
    notes: 'Pankaj Chapda 7'
  },
  {
    id: 'm16-11', date: '2026-05-16', type: 'trip_work',
    party: 'Kishor Makundgad', driver: 'Tractor', unit: 'trali', count: 11, ratePerUnit: null, isJama: false,
    notes: 'Kishor Makundgad 11'
  },

  // ===== 17 MAY =====
  {
    id: 'm17-1', date: '2026-05-17', type: 'diesel',
    machine: 'JCB', liters: 40, amount: null, notes: '40 liter jcb'
  },
  {
    id: 'm17-2', date: '2026-05-17', type: 'trip_work',
    party: 'Prem da', driver: 'Mahindra', unit: 'trali', count: 7, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 7'
  },
  {
    id: 'm17-3', date: '2026-05-17', type: 'trip_work',
    party: 'Prem da', driver: 'Mahesh da', unit: 'trali', count: 10, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 10'
  },
  {
    id: 'm17-4', date: '2026-05-17', type: 'trip_work',
    party: 'Prem da', driver: 'Chotu da', unit: 'trali', count: 7, ratePerUnit: null, isJama: true,
    notes: 'Chotu da 7 jama'
  },
  {
    id: 'm17-5', date: '2026-05-17', type: 'trip_work',
    party: 'Prem da', driver: 'Ashok da', unit: 'trali', count: 19, ratePerUnit: null, isJama: true,
    notes: 'Ashok da 19 trali jama'
  },
  {
    id: 'm17-6', date: '2026-05-17', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 7, ratePerUnit: null, isJama: false,
    notes: 'Pankaj Chapda 7'
  },
  {
    id: 'm17-7', date: '2026-05-17', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Ashok da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Ashok da 2'
  },
  {
    id: 'm17-8', date: '2026-05-17', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahindra', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 1'
  },
  {
    id: 'm17-9', date: '2026-05-17', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 1'
  },
  {
    id: 'm17-10', date: '2026-05-17', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 1'
  },
  {
    id: 'm17-11', date: '2026-05-17', type: 'jcb_work',
    party: 'Advocate Makundgad', ratePerHour: 1200, isJama: false,
    slots: [{ start: '6:20', end: '7:10', minutes: 50 }],
    notes: ''
  },
  {
    id: 'm17-12', date: '2026-05-17', type: 'trip_work',
    party: 'Vashu Guradiya', driver: 'Tractor', unit: 'trali', count: 4, ratePerUnit: null, isJama: false,
    notes: 'Vashu da 4 trali'
  },
  {
    id: 'm17-13', date: '2026-05-17', type: 'diesel',
    machine: 'Chotu da', liters: null, amount: 3000, notes: '3000 chotu da'
  },
  {
    id: 'm17-14', date: '2026-05-17', type: 'diesel',
    machine: 'Mahesh da', liters: 35, amount: null, notes: '35 liter Mahesh da'
  },
  {
    id: 'm17-15', date: '2026-05-17', type: 'diesel',
    machine: 'JCB', liters: null, amount: 3300, notes: '3300 jcb'
  },

  // ===== 18 MAY =====
  {
    id: 'm18-1', date: '2026-05-18', type: 'diesel',
    machine: 'JCB', liters: 42, amount: null, notes: '42 jcb liter'
  },
  {
    id: 'm18-2', date: '2026-05-18', type: 'diesel',
    machine: 'Tractor', liters: 28, amount: null, notes: '28 tractor liter'
  },
  {
    id: 'm18-3', date: '2026-05-18', type: 'diesel',
    machine: 'Mahesh da', liters: null, amount: 2500, notes: '2500 Mahesh da diesel'
  },
  {
    id: 'm18-4', date: '2026-05-18', type: 'expense',
    person: 'Kamal da', category: 'Recharge / Mobile', amount: 800, notes: '800 kamal da mobile'
  },
  {
    id: 'm18-5', date: '2026-05-18', type: 'expense',
    person: 'Kamal da', category: 'Advance / Cash', amount: 5500, notes: '5500 kamal da'
  },
  {
    id: 'm18-6', date: '2026-05-18', type: 'trip_work',
    party: 'General / Local', driver: 'Mahesh da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 2 trali'
  },
  {
    id: 'm18-7', date: '2026-05-18', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 9, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 9 trali'
  },
  {
    id: 'm18-8', date: '2026-05-18', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 8, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 8 trali'
  },
  {
    id: 'm18-9', date: '2026-05-18', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahindra', unit: 'trali', count: 10, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 10'
  },
  {
    id: 'm18-10', date: '2026-05-18', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Ashok da', unit: 'trali', count: 23, ratePerUnit: null, isJama: false,
    notes: 'Ashok da 23 trali'
  },
  {
    id: 'm18-11', date: '2026-05-18', type: 'trip_work',
    party: 'Kishor Makundgad', driver: 'Tractor', unit: 'trali', count: 4, ratePerUnit: null, isJama: false,
    notes: 'Kishor Makundgad 4 trali'
  },

  // ===== 19 MAY =====
  {
    id: 'm19-1', date: '2026-05-19', type: 'expense',
    person: 'Suren da', category: 'Advance / Cash', amount: 500, notes: '500 suren'
  },
  {
    id: 'm19-2', date: '2026-05-19', type: 'diesel',
    machine: 'JCB / General', liters: null, amount: 5200, notes: '5200 diesel'
  },
  {
    id: 'm19-3', date: '2026-05-19', type: 'jcb_work',
    party: 'Santosh mukati', ratePerHour: 1200, isJama: true,
    slots: [
      { start: '11:00', end: '12:30', minutes: 90 },
      { start: '1:00', end: '6:10', minutes: 310 }
    ],
    notes: 'jama'
  },
  {
    id: 'm19-4', date: '2026-05-19', type: 'jcb_work',
    party: 'Jitendra Patidar', ratePerHour: 1200, isJama: true,
    slots: [{ start: '6:50', end: '8:20', minutes: 90 }],
    notes: 'jama'
  },
  {
    id: 'm19-5', date: '2026-05-19', type: 'trip_work',
    party: 'Road se', driver: 'Rakesh gami', unit: 'trali', count: 5, ratePerUnit: null, isJama: false,
    notes: '5 road se'
  },
  {
    id: 'm19-6', date: '2026-05-19', type: 'trip_work',
    party: 'Khait', driver: 'Rakesh gami', unit: 'trali', count: 3, ratePerUnit: null, isJama: false,
    notes: '3 Khait'
  },
  {
    id: 'm19-7', date: '2026-05-19', type: 'trip_work',
    party: 'Road se', driver: 'Mahesh da', unit: 'trali', count: 5, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 5'
  },
  {
    id: 'm19-8', date: '2026-05-19', type: 'trip_work',
    party: 'Khait', driver: 'Mahesh da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: '2 khait'
  },
  {
    id: 'm19-9', date: '2026-05-19', type: 'trip_work',
    party: 'Road se', driver: 'Chotu da', unit: 'trali', count: 5, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 5'
  },
  {
    id: 'm19-10', date: '2026-05-19', type: 'trip_work',
    party: 'Khait', driver: 'Chotu da', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: '1 khait'
  },
  {
    id: 'm19-11', date: '2026-05-19', type: 'jcb_work',
    party: 'Khait / Road Site', ratePerHour: 1200, isJama: false,
    slots: [{ start: '11:00', end: '11:30', minutes: 30 }],
    notes: ''
  },

  // ===== 20 MAY =====
  {
    id: 'm20-1', date: '2026-05-20', type: 'diesel',
    machine: 'JCB / General', liters: 85, amount: null, notes: '85 liter'
  },
  {
    id: 'm20-2', date: '2026-05-20', type: 'diesel',
    machine: 'Chotu da', liters: null, amount: 2000, notes: '2000 diesel chotu da'
  },
  {
    id: 'm20-3', date: '2026-05-20', type: 'trip_work',
    party: 'General / Local', driver: 'Chotu da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 2 trali'
  },
  {
    id: 'm20-4', date: '2026-05-20', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 4, ratePerUnit: null, isJama: false,
    notes: '4 truck'
  },
  {
    id: 'm20-5', date: '2026-05-20', type: 'jcb_work',
    party: 'Kishor Makundgad', ratePerHour: 1200, isJama: false,
    slots: [{ start: '9:20', end: '9:40', minutes: 20 }],
    notes: 'Kishor da Makundgad'
  },
  {
    id: 'm20-6', date: '2026-05-20', type: 'trip_work',
    party: 'Kishor Makundgad', driver: 'Tractor', unit: 'trali', count: 4, ratePerUnit: null, isJama: false,
    notes: 'Trali 4'
  },
  {
    id: 'm20-7', date: '2026-05-20', type: 'jcb_work',
    party: 'Advocate Makundgad', ratePerHour: 1200, isJama: false,
    slots: [{ start: '9:45', end: '11:30', minutes: 105 }],
    notes: ''
  },
  {
    id: 'm20-8', date: '2026-05-20', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 5, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 5 trali'
  },
  {
    id: 'm20-9', date: '2026-05-20', type: 'trip_work',
    party: 'Kolipura', driver: 'Mahindra', unit: 'trali', count: 4, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 4 trali kolipura'
  },
  {
    id: 'm20-10', date: '2026-05-20', type: 'trip_work',
    party: 'Kolipura', driver: 'Mahesh da', unit: 'trali', count: 4, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 4 trali'
  },
  {
    id: 'm20-11', date: '2026-05-20', type: 'trip_work',
    party: 'Rameshwar Prajapati Guradiya', driver: 'Tractor', unit: 'trali', count: 3, ratePerUnit: null, isJama: false,
    notes: '3 trali'
  },
  {
    id: 'm20-12', date: '2026-05-20', type: 'jcb_work',
    party: 'Pintu da', ratePerHour: 1200, isJama: false,
    slots: [{ start: 'Duration', end: '1:20 min', minutes: 80 }],
    notes: '1:20 min'
  },

  // ===== 21 MAY =====
  {
    id: 'm21-1', date: '2026-05-21', type: 'expense',
    person: 'Suren da', category: 'Advance / Cash', amount: 500, notes: '500 suren'
  },

  // ===== 22 MAY =====
  {
    id: 'm22-1', date: '2026-05-22', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 2'
  },
  {
    id: 'm22-2', date: '2026-05-22', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 2'
  },
  {
    id: 'm22-3', date: '2026-05-22', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Rakesh gami', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Rakesh gami 2'
  },
  {
    id: 'm22-4', date: '2026-05-22', type: 'trip_work',
    party: 'Kishor da', driver: 'Tractor', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Kishor da 2'
  },

  // ===== 23 MAY =====
  {
    id: 'm23-1', date: '2026-05-23', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahindra', unit: 'trali', count: 13, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 13'
  },
  {
    id: 'm23-2', date: '2026-05-23', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Chotu da', unit: 'trali', count: 11, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 11'
  },
  {
    id: 'm23-3', date: '2026-05-23', type: 'trip_work',
    party: 'Advocate Makundgad', driver: 'Mahesh da', unit: 'trali', count: 10, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 10'
  },
  {
    id: 'm23-4', date: '2026-05-23', type: 'trip_work',
    party: 'Gordhan punaba', driver: 'Tractor', unit: 'trali', count: 8, ratePerUnit: null, isJama: false,
    notes: 'Gordhan punaba 8'
  },
  {
    id: 'm23-5', date: '2026-05-23', type: 'trip_work',
    party: 'Gordhan punaba', driver: 'Mahesh da', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: '1 Mahesh da'
  },
  {
    id: 'm23-6', date: '2026-05-23', type: 'trip_work',
    party: 'Gordhan punaba', driver: 'Rakesh gami', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: '1 Rakesh'
  },
  {
    id: 'm23-7', date: '2026-05-23', type: 'trip_work',
    party: 'Rajesh da', driver: 'Tractor', unit: 'trali', count: 5, ratePerUnit: null, isJama: false,
    notes: 'Rajesh da 5'
  },
  {
    id: 'm23-8', date: '2026-05-23', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 2, ratePerUnit: null, isJama: false,
    notes: '2 truck'
  },

  // ===== 24 MAY =====
  {
    id: 'm24-1', date: '2026-05-24', type: 'trip_work',
    party: 'Khait pr', driver: 'Chotu da', unit: 'trali', count: 23, ratePerUnit: null, isJama: false,
    notes: 'Khait pr Chotu da 23'
  },
  {
    id: 'm24-2', date: '2026-05-24', type: 'trip_work',
    party: 'Khait pr', driver: 'Mahindra', unit: 'trali', count: 29, ratePerUnit: null, isJama: false,
    notes: 'Khait pr Mahindra 29'
  },
  {
    id: 'm24-3', date: '2026-05-24', type: 'trip_work',
    party: 'Khait pr', driver: 'Mahesh da', unit: 'trali', count: 15, ratePerUnit: null, isJama: false,
    notes: 'Khait pr Mahesh da 15'
  },
  {
    id: 'm24-4', date: '2026-05-24', type: 'trip_work',
    party: 'Amar Singh', driver: 'Chotu da', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Amarsingh Chotu da 2'
  },
  {
    id: 'm24-5', date: '2026-05-24', type: 'trip_work',
    party: 'Amar Singh', driver: 'Mahesh da', unit: 'trali', count: 3, ratePerUnit: null, isJama: false,
    notes: 'Amarsingh Mahesh da 3'
  },
  {
    id: 'm24-6', date: '2026-05-24', type: 'trip_work',
    party: 'Amar Singh', driver: 'Mahindra', unit: 'trali', count: 3, ratePerUnit: null, isJama: true,
    notes: 'Amarsingh Mahindra 3 jama'
  },
  {
    id: 'm24-7', date: '2026-05-24', type: 'jcb_work',
    party: 'Advocate Makundgad', ratePerHour: 1200, isJama: false,
    slots: [{ start: '6:25', end: '8:00', minutes: 95 }],
    notes: ''
  },

  // ===== 25 MAY =====
  {
    id: 'm25-1', date: '2026-05-25', type: 'day_off',
    notes: '25 May Off'
  },

  // ===== 26 MAY =====
  {
    id: 'm26-1', date: '2026-05-26', type: 'day_off',
    notes: '26 May Off'
  },
  {
    id: 'm26-2', date: '2026-05-26', type: 'jama',
    party: 'Indore seth', amount: 25000, verified: true, notes: 'indore seth jama 25000'
  },

  // ===== 27 MAY =====
  {
    id: 'm27-1', date: '2026-05-27', type: 'diesel',
    machine: 'JCB / General', liters: 104, amount: null, notes: '104 liter'
  },
  {
    id: 'm27-2', date: '2026-05-27', type: 'trip_work',
    party: 'Pankaj Chapda', driver: 'Truck', unit: 'truck', count: 1, ratePerUnit: null, isJama: false,
    notes: '1 truck'
  },

  // ===== 28 MAY =====
  {
    id: 'm28-1', date: '2026-05-28', type: 'diesel',
    machine: 'JCB / General', liters: 80, amount: null, notes: '80 liter'
  },
  {
    id: 'm28-2', date: '2026-05-28', type: 'jcb_work',
    party: 'Sardar imli pura', ratePerHour: 1200, isJama: false,
    slots: [{ start: '9:35', end: '11:35', minutes: 120 }],
    notes: ''
  },
  {
    id: 'm28-3', date: '2026-05-28', type: 'trip_work',
    party: 'Amar Singh', driver: 'Mahindra', unit: 'trali', count: 3, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 3'
  },
  {
    id: 'm28-4', date: '2026-05-28', type: 'trip_work',
    party: 'Amar Singh', driver: 'Mahesh da', unit: 'trali', count: 3, ratePerUnit: null, isJama: true,
    notes: 'Mahesh da 3 jama'
  },
  {
    id: 'm28-5', date: '2026-05-28', type: 'trip_work',
    party: 'Amar Singh', driver: 'Chotu da', unit: 'trali', count: 3, ratePerUnit: null, isJama: true,
    notes: 'Chotu da 3 jama'
  },
  {
    id: 'm28-6', date: '2026-05-28', type: 'trip_work',
    party: 'Suren da', driver: 'Mahindra', unit: 'trali', count: 2, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 2 trali'
  },
  {
    id: 'm28-7', date: '2026-05-28', type: 'trip_work',
    party: 'Suren da', driver: 'Chotu da', unit: 'trali', count: 2, ratePerUnit: null, isJama: true,
    notes: 'Chotu da 2 trali jama'
  },
  {
    id: 'm28-8', date: '2026-05-28', type: 'trip_work',
    party: 'Vashu Guradiya', driver: 'Tractor', unit: 'trali', count: 1, ratePerUnit: null, isJama: false,
    notes: 'Vashu da Guradiya 1'
  },
  {
    id: 'm28-9', date: '2026-05-28', type: 'jcb_work',
    party: 'Laxman darbar Bhamori sonu', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '4:20', end: '4:35', minutes: 15 },
      { start: '6:05', end: '6:35', minutes: 30 }
    ],
    notes: ''
  },
  {
    id: 'm28-10', date: '2026-05-28', type: 'trip_work',
    party: 'Laxman darbar Bhamori sonu', driver: 'Mahindra', unit: 'trali', count: 16, ratePerUnit: null, isJama: false,
    notes: 'Mahindra 16'
  },
  {
    id: 'm28-11', date: '2026-05-28', type: 'trip_work',
    party: 'Laxman darbar Bhamori sonu', driver: 'Mahesh da', unit: 'trali', count: 15, ratePerUnit: null, isJama: false,
    notes: 'Mahesh da 15'
  },
  {
    id: 'm28-12', date: '2026-05-28', type: 'trip_work',
    party: 'Laxman darbar Bhamori sonu', driver: 'Chotu da', unit: 'trali', count: 5, ratePerUnit: null, isJama: false,
    notes: 'Chotu da 5'
  },

  // ===== 29 MAY =====
  {
    id: 'm29-1', date: '2026-05-29', type: 'expense',
    person: 'Kamal da', category: 'Kist', amount: 5600, notes: 'Kamal bhaiya 5600 kist'
  },
  {
    id: 'm29-2', date: '2026-05-29', type: 'trip_work',
    party: 'Rakesh Jaiswal Makundgad', driver: 'Tractor', unit: 'trali', count: 18, ratePerUnit: 400, isJama: true,
    notes: '18 trali 7200 jama'
  },
  {
    id: 'm29-3', date: '2026-05-29', type: 'jama',
    party: 'Rakesh Jaiswal Makundgad', amount: 7200, verified: true, notes: '18 trali 7200 jama'
  },

  // ===== 30 MAY =====
  {
    id: 'm30-1', date: '2026-05-30', type: 'diesel',
    machine: 'JCB / General', liters: 104, amount: null, notes: '104 liter'
  },
  {
    id: 'm30-2', date: '2026-05-30', type: 'expense',
    person: 'Kamal da', category: 'Advance / Cash', amount: 500, notes: '500 kamal da'
  },
  {
    id: 'm30-3', date: '2026-05-30', type: 'jcb_work',
    party: 'Advocate Makundgad', ratePerHour: 1200, isJama: false,
    slots: [{ start: '7:50', end: '10:50', minutes: 180 }],
    notes: ''
  },
  {
    id: 'm30-4', date: '2026-05-30', type: 'jcb_work',
    party: 'Omprakash Makundgad', ratePerHour: 1200, isJama: true,
    slots: [{ start: '10:50', end: '12:20', minutes: 90 }],
    notes: 'jama'
  },
  {
    id: 'm30-5', date: '2026-05-30', type: 'jcb_work',
    party: 'Laxman darbar Bhamori sonu', ratePerHour: 1200, isJama: false,
    slots: [{ start: '12:45', end: '1:05', minutes: 20 }],
    notes: ''
  },

  // ===== 31 MAY =====
  {
    id: 'm31-1', date: '2026-05-31', type: 'diesel',
    machine: 'Mohan da', liters: null, amount: 7000, notes: 'Mohan da 7000 diesel'
  },
  {
    id: 'm31-2', date: '2026-05-31', type: 'jcb_work',
    party: 'Mohan da / Daily JCB', ratePerHour: 1200, isJama: false,
    slots: [
      { start: '8:30', end: '11:15', minutes: 165 },
      { start: '11:45', end: '8:15', minutes: 510 },
      { start: '9:45', end: '12:00', minutes: 135 }
    ],
    notes: '3 shifts on 31 May'
  }
];
