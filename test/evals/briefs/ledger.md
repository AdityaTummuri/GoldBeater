Make two things for a piece of software. They should look like one brand, work on a phone, and look like expensive studio work, not like AI made it.

1. Its website: index.html
2. The README for its open-source command line tool: README.md

About the software
- Tallybeam matches bank payments to the invoices they pay, for small firms and their bookkeepers.
- It reads CSV, OFX and MT940 files that you download from your bank.
- It runs on your own computer. Bank files are never uploaded.
- It suggests a match and gives the reason, such as same amount or same reference. A person accepts or rejects each one.
- One payment can be split across several invoices.
- It exports to CSV and to Xero.

Plans for the desktop app
- Solo: free, 50 invoices a month, 1 person
- Studio: $19 a month, 500 invoices a month, 3 people
- Firm: $49 a month, no invoice limit, 10 people
- Plans can be changed or cancelled at any time. Questions are answered by email within one working day.

The command line tool
- Called tallybeam. MIT licence. Needs Node 20 or later.
- Install: npm install -g tallybeam
- tallybeam match bank.csv invoices.csv: suggests matches
- tallybeam review: accept or reject each suggestion
- tallybeam export --to xero: writes the accepted matches
- It exits with code 2 if any payment is left unmatched, so it can be used in a script.
- Settings live in tallybeam.json. The setting "tolerance" is how far apart two amounts may be and still match. The default is 0.
