// What the invented brands keep, print and count: records for the app, a two-page document, a spreadsheet, a game and
// a README. Keyed by look, like SAMPLES. Prices, names and opening hours follow the website content there.
const FOOT = 'Sample content for a made-up brand.';

export const CONTENT = {
  alloy: {
    app: { title: 'Invoices', item: 'invoice', fields: [{ name: 'Client' }, { name: 'Job' }, { name: 'Number' }, { name: 'Status', type: 'status', options: ['Draft', 'Sent', 'Viewed', 'Overdue', 'Paid'] }, { name: 'Amount', type: 'money' }, { name: 'Due', type: 'date' }, { name: 'Notes', type: 'long' }], rows: [
      ['Mill Lane School', 'Lighting repair, sports hall', '1107', 'Overdue', 415, '2026-12-11', 'Reminder approved on the 14th. Ring the bursar, the front desk cannot see invoices.'],
      ['Quay Bakery', 'New oven circuit', '1109', 'Overdue', 780, '2026-12-18', 'Tomas says the owner pays on the last Friday of the month.'],
      ['Okoro Architects', 'Site survey, 2 days', '1112', 'Viewed', 960, '2027-01-04', 'Opened twice. They asked for the survey as a PDF as well.'],
      ['Petra Lindqvist', 'Kitchen, first half', '1113', 'Sent', 2300, '2027-01-08', 'Second half is billed when the tiles are down.'],
      ['Harbour Dental', 'Reception rewiring', '1104', 'Paid', 1840, '2026-12-04', 'Paid by card from the email, the same evening.'],
      ['Castle Street Flats', 'Stairwell lights, 3 floors', '1114', 'Sent', 1265, '2027-01-11', 'Send copies to both managing agents.'],
      ['Bram Achterberg', 'Garden office supply', '1110', 'Paid', 690, '2026-12-21', ''],
      ['Fern & Rowe Florists', 'Cold room socket', '1115', 'Viewed', 185, '2027-01-12', ''],
      ['St Anne\'s Hall', 'Stage dimmer fault', '1111', 'Paid', 240, '2026-12-23', 'Call-out rate, one hour.'],
      ['Ines Carvalho', 'Smoke alarms, whole house', '1116', 'Draft', 320, '', 'Waiting for the serial numbers before this goes out.'],
      ['Harbour Dental', 'Surgery 2, extra sockets', '1117', 'Draft', 540, '', 'Two hours left to do on 5 January.'],
    ] },
    doc: { title: 'Why invoices get paid late', subtitle: 'What a year of our own billing shows, and three changes to make', author: 'Tally research', date: 'June 2026', summary: 'Most late invoices were sent late. Send within a day of finishing the job, put the pay link first, and agree the due date before you start.', points: [{ value: '19 days', label: 'average wait, sent the same week' }, { value: '41 days', label: 'average wait, sent a month later' }, { value: '3', label: 'changes that cost nothing' }], sections: [
      { title: 'Speed matters most', text: 'The sooner an invoice arrives, the sooner it is paid. The client still remembers the work, and the budget is still open.\n\nWe grouped a year of invoices by how long they took to send.', chart: { title: 'Average days until payment, by when the invoice was sent', unit: 'days', items: [{ name: 'Same day', value: 14 }, { name: 'Same week', value: 19 }, { name: 'Two weeks', value: 28 }, { name: 'A month', value: 41 }] } },
      { title: 'What the invoice says', text: 'Three things made a difference:\n- The pay link sits above the line items.\n- The due date is a date, not a number of days.\n- The email subject names the job.', note: 'Sample figures for a made-up company.' },
      { title: 'Reminders', text: 'One polite reminder three days after the due date did most of the work.', table: { columns: ['Reminder', 'Sent', 'Paid within a week'], rows: [['First', '120', '64%'], ['Second', '43', '38%'], ['Phone call', '18', '72%']] } },
    ], next: [{ what: 'Turn on same-day drafts', who: 'You', when: 'Today' }, { what: 'Move the pay link up', who: 'You', when: 'Before the next invoice' }] },
    game: { title: 'Stack the invoices', words: ['Harbour Dental', 'Deposit', 'Rewiring', 'Survey', 'Paid', 'Tiles', 'Overdue', 'Receipt', 'Hours', 'Mileage'] },
  },

  oxblood: {
    app: { title: 'Bookings', item: 'booking', fields: [{ name: 'Name' }, { name: 'Guests', type: 'number' }, { name: 'Date', type: 'date' }, { name: 'Time' }, { name: 'Table' }, { name: 'Status', type: 'status', options: ['Asked', 'Confirmed', 'Deposit unpaid', 'Finished'] }, { name: 'Phone', type: 'phone' }, { name: 'Notes', type: 'long' }], rows: [
      ['Marguerite Soler', 2, '2026-12-28', '7.30pm', '2', 'Finished', '555 0112', 'Brought a bottle, it was a Monday. Left a scarf, it is behind the bar.'],
      ['Haddon', 4, '2026-12-29', '8pm', '5', 'Confirmed', '555 0163', 'One guest does not eat shellfish. Offer the bavette before the monkfish.'],
      ['Yusuf Demirel', 2, '2026-12-30', '6pm', '1', 'Confirmed', '555 0127', 'Leaving for the ferry at 8.45pm.'],
      ['The Oduya party', 4, '2026-12-31', '7pm', '5', 'Deposit unpaid', '555 0139', 'New Year deposit asked for twice. Give the table away at noon on the 30th.'],
      ['Clémence Barbier', 3, '2026-12-31', '7.30pm', '4', 'Confirmed', '555 0175', 'Birthday. Candle in the honey tart.'],
      ['Rowan Pell', 2, '2026-12-31', '8pm', '3', 'Confirmed', '555 0184', ''],
      ['Ingrid Moss', 2, '2027-01-02', '9pm', '1', 'Asked', '555 0151', 'Wants the corner. Tell her it is by the door.'],
      ['Theo Vasquez-Lund', 4, '2027-01-02', '7pm', '5', 'Confirmed', '555 0108', 'Two vegetarians. Leeks, then the celeriac.'],
      ['Baptiste Roy', 2, '2027-01-04', '6.30pm', '2', 'Confirmed', '555 0190', 'Monday, bringing two reds. Decanter out.'],
      ['Nell Ashdown', 3, '2027-01-07', '8pm', '4', 'Asked', '555 0146', 'Nut allergy: no hazelnut, no walnut.'],
      ['Corin Achebe', 2, '2027-01-08', '9.30pm', '3', 'Confirmed', '555 0133', 'Coming from the theatre and may run late.'],
    ] },
    doc: { title: 'Menu and wine list', subtitle: 'For the week of Monday 4 January 2027', author: 'The kitchen and the bar', date: 'Printed on Monday at 4pm', summary: 'Two small plates and a main between two people is a light supper; add a plate each if you skipped lunch. Everything on these pages can be changed for an allergy if you tell us before you order.', sections: [
      { title: 'To start', text: 'Small plates come when they are ready, so expect them one after another.', table: { columns: ['Plate', 'With', 'Price'], rows: [['Charred leeks', 'Hazelnut, brown butter, egg yolk', '$14'], ['Smoked eel on toast', 'Horseradish and pickled beetroot', '$16'], ['Fried salsify', 'Parmesan and lemon', '$12'], ['Chicken liver parfait', 'Prune, sourdough from the coals', '$13']] } },
      { title: 'Mains and afters', text: 'The bavette comes pink unless you say otherwise. A set supper is leeks, then the bavette, then the honey tart: $50 a head instead of $56. Swap in the monkfish for $3 more.', table: { columns: ['Dish', 'With', 'Price'], rows: [['Bavette', 'Bone marrow and pickled walnut', '$31'], ['Monkfish on the bone', 'Mussels, saffron, potato', '$34'], ['Half a chicken', 'Burnt lemon and bitter leaves', '$28'], ['Celeriac, whole', 'Seaweed butter, lentils', '$22'], ['Burnt honey tart', 'Crème fraîche', '$11'], ['Poached quince', 'Bay custard', '$10'], ['Two cheeses', 'Oatcakes and damson paste', '$13']] } },
      { title: 'By the glass', text: 'A glass is 125 ml and a carafe is four of them. These eight are a good place to begin; ask for a taste of anything else that is open.', chart: { title: 'Open bottles this week, 40 in all', items: [{ name: 'Sparkling', value: 4 }, { name: 'White', value: 13 }, { name: 'Skin contact', value: 5 }, { name: 'Red', value: 14 }, { name: 'Sweet, fortified', value: 4 }] }, table: { columns: ['Wine', 'Glass', 'Carafe', 'Bottle'], rows: [['Chenin blanc, dry', '$11', '$42', '$62'], ['Riesling, slate soil', '$12', '$46', '$68'], ['White field blend', '$9', '$34', '$50'], ['Skin contact, 9 days', '$13', '$50', '$74'], ['Gamay, served cold', '$10', '$38', '$56'], ['Cabernet franc', '$12', '$46', '$68'], ['Old vine carignan', '$14', '$54', '$80'], ['Tawny, 10 years', '$9', '-', '$70']] }, note: 'We add no service charge. Prices include tax.' },
    ], footer: FOOT },
    game: { title: 'Stack the wine crates', words: ['Chenin', 'Gamay', 'Magnum', 'Bavette', 'Leeks', 'Saffron', 'Walnut', 'Honey tart', 'Corkage', 'Carafe', 'Charcoal', 'Last orders'] },
    readme: { name: 'Tonight\'s menu', tagline: 'Two text files that print as one menu', intro: 'The menu and the wine list for Vesper Row live here as plain text. Change a line before four in the afternoon, run one command, and the printer by the pass has ten fresh copies.', requires: 'Python 3.11 and the printer switched on', usage: { lang: 'sh', code: 'nano menu.txt\npython print.py --copies 10' }, features: [{ title: 'One dish to a line', text: 'name, what comes with it, price. The script sets the columns.' }, { title: 'Stops at a missing price', text: 'it names the line and prints nothing until that is fixed.' }, { title: 'Keeps every night', text: 'each printed menu is saved in `past/` under its date.' }], commands: [['python print.py', 'Print the menu and the wine list'], ['python print.py --wine', 'Print only the wine list'], ['python open.py', 'Count the open bottles by colour']], sections: [{ title: 'Before you change a dish', text: 'Update `allergens.csv` in the same commit. The floor team reads that file and nothing else.' }] },
  },

  signal: {
    app: { title: 'Entries', item: 'entry', fields: [{ name: 'Rider' }, { name: 'Number' }, { name: 'Wave' }, { name: 'Bike' }, { name: 'Status', type: 'status', options: ['Form to sign', 'Payment failed', 'Paid', 'Refunded'] }, { name: 'Fee', type: 'money' }, { name: 'Entered', type: 'date' }, { name: 'If something happens', type: 'phone' }], rows: [
      ['Dariusz Wolny', '1214', 'Fast', 'Own', 'Payment failed', 25, '2026-12-28', '555 0122'],
      ['Kemi Adebayo-Frost', '1208', 'Steady', 'Hire, 54 cm', 'Paid', 25, '2026-12-28', '555 0176'],
      ['Joss Merriweather', '1204', 'With children', 'Own', 'Paid', 25, '2026-12-28', '555 0181'],
      ['Wren Merriweather, 11', '1205', 'With children', 'Own', 'Paid', 0, '2026-12-28', '555 0181'],
      ['Anneke and Ruud Smit', '1187', 'Steady', 'Tandem', 'Paid', 40, '2026-12-27', '555 0107'],
      ['Tobias Engström', '1192', 'Fast', 'Own', 'Paid', 25, '2026-12-27', '555 0154'],
      ['Lucía Ferrer', '', 'Fast', 'Own', 'Form to sign', 25, '2026-12-27', '555 0119'],
      ['Mo Rahmani', '1171', 'Steady', 'Hire, 58 cm', 'Paid', 25, '2026-12-26', '555 0168'],
      ['Pippa Langley-Obi', '1122', 'Steady', 'Own', 'Refunded', 25, '2026-12-21', '555 0140'],
      ['Gethin Rees', '1140', 'Fast', 'Hire, 60 cm', 'Paid', 25, '2026-12-24', '555 0193'],
      ['Saoirse and Finn Daly', '1096', 'With children', 'Tandem', 'Paid', 40, '2026-12-18', '555 0135'],
      ['Hyun-woo Baek', '', 'Fast', 'Own', 'Form to sign', 25, '2026-12-22', '555 0102'],
    ] },
    doc: { title: 'Rider handbook', subtitle: 'The night of Saturday 19 to Sunday 20 June 2027', author: 'Night Loop crew', date: 'First edition, January 2027', summary: 'Collect your number before 23:30, know which wave you are in, and fit a white light in front and a red one behind. The rest of this handbook is for reading in the queue.', points: [{ value: '40 km', label: 'one lap, no short cuts' }, { value: '2,400', label: 'riders in three waves' }, { value: '05:30', label: 'road opens to cars' }], sections: [
      { title: 'Your wave', text: 'It is printed on your number. You may drop back a wave, but not move up.', table: { columns: ['Wave', 'Leaves', 'Pace', 'Riders', 'Last one home'], rows: [['Fast', '00:15', '26 to 32 km/h', '600', '01:50'], ['Steady', '00:35', '18 to 25 km/h', '1,400', '03:10'], ['With children', '00:55', '12 to 16 km/h', '400', '04:40'], ['Total', '', '', '2,400', '']] } },
      { title: 'The night, hour by hour', table: { columns: ['Time', 'What happens'], rows: [['20:00', 'Start tent opens. Collect numbers and hire bikes.'], ['23:30', 'Number desk closes. The ring road is shut to cars.'], ['00:15', 'Fast wave leaves, then one wave every 20 minutes.'], ['01:30', 'Breakfast tent opens. Sunrise is at 04:50.'], ['05:30', 'Barriers lifted. Anyone still riding is brought in by van.']] } },
      { title: 'Lights, layers, soup', text: '- Wear your own helmet. We do not lend them, and nobody rides without one.\n- Put fresh batteries in both lights, and carry a spare tube that fits your wheels.\n- Bring a warm layer for the bridge, where it is about four degrees colder.\n- If you are under 16, stay with the adult who entered with you.\n\n### Four food stops\nLook for a blue arch on the right. The gasworks has water and bananas, the bridge has hot food, the fish market has tea and cake, and the tram depot has water again. Stand your bike in the racks and keep the road clear.\n\n### If you break down\nMove to the kerb, turn your bike upside down and wait. Sweep riders pass every point at least once in ten minutes with tools, a radio and a blanket.', chart: { title: 'How far round each stop is', unit: 'km', items: [{ name: 'Gasworks', value: 9 }, { name: 'The bridge', value: 20 }, { name: 'Fish market', value: 28 }, { name: 'Tram depot', value: 35 }] }, note: 'If someone is hurt, call 112 first and then the crew on 555 0160. Lightning or ice stops the ride: we decide by 21:00 on the night and text every rider.' },
    ], footer: FOOT },
    game: { title: 'Stack the road signs', words: ['Road closed', 'Lights on', 'Keep right', '40 km', 'Soup', 'Noodles', 'Fast wave', 'Tandem', 'Sweep rider', 'The bridge', 'Breakfast', 'Sunrise'] },
    readme: { name: 'Loop map', tagline: 'The route, the food stops and the marshal points, as open files', intro: 'Everything on the printed Night Loop map comes from the files in this folder. Load the route into a bike computer, or correct a marshal point and send the change back.', usage: { text: 'Copy `route.gpx` to your bike computer, or draw the whole map yourself:', lang: 'sh', code: 'python draw_map.py --stops --marshals > map.svg' }, features: [{ title: 'route.gpx', text: 'one lap, a point every 20 metres, measured by bike in October 2026.' }, { title: 'stops.csv', text: 'the four food stops, with their distance and which side of the road they are on.' }, { title: 'marshals.csv', text: 'every junction, and how many people it needs.' }], contributing: 'Ride the bit you want to change first. Then open a pull request with a photo of the junction.', license: 'The data is free to use for any purpose. Please say where it came from.' },
  },

  lagoon: {
    app: { title: 'Bookings for 2027', item: 'booking', fields: [{ name: 'Booked by' }, { name: 'Trip' }, { name: 'Status', type: 'status', options: ['Enquiry', 'Deposit in', 'Deposit overdue', 'Paid'] }, { name: 'People', type: 'number' }, { name: 'Guide call', type: 'date' }, { name: 'Departs', type: 'date' }, { name: 'Experience and food', type: 'long' }], rows: [
      ['Marit Haugland', 'Outer Isles', 'Deposit in', 2, '2027-01-05', '2027-06-14', 'Paddles every week on a lake. Has not done an open crossing.'],
      ['Callum Reddy', 'Skerry Loop', 'Enquiry', 4, '2027-01-06', '2027-05-01', 'Family with two teenagers. All swim. One coeliac.'],
      ['Beatriz Fontana', 'Cape to Cape', 'Deposit overdue', 1, '2026-12-22', '2027-05-24', 'Deposit was due on 13 December. Her card expired, she is sending new details.'],
      ['Jonah and Priti Vale', 'Skerry Loop', 'Deposit in', 2, '2027-01-08', '2027-05-15', 'First trip. Priti gets cold hands, pack the spare pogies.'],
      ['Sunniva Dahl', 'Cape to Cape', 'Deposit in', 2, '2027-01-07', '2027-07-19', 'Both hold a sea award. Asked for the long day 6.'],
      ['Etienne Marchetti', 'Outer Isles', 'Enquiry', 6, '2027-01-11', '2027-08-09', 'Wants a whole boat group. Hold the date until the 15th.'],
      ['Grace Umeh', 'Skerry Loop', 'Paid', 3, '2026-12-17', '2027-04-10', 'No fish. One double kayak, one single.'],
      ['Aled Prosser', 'Outer Isles', 'Paid', 2, '2026-12-16', '2027-05-17', 'Back for a third year. Wants the same guide.'],
      ['Noor van Dijk', 'Skerry Loop', 'Deposit in', 1, '2027-01-12', '2027-06-05', 'Sore shoulder last spring. Talk about distances.'],
      ['Hamish Orr', 'Cape to Cape', 'Enquiry', 2, '2027-01-13', '2027-07-19', 'Rolls in flat water only. Suggest Outer Isles first.'],
      ['Leonie Brandt', 'Skerry Loop', 'Deposit in', 5, '2027-01-14', '2027-06-26', 'Five friends, three vegetarians.'],
    ] },
    doc: { title: 'Outer Isles trip guide', subtitle: 'Five days and two open crossings, Monday 14 to Friday 18 June 2027', author: 'Farshore guides', date: 'January 2027', summary: 'You need to be able to paddle for two hours without landing. If you have done that in wind, this trip is within reach; if you have not, take Skerry Loop first.', points: [{ value: '88 km', label: 'from slipway to slipway' }, { value: '9 km', label: 'longest open crossing, on day 4' }, { value: '$760', label: 'for each person, food included' }], sections: [
      { title: 'What to pack', text: '### You bring\n- Two sets of clothes that dry fast, and one warm set that stays in the bag\n- Shoes you can swim in\n- A sleeping bag, or hire one from us\n- Sun cream, a hat and any medicine, in a small box\n\n### We bring\n- Kayak, paddle, buoyancy aid and spray deck in your size\n- Tents, mats, stove and all the food\n- First aid, flares, radio and a spare paddle for every three boats' },
      { title: 'What it costs', text: 'A deposit of $160 holds one place. The rest is due by 3 May 2027. This example is for two people, with one sleeping bag hired.', table: { columns: ['Item', 'Each', 'For two'], rows: [['Place on the trip', '$760', '$1,520'], ['Sleeping bag hire, one', '$30', '$30'], ['Total', '', '$1,550']] } },
      { title: 'Day by day', text: 'On Tuesday and Thursday we cross open water in a tight group, with a rest every half hour. Gull Sands disappears at high water, so boats and tents go above the line of dry weed. We launch between 07:15 and 07:50. What tires people is time without a beach, more than distance.', chart: { title: 'Longest gap between landings', unit: 'km', items: [{ name: 'Monday', value: 3 }, { name: 'Tuesday', value: 6 }, { name: 'Wednesday', value: 4 }, { name: 'Thursday', value: 9 }, { name: 'Friday', value: 5 }] }, table: { columns: ['Day', 'Route', 'Distance', 'High water'], rows: [['Mon', 'Slipway to Gull Sands', '14 km', '06:35'], ['Tue', 'Gull Sands to Inner Holm', '21 km', '07:20'], ['Wed', 'Round Inner Holm', '12 km', '08:10'], ['Thu', 'Inner Holm to Rowan Bay', '24 km', '09:00'], ['Fri', 'Rowan Bay to the slipway', '17 km', '09:55'], ['Total', '', '88 km', '']] }, note: 'Sample tide times for a made-up coast.' },
    ], footer: FOOT },
    game: { title: 'Stack the kayaks', words: ['Skerry Loop', 'Outer Isles', 'Cape to Cape', 'Dry bag', 'Spray deck', 'Tide table', 'Paddle', 'Stove', 'Sea chart', 'Flask', 'Slipway', 'Seal'] },
    readme: { name: 'Daysheet', tagline: 'One printed page for each day at sea', intro: 'Farshore guides use Daysheet to turn a route and a tide table into a page that fits a deck map case. It also warns when a landing beach will be under water.', install: 'pip install daysheet', requires: 'Python 3.11 or newer', usage: { lang: 'sh', code: 'daysheet outer-isles.yaml --start 2027-06-14 --print' }, features: [{ title: 'Checks each landing', text: 'compares your arrival time with the height of the beach.' }, { title: 'Waterproof type', text: 'large black figures that can be read through a wet case.' }, { title: 'Works without signal', text: 'tide tables are read from a file you download at home.' }], options: [['--pace', '4', 'Kilometres an hour in still water'], ['--margin', '30', 'Minutes to keep before a beach covers'], ['--print', 'off', 'Send the pages straight to the printer']], license: 'MIT' },
  },

  porcelain: {
    app: { title: 'Orders', item: 'order', fields: [{ name: 'Customer' }, { name: 'Piece' }, { name: 'Quantity', type: 'number' }, { name: 'Finish' }, { name: 'Status', type: 'status', options: ['To throw', 'Drying', 'In the kiln', 'Broken in firing', 'Ready to pack', 'Delivered'] }, { name: 'Total', type: 'money' }, { name: 'Promised', type: 'date' }, { name: 'Notes', type: 'long' }], rows: [
      ['Aurélie Fontaine', 'Dinner plate', 6, 'Cobalt rim', 'Broken in firing', 288, '2027-01-08', 'Two of six cracked on 27 December. Throw three more and write to her.'],
      ['Canal Street canteen', 'Deep bowl', 24, 'White', 'In the kiln', 1008, '2027-01-15', 'Second firing starts Wednesday. They collect.'],
      ['Ottilie Brandvold', 'Handleless cup', 4, 'White', 'Ready to pack', 112, '2027-01-06', 'A present. No price on the slip.'],
      ['Samir Haddad', 'Dinner plate', 8, 'White', 'Drying', 384, '2027-01-22', ''],
      ['Kitchen at No. 9', 'Dinner plate', 30, 'Cobalt rim', 'To throw', 1440, '2027-02-05', 'Wants all thirty within 3 mm. Told them hand-thrown means 5.'],
      ['Greta Pohl', 'Deep bowl', 2, 'Cobalt rim', 'Ready to pack', 84, '2027-01-07', 'Visiting the studio on Thursday, will take them home.'],
      ['Isaac Thornbury', 'Handleless cup', 6, 'White', 'Delivered', 168, '2026-12-22', ''],
      ['Mireille Caron', 'Chip repair', 1, 'Cobalt fill', 'In the kiln', 0, '2027-01-15', 'Plate from 2019. No charge.'],
      ['Tea room, Lock House', 'Handleless cup', 20, 'White', 'Drying', 560, '2027-01-29', 'Check the walls with a light before glazing.'],
      ['Dov Rosenthal', 'Dinner plate', 4, 'White', 'Delivered', 192, '2026-12-19', 'Asked about bowls to match in spring.'],
      ['Paloma Reyes', 'Deep bowl', 6, 'White', 'To throw', 252, '2027-02-03', ''],
    ] },
    doc: { title: 'Care guide', subtitle: 'How to use, clean and mend your plates, bowls and cups', author: 'The studio at Orle Court', date: 'Edition 7, January 2027', summary: 'Use it every day and let the dishwasher do the work. Avoid sudden heat, stack plates with a cloth between them, and send us anything that chips.', sections: [
      { title: 'What each piece can take', text: 'The cup has air between its two walls. Heat it quickly and that air has nowhere to go, which is why it stays out of the oven and the microwave.', table: { columns: ['Safe in the', 'Dinner plate', 'Deep bowl', 'Handleless cup'], rows: [['Dishwasher', 'Yes', 'Yes', 'Yes, top rack'], ['Microwave', 'Yes', 'Yes', 'No'], ['Oven', 'To 160 °C', 'To 160 °C', 'No'], ['Freezer', 'No', 'Yes, if empty', 'No']] } },
      { title: 'Marks, chips and cracks', text: 'Most marks come off with something from the kitchen, and the table says what. A thin line that catches a fingernail is a crack: stop using the piece for food and write to us.\n\n### Chips we fill, at no charge\n1. Send a photo to studio@example.com, with a coin beside the chip.\n2. Wrap the piece in a towel and post it to 4 Orle Court, or bring it in between 11am and 6pm, Wednesday to Saturday.\n3. Allow four weeks. The cobalt needs a firing of its own.', table: { columns: ['What you see', 'What it is', 'What to do'], rows: [['Grey lines', 'Metal from knives', 'Baking soda on a damp cloth, small circles'], ['Brown ring in a cup', 'Tea', 'Warm water and a spoon of citric acid, ten minutes'], ['Dull patch', 'Hard water', 'White vinegar, then rinse'], ['Rough foot', 'Unglazed clay', 'Fine wet sandpaper']] } },
      { title: 'Why no two match', text: 'Porcelain shrinks as it dries and again as it is fired. A plate leaves the wheel more than four centimetres wider than the one you eat from, and each takes its own path on the way down. The first firing is at 1,000 °C and the second at 1,280 °C.', chart: { title: 'Width of one dinner plate at each stage', unit: 'cm', items: [{ name: 'On the wheel', value: 31.4 }, { name: 'Dry, after a week', value: 29.8 }, { name: 'First firing', value: 29.5 }, { name: 'Second firing', value: 27 }] }, note: 'Adding to a set? White stays white from one year to the next. Cobalt varies a little, so order rims together.' },
    ], footer: FOOT },
    game: { title: 'Stack the plates', words: ['Dinner plate', 'Deep bowl', 'Cup', 'Cobalt', 'Glaze', 'Kiln', 'Foot ring', 'White rim', 'Slip', 'Wheel', 'Saucer', 'Canal clay'] },
    readme: { name: 'Glaze book', tagline: 'Every glaze we have tried, and what the kiln did to it', intro: 'This is the Maison Orle recipe book, kept as one text file for each glaze. Weights are for a one kilo batch, and failed tests stay in, because they save the next person a firing.', usage: { text: 'Scale a recipe to the bucket you have:', lang: 'sh', code: 'python batch.py recipes/orle-white.txt --kilos 6' }, features: [{ title: 'Recipes', text: 'materials by weight, in the order they go into the water.' }, { title: 'Firing logs', text: 'temperature every ten minutes for each firing since the kiln was rebuilt.' }, { title: 'Test tiles', text: 'one photo of each tile in daylight, named after its recipe.' }], sections: [{ title: 'Safety', text: 'Wear a mask when you weigh dry powder. Cobalt oxide is poisonous until it is fired, so keep it out of the kitchen.' }], license: 'Use the recipes for your own pots. Test them in your own kiln first.' },
  },

  press: {
    app: { title: 'Issues', item: 'issue', fields: [{ name: 'Issue' }, { name: 'Version' }, { name: 'Status', type: 'status', options: ['New', 'Needs a sample file', 'In review', 'Blocked', 'Fixed'] }, { name: 'File type' }, { name: 'Reported by' }, { name: 'Opened', type: 'date' }, { name: 'Replies', type: 'number' }, { name: 'Notes', type: 'long' }], rows: [
      ['Notes lost when a folder is renamed', '2.0.1', 'Blocked', 'Any', 'halftitle', '2026-12-27', 14, 'Data loss, so it goes first. Waiting for a decision on how links are stored.'],
      ['Note drifts after a page is rotated', '2.0.1', 'In review', 'PDF', 'marrowbone', '2026-12-24', 6, 'The anchor keeps the old page box.'],
      ['Search ignores accents in Greek', '2.0.0', 'Needs a sample file', 'EPUB', 'delta-k', '2026-12-17', 3, ''],
      ['Margin too narrow on a small laptop', '2.0.1', 'New', 'Any', 'odile_v', '2026-12-28', 0, 'Screenshot attached. 1280 pixels wide.'],
      ['Footnotes open twice', '1.8.3', 'Fixed', 'EPUB', 'fennelgrower', '2026-12-11', 5, 'In 2.0.1.'],
      ['Copy a note with its page number', '2.0.0', 'New', 'PDF', 'archivecat', '2026-12-09', 9, 'Asked for four times now. Good first change.'],
      ['Two-column papers select across the gap', '2.0.1', 'In review', 'PDF', 'nils-hb', '2026-12-14', 11, ''],
      ['Markdown tables lose their last row', '2.0.0', 'Fixed', 'Markdown', 'quarto_sam', '2026-12-21', 2, 'Test added for a table with no blank line after it.'],
      ['Crash on a 900 MB scan', '2.0.1', 'Needs a sample file', 'PDF', 'mapsroom', '2026-12-20', 4, 'File is private. Asked for one page of it.'],
      ['Dark page setting not remembered', '2.0.1', 'New', 'HTML', 'late.reader', '2026-12-28', 1, ''],
      ['Right-to-left notes sit on the wrong side', '1.8.3', 'In review', 'Any', 'tamar-p', '2026-12-23', 8, 'Works, but the red line still starts from the left.'],
    ] },
    doc: { title: 'User manual', subtitle: 'For Marginalia 2.0 on macOS, Linux and Windows', author: 'The Marginalia maintainers', date: 'Revised January 2027', summary: 'Open a file, select a sentence, press M and type. Your words are saved as you write them, in a folder you can open with any editor.', sections: [
      { title: 'Your first note', text: '1. Install with `brew install marginalia`, or take the installer from the release page.\n2. Drag a file onto the window, or type `marginalia open paper.pdf`.\n3. Select some text and press M. A red line joins the sentence to the margin.\n4. Type. Press Escape when you are done.\n\nThe rest of the keys:', table: { columns: ['Key', 'What it does'], rows: [['`H`', 'Mark the text without a note'], ['`J` and `K`', 'Go to the next or previous note'], ['`/`', 'Search this file'], ['`Shift` `/`', 'Search everything you have read'], ['`E`', 'Open the notes file in your own editor']] }, note: 'Using two computers? Keep the notes folder somewhere they both see, and close Marginalia on one before you open it on the other.' },
      { title: 'Where notes live', text: 'Each thing you read gets one Markdown file, named after it. A note begins with the sentence it belongs to, so the file still makes sense without Marginalia.\n\n```\n~/Marginalia/\n  paper.pdf.md\n  the-long-chapter.epub.md\n  index.db    safe to delete, it is rebuilt\n```\n\n### If a note loses its sentence\nThe text changed too much to be sure where the note belongs, so it waits at the top of the file. Select the right sentence and press M, then R, to join them again.' },
      { title: 'Finding things again', text: 'Search reads your notes and the text around them. Narrow it with a word and a colon. A scan has no text to search until you run it through a text recognition tool.', chart: { title: 'Time to build the search index, by files in the folder', unit: 's', items: [{ name: '50 files', value: 2 }, { name: '200 files', value: 7 }, { name: '1,000 files', value: 33 }, { name: '3,000 files', value: 104 }] }, table: { columns: ['Type this', 'To find'], rows: [['`tide`', 'The word in notes or in the text'], ['`note:tide`', 'Only in what you wrote'], ['`in:paper tide`', 'Only in files with paper in the name'], ['`after:2026-11`', 'Notes written since 1 November 2026']] } },
    ], footer: FOOT },
    game: { title: 'Stack the footnotes', words: ['See also', 'Chapter 4', 'Ibid.', 'Index', 'Errata', 'Underline', 'Dog ear', 'Page 212', 'Appendix', 'Really?', 'Epigraph', 'Look up'] },
  },

  orchard: {
    app: { title: 'Winter jobs', item: 'job', fields: [{ name: 'Job' }, { name: 'Where' }, { name: 'Family' }, { name: 'Trees', type: 'number' }, { name: 'Status', type: 'status', options: ['To do', 'Started', 'Blocked', 'Done'] }, { name: 'Do by', type: 'date' }, { name: 'Needs two people', type: 'check' }, { name: 'Notes', type: 'long' }], rows: [
      ['Mend the river fence', 'Low field', 'Pryce', '', 'Blocked', '2027-01-02', true, 'Under water since the 20th. Deer are already in, so this comes first when it drops.'],
      ['Prune the old Bramleys', 'Rows 1 to 4, planted 1961', 'Hallam', 38, 'Started', '2027-01-16', true, 'Tall ladder. Take out one big limb a tree and no more.'],
      ['Prune the plums', 'South bank', 'Adeyemi', '', 'To do', '2027-07-10', false, 'Not in winter: silver leaf gets in. Moved to July.'],
      ['Cut graft wood', 'Museum rows', 'Marchwood', 46, 'To do', '2027-01-20', false, 'One bundle from each kind. Label as you cut.'],
      ['Stake the new pears', 'Behind the barn', 'Pryce', 60, 'Done', '2026-12-19', true, ''],
      ['Mulch the damsons', 'Hedge line', 'Hallam', 45, 'Started', '2027-01-09', false, 'Two trailer loads left by the gate.'],
      ['Check rabbit guards', 'Rows 12 to 20', 'Adeyemi', 210, 'To do', '2027-01-05', false, 'Before the frost forecast for the 6th.'],
      ['Order juice bottles', 'Press room', 'Marchwood', '', 'Done', '2026-12-22', false, '1,200, same as last year.'],
      ['Clear canker', 'Row 7', 'Hallam', 24, 'To do', '2027-01-23', false, 'Burn the cuttings the same day. Clean the saw between trees.'],
      ['Lift the bee boxes', 'Top hedge', 'Pryce', '', 'Done', '2026-12-28', true, 'Nine hives, all heavy enough.'],
      ['Plant the gaps', 'Rows 9 and 10', 'Adeyemi', 17, 'To do', '2027-01-30', true, 'Trees arrive on the 27th. Soak the roots overnight.'],
      ['Mend picking crates', 'Barn', 'Marchwood', '', 'Started', '2027-02-06', false, '64 done of 110.'],
    ] },
    doc: { title: 'Season plan and price list', subtitle: 'What we expect to pick in 2027, and what it will cost at the stall', author: 'The Hallam, Pryce, Adeyemi and Marchwood families', date: 'January 2027', summary: 'September is the month to visit and October is the month to fill the larder. If you want damsons or Discovery apples, tell us early, because each lasts about two weeks.', points: [{ value: '13.9 tonnes', label: 'what we hope to pick' }, { value: '46', label: 'kinds of apple' }, { value: '12', label: 'open Sundays at the farm' }], sections: [
      { title: 'What is ripe when', text: 'Dates move by ten days either way. A cold April pushes everything back.', table: { columns: ['Month', 'On the stall', 'Good to know'], rows: [['January to May', 'Juice, jam, honey, the last keeping apples', 'Stall every Saturday, smaller table'], ['June', 'Strawberries, gooseberries', 'Go by ten, they sell first'], ['July', 'Cherries, raspberries, early plums', 'Children can fill a basket free'], ['August', 'Discovery apples, Victoria plums', 'Plums do not keep, buy for three days'], ['September', 'Pears, damsons, 20 kinds of apple', 'Jam sugar at the stall'], ['October', 'Keeping apples, quince', 'Wrapped in paper they last to March'], ['November to December', 'Bramleys, pear juice, gift crates', 'Order gift crates by 9 December']] }, note: 'The farm is open from nine on the first Sunday of each month. The next three are 3 January, 7 February and 7 March. In winter there is grafting to watch, and soup in the barn.' },
      { title: 'How much, and when', text: 'Picking is uneven. September and October bring in three kilos of every five, so a box is easy to fill in autumn and harder in June.', chart: { title: 'Fruit we expect to pick, 13,900 kg in all', unit: 'kg', items: [{ name: 'June', value: 700 }, { name: 'July', value: 1300 }, { name: 'August', value: 2600 }, { name: 'September', value: 4700 }, { name: 'October', value: 3800 }, { name: 'November', value: 800 }] } },
      { title: 'Prices at the stall', text: 'These hold from the first pick to the last. Seconds, which are bruised or oddly shaped, are half price after eleven.', table: { columns: ['What', 'Sold by', 'Price'], rows: [['Victoria plums', 'Kilo', '£3.20'], ['Discovery apples', 'Kilo', '£2.40'], ['Damson jam', 'Jar, 340 g', '£4.50'], ['Cloudy pear juice', 'Bottle, 750 ml', '£3.80'], ['Hedge honey', 'Jar, 340 g', '£7.00'], ['Mixed box', 'Box for four', '£14.00']] }, note: 'The mixed box on the last Saturday of August held £17.90 of fruit, jam and juice. With last week\'s crate handed back it cost £12.00.' },
    ], footer: FOOT },
    game: { title: 'Stack the crates', words: ['Victoria plums', 'Discovery', 'Damson jam', 'Pear juice', 'Hedge honey', 'Quince', 'Bramley', 'Windfalls', 'Wonky ones', 'Mill Square', 'Ladder', 'Noon'] },
  },

  velvet: {
    app: { title: 'Works in the show', item: 'work', unit: '€', fields: [{ name: 'Work' }, { name: 'Print size' }, { name: 'Room' }, { name: 'Status', type: 'status', options: ['On the wall', 'Reserved', 'Broken glass', 'Sold'] }, { name: 'Price', type: 'money' }, { name: 'Next check', type: 'date' }, { name: 'Buyer or enquiry', type: 'long' }], rows: [
      ['Row F, Tallinn', '60 by 80 cm', 'One', 'Reserved', 2400, '2027-01-09', 'Held for M. Verhaegen until 16 January. She is measuring the wall.'],
      ['Two music stands', '30 by 40 cm', 'Three', 'Broken glass', 980, '2027-01-05', 'Cracked at the lower left. Print is unharmed. Framer comes on the 5th, before opening.'],
      ['Safety curtain, Porto', '120 by 150 cm', 'Two', 'On the wall', 5800, '2027-01-09', 'Two enquiries, both about how it gets up a staircase.'],
      ['The prompter\'s chair', '40 by 50 cm', 'One', 'Reserved', 1650, '2027-01-06', 'For a private buyer in Ghent. Waiting for the transfer.'],
      ['Gods', '60 by 80 cm', 'Two', 'On the wall', 2400, '2027-01-06', ''],
      ['After the tuner left', '60 by 80 cm', 'Three', 'Sold', 2400, '2027-01-06', 'Sold on the opening night. Red dot fell off, put it back.'],
      ['House lights, half', '60 by 80 cm', 'Two', 'On the wall', 2400, '2027-01-06', ''],
      ['Cloakroom, number 88', '30 by 40 cm', 'One', 'Reserved', 980, '2027-01-02', 'Held for a visitor since 23 December. No answer yet, ring again.'],
      ['Organ loft, Uppsala', '120 by 150 cm', 'Two', 'On the wall', 5800, '2027-01-09', 'Lamp above it flickers.'],
      ['Seat plan under glass', '40 by 50 cm', 'Three', 'On the wall', 1650, '2027-01-06', ''],
      ['Stage door, rain', '40 by 50 cm', 'One', 'Sold', 1650, '2027-01-06', 'Same buyer as After the tuner left. One delivery, after the show.'],
    ] },
    doc: { title: 'Rooms that hold their breath', subtitle: 'Catalogue of the exhibition, open until 9 March 2027', author: 'Osei Lindqvist, 7 Rue du Miroir, Brussels', date: 'Second printing, January 2027', summary: 'Every hall in these photographs was in use that week. They were made in the hour after the audience left and before the cleaners came, with the light that happened to be on.', points: [{ value: '40', label: 'photographs, one print of each' }, { value: '17', label: 'halls in eleven countries' }, { value: '3', label: 'rooms, best seen in order' }], sections: [
      { title: 'The three rooms', text: '### One: front of house\nTwelve small and middle-sized prints of coats, ticket desks and first rows. Exposures ran to eight minutes, so a person who walked through does not appear.\n\n### Two: the auditorium\nEighteen works, among them the two largest. Stand at the bench first. From there the upper balconies in Gods meet the ceiling of the room you are in.\n\n### Three: backstage\nTen prints of what the audience never sees: ropes, a kettle, a piano with its lid up. After the tuner left was made on the night before that hall closed for repair.', chart: { title: 'The 40 photographs, by the year they were taken', items: [{ name: '2022', value: 6 }, { name: '2023', value: 9 }, { name: '2024', value: 14 }, { name: '2025', value: 11 }] } },
      { title: 'Selected works', text: 'All are silver prints, framed in oak. Prices include the frame.', table: { columns: ['Work', 'Year', 'Print size', 'Room', 'Price'], rows: [['The prompter\'s chair', '2023', '40 by 50 cm', 'One', '€1,650'], ['Row F, Tallinn', '2024', '60 by 80 cm', 'One', '€2,400'], ['Cloakroom, number 88', '2022', '30 by 40 cm', 'One', '€980'], ['Safety curtain, Porto', '2025', '120 by 150 cm', 'Two', '€5,800'], ['Gods', '2025', '60 by 80 cm', 'Two', '€2,400'], ['House lights, half', '2023', '60 by 80 cm', 'Two', '€2,400'], ['Two music stands', '2022', '30 by 40 cm', 'Three', '€980'], ['After the tuner left', '2024', '60 by 80 cm', 'Three', 'Sold']] } },
      { title: 'Taking one home', text: 'A quarter of the price holds a work. It leaves the wall after 9 March, and we hang it ourselves within 50 km of the gallery. Here is what Row F, Tallinn would cost, delivered in the city.', table: { columns: ['Item', 'Amount'], rows: [['Print, framed', '€2,400'], ['Delivery and hanging', '€90'], ['Total', '€2,490'], ['To pay now, a quarter of the print', '€600']] }, note: 'Open Wednesday to Friday from 17:00 to 22:00 and Saturday from 14:00 to 22:00.' },
    ], footer: FOOT },
    game: { title: 'Stack the frames', words: ['Row F', 'Safety curtain', 'Prompter', 'The gods', 'Two stands', 'Stalls', 'Interval', 'Encore', 'Darkroom', 'Lamplight', 'Box 5', 'Foyer'] },
  },
};

// ---- spreadsheets ----
// use is what the dashboard is sent. rows(r) writes the file from a seeded random r(), so it is the same every time.
const two = (n) => String(n).padStart(2, '0'), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), iso = (t) => new Date(t).toISOString().slice(0, 10), DAY = 864e5;
const every = (from, to, step = 1) => { const out = []; for (let t = Date.parse(from); t <= Date.parse(to); t += step * DAY) out.push(iso(t)); return out; };
const weekday = (d) => new Date(d).getUTCDay(), NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const DATA = {
  // One row for each invoice. Work builds through the year and stops for two weeks in August.
  alloy: { use: { csv: 'invoices.csv', date: 'sent', value: 'amount', group: 'job', unit: '$', label: 'invoiced' }, seed: 12, head: ['number', 'sent', 'job', 'hours', 'amount'], rows(r) {
    const jobs = [['Rewiring', 21, 0.3], ['Lighting', 7, 0.26], ['Surveys', 12, 0.18], ['Call-outs', 2, 0.26]]; let no = 1016;
    return [5, 6, 7, 7, 8, 9, 9, 4, 10, 11, 12, 12].flatMap((n, m) => range(0, n - 1).map((i) => { let x = r(), j = 0; while (j < 3 && (x -= jobs[j][2]) > 0) j++; const h = Math.max(1, Math.round(jobs[j][1] * (0.6 + r() * 0.9) * 2) / 2); return [no++, `2026-${two(m + 1)}-${two(Math.min(28, 2 + Math.round((i + r() * 0.6) * 27 / n)))}`, jobs[j][0], h, Math.round(h * (m < 6 ? 76 : 82) / 5) * 5]; }));
  } },
  // One row for each evening. A quiet summer, a busy autumn, and Mondays that grow all year.
  oxblood: { use: { csv: 'covers.csv', date: 'date', value: 'covers', group: 'weekday', label: 'covers', title: 'October was the busiest month, up by half on January', text: 'Mondays have more than doubled since corkage became free in February.' }, seed: 31, head: ['date', 'weekday', 'at_tables', 'at_the_counter', 'covers'], rows(r) {
    const fill = [0, 0.42, 0.58, 0.72, 0.86, 0.98, 1], season = [0.8, 0.84, 0.9, 0.94, 0.96, 0.86, 0.74, 0.7, 0.92, 0.98, 1.02, 1.3];
    return every('2026-01-05', '2026-12-28').filter((d) => weekday(d) && !/-12-2[456]/.test(d)).map((d) => { const w = weekday(d), m = +d.slice(5, 7) - 1, k = (fill[w] + (w === 1 ? Math.min(0.36, m * 0.045) : 0)) * season[m], t = Math.min(13, Math.round(13 * k * (0.86 + r() * 0.28))), c = Math.min(16, Math.round(12 * k * (0.6 + r() * 0.7))); return [d, NAMES[w], t, c, t + c]; });
  } },
  // One row for each wave and day since entries opened. A rush, a long tail, and a lift after Christmas.
  signal: { use: { csv: 'entries.csv', date: 'day', value: 'riders', group: 'wave', label: 'riders entered', title: 'More than half of the riders entered in the first ten days' }, seed: 5, head: ['day', 'wave', 'riders'], rows(r) {
    return every('2026-11-16', '2026-12-28').flatMap((d, i) => [['Fast', 0.3], ['Steady', 0.5], ['With children', 0.2]].map(([w, k]) => [d, w, Math.round(k * (138 * Math.exp(-i / 5.2) + 9 + (i > 39 ? 17 : 0) + ([0, 6].includes(weekday(d)) ? 6 : 0)) * (0.75 + r() * 0.5))]));
  } },
  // One row for each departure, April to October. Six places in each, and a summer that sells out.
  lagoon: { use: { csv: 'departures.csv', date: 'departs', value: 'sold', group: 'trip', label: 'places sold', title: 'July and August sold more than half of the season', note: 'Departures from April to October 2026' }, seed: 8, head: ['departs', 'trip', 'guide', 'places', 'sold'], rows(r) {
    const full = { '04': 0.45, '05': 0.68, '06': 0.86, '07': 1, '08': 1.04, '09': 0.74, 10: 0.48 }, guides = ['Eilidh', 'Tom', 'Runa', 'Marek'], trip = (name, k, days) => days.map((d) => [d, name, guides[Math.floor(r() * 4)], 6, Math.max(1, Math.min(6, Math.round(6 * k * full[d.slice(5, 7)] * (0.84 + r() * 0.34))))]);
    return [...trip('Skerry Loop', 1, [...every('2026-04-04', '2026-10-24', 7), ...every('2026-07-01', '2026-08-26', 7)]), ...trip('Outer Isles', 0.94, [...every('2026-05-04', '2026-09-21', 14), ...every('2026-07-06', '2026-08-17', 14)]), ...trip('Cape to Cape', 0.8, ['2026-05-25', '2026-06-22', '2026-07-20', '2026-08-10', '2026-08-31'])].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  } },
  // One row for each piece and month, over 14 months. No March: the kiln was rebuilt, and fewer pieces crack since.
  porcelain: { use: { csv: 'firings.csv', date: 'month', value: 'sold', group: 'piece', label: 'pieces sold', text: 'Nothing was fired or sold in March 2026, while the kiln was rebuilt.' }, seed: 3, head: ['month', 'piece', 'fired', 'cracked', 'sold'], rows(r) {
    const months = [...range(11, 12).map((m) => `2025-${m}`), ...range(1, 12).map((m) => `2026-${two(m)}`)], demand = [1.15, 1.6, 0.55, 0.62, 0, 0.7, 0.84, 1, 0.9, 0.72, 0.98, 1.12, 1.42, 1.95];
    return months.flatMap((d, i) => (demand[i] ? [['Dinner plate', 82], ['Deep bowl', 58], ['Handleless cup', 104]].map(([p, n]) => { const sold = Math.round(n * demand[i] * (0.9 + r() * 0.2)), lost = Math.round(sold * (i < 4 ? 0.13 : 0.05) * (0.7 + r() * 0.6)); return [d, p, sold + lost + Math.round(r() * 9), lost, sold]; }) : []));
  } },
  // One row for each version, system and month. Old versions fade as 2.0 arrives in September.
  press: { use: { csv: 'downloads.csv', date: 'month', value: 'downloads', group: 'version', label: 'downloads', title: 'Version 2.0 passed every older one in its first month' }, seed: 21, head: ['month', 'version', 'system', 'downloads'], rows(r) {
    const out = [['1.6', 1], ['1.7', 4], ['1.8', 6], ['2.0', 9]];
    return range(3, 12).flatMap((m) => out.filter(([, at]) => at <= m).flatMap(([v, at]) => { const newer = out.filter(([, x]) => x > at && x <= m), age = newer.length ? m - newer[0][1] : 0, n = newer.length ? (1500 + m * 60) * 0.42 ** (age + 1) + 40 : 1500 + m * 90 + (v === '2.0' ? 2600 - (m - at) * 380 : m === at ? 700 : 0); return [['macOS', 0.46], ['Linux', 0.34], ['Windows', 0.2]].map(([s, k]) => [`2026-${two(m)}`, v, s, Math.round(n * k * (0.9 + r() * 0.2))]); }));
  } },
  // One row for each round and Saturday, nine weeks. The fruit runs down, then the gift crates go out.
  orchard: { use: { csv: 'boxes.csv', date: 'saturday', value: 'boxes', group: 'round', label: 'boxes', title: 'Gift crates made 19 December the best Saturday of the autumn' }, seed: 17, head: ['saturday', 'round', 'boxes', 'crates_back'], rows(r) {
    const week = [0.98, 0.94, 0.86, 0.8, 0.7, 0.64, 0.72, 1, 1.35];
    return every('2026-10-24', '2026-12-19', 7).flatMap((d, i) => [['Mill Square stall', 62], ['Lower Weir', 24], ['Stony Ferry', 18], ['Farm gate', 15]].map(([n, k]) => { const b = Math.round(k * week[i] * (0.9 + r() * 0.2)); return [d, n, b, Math.round(b * (0.55 + r() * 0.3))]; }));
  } },
  // One row for each entry hour and open day, twelve tickets at most. The gallery is shut from Sunday to Tuesday.
  velvet: { use: { csv: 'tickets.csv', date: 'day', value: 'tickets', group: 'entry_hour', label: 'tickets', title: 'The 19:00 entry sold the most tickets' }, seed: 29, head: ['day', 'entry_hour', 'tickets'], rows(r) {
    const pull = { 14: 0.5, 15: 0.62, 16: 0.7, 17: 0.66, 18: 0.86, 19: 1.02, 20: 0.88, 21: 0.52 };
    return every('2026-11-13', '2026-12-23').filter((d) => weekday(d) > 2).flatMap((d, i) => range(weekday(d) === 6 ? 14 : 17, 21).map((h) => [d, h + ':00', Math.max(0, Math.min(12, Math.round(12 * pull[h] * (weekday(d) > 4 ? 1.1 : 0.85) * (0.74 + 0.4 * Math.abs(i - 12) / 12) * (0.88 + r() * 0.24))))]));
  } },
};
