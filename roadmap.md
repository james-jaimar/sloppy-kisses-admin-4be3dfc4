## Invoice service filter (22 Dec 2026)
- [x] Add invoice type alongside month and status; use booking and invoice-line services plus monthly daycare evidence without changing billing.
- [x] Check daycare + overdue, mobile line-only invoices, reset and reload in Chromium with controlled sample data; 17 focused tests passed.
- [x] Final preview validation passed; saved the invoice-filter change. Live staff-session check unavailable on this external backend.

## Daycare payment traffic lights (21 Dec 2026)
- [x] Show monthly daycare invoice status only on daily board cards, list view and both enrolment views; older overdue daycare balances remain red.
- [x] Link invoice details and offer the existing take-payment flow without blocking attendance or including other services in status decisions; fixed single-invoice payment-form flicker during background refreshes.
- [x] Thirty-six focused tests passed; real Chromium sample-data checks covered board, list, both enrolment views, phone layout and the payment form with no writes or browser errors. Preview build OK.
- [ ] Signed-in staff walkthrough remains unavailable because the external user-managed Supabase cannot mint a staff session; screen checks used controlled sample data.

## Bird Hotel (18 Dec 2026)
- [x] Enable bird/Other rate cards and species-specific room allocation; add Bird Hotel at R120/night.
- [x] Update staff booking, quotes, signed-in portal and editable resource species settings; dog-only extras exclude birds.
- [x] 34 focused tests passed; Chromium checked the real accommodation/room/resource controls using seeded query data. Live pricing checks confirm R360 for three nights, R720 for two birds, five bird spaces, and rejection of dog rates. Occupied-room species changes are blocked and tested without retained writes. Preview build OK.
- [x] Independent review: occupied-room protection added; fresh-database configuration finding does not apply to this connected external database (resource and rate explicitly configured and read back). Migration history is platform-managed.
- [ ] Signed-in staff/portal end-to-end booking and Settings save await a staff session; external Supabase cannot mint a sandbox login. Anonymous public bird booking is not included.

## Cut-and-stack grooming cards and mobile vans (18 Dec 2026)
- [x] Impose job cards down the left-hand page stack, then down the right; grooming daily lists also follow family waiting-number order.
- [x] Add the same job cards per mobile van, in route-stop order with saved grooming instructions and pet defaults.
- [x] All 19 focused tests passed; Chromium downloaded parlour and two separate van PDFs from actual controls with seeded test data. PDF text positions confirm left 1/2/3, right 4/5/blank; van layout visually checked. Preview build OK.
- [ ] Physical cut/stack printing and signed-in staff Daily Lists walkthrough require the team’s printer and staff session.

## Grooming save returns immediately after persistence (14 Dec 2026)
- [x] Close the grooming booking flow after appointments and details persist; confirmation and invoice PDF/email delivery continue without blocking staff.
- [x] Retain one combined confirmation, per-visit dispatch, opt-out handling and notification-event retry history.
- [x] Three focused tests passed for non-blocking return, grouped multi-booking dispatch and continued delivery after an email failure; preview build OK.
- [ ] Signed-in staff save/email walkthrough remains unavailable; no customer email was sent during verification.

## Duplicate mobile invoice emails (14 Dec 2026)
- [x] Remove the booking form's direct invoice send; dispatch each booking through the existing notification pipeline while retaining one combined confirmation and prompt per-visit invoice delivery.
- [x] Add a shared 15-minute initial-invoice guard across direct sends and notification sends, matched by tenant, invoice and case-insensitive recipient; reminders, receipts and other recipients remain unaffected.
- [x] Four duplicate-guard tests plus six existing attachment tests passed; both email functions deployed and non-sending health checks returned their expected validation responses. Preview build OK.
- [ ] Signed-in staff booking/save/email walkthrough remains unavailable on the external sign-in service; no customer email was sent during verification.

## Multi-invoice bank payments (14 Dec 2026)
- [x] Add an atomic, permission-checked Bank Recon split-payment action with exact-total, customer, balance and duplicate-invoice safeguards.
- [x] Add customer search, oldest-first auto-fill, editable allocations and a visible split audit trail to Bank Recon.
- [x] Settle Tyrell Tintinger's remaining R555 on INV-70140 and reconcile both R1,665 statement lines without duplicating October/November Xero receipts; readback confirms all three invoices paid, one new payment and a successful Xero payment create.
- [x] All 31 reconciliation tests and rollback database checks passed for totals, balances, audit, retries, duplicates, overpayment and permissions; real Chromium auto-fill/submit/success checks passed with no page errors, no test records retained and no customer email sent by the historical correction.
- [ ] Signed-in Bank Recon split walkthrough remains unavailable on the external sign-in service; actual component and database paths checked independently.

## Mobile booking address visibility (12 Dec 2026)
- [x] Show the booking's saved service suburb on assigned and unassigned mobile-van cards, with the customer profile suburb only as fallback.
- [x] Add a service-address card to mobile grooming and transport booking details with access notes, Google Maps navigation and the existing change-address dialog.
- [x] Four focused tests passed; the real address card rendered in Chromium with no runtime errors and was visually checked. Live signed-in booking/board walkthrough remains unavailable on the user-managed backend.

## Grooming card family packing (12 Dec 2026)
- [x] Order cards by persisted family waiting number, retaining family groups and continuous left/right packing across sheets.
- [x] Thirteen focused tests passed; actual Chromium download and both PDF sheets visually checked for a three-dog family followed by a single dog. No runtime errors.
- [ ] Signed-in Daily Lists walkthrough requires a staff session on the external sign-in service; generator and download checked independently.

## Invoice email attachments (11 Dec 2026)
- [x] Require validated PDFs on automatic invoice-issued/reminder/paid emails and POS receipts; generation failures stop delivery. Six edge-function tests passed; dispatcher deployed live.
- [x] Reviewed 10–11 December SAST sent emails; queued 17 outstanding invoices without PDFs, excluding paid invoices and already-corrected sends. Invoice and payment values unchanged.
- [x] All 17 corrected emails sent successfully; every delivery log records its named invoice PDF, including INV-70534. Preview build OK.

## Two-up grooming job cards (11 Dec 2026)
- [x] Add a Daily Lists → Grooming action that generates one black-and-white A5 job card per dog, two cards per landscape A4 page.
- [x] Pre-fill owner/SK/pet/visit details, saved visit instructions or pet defaults, all current catalogue options and medical alerts; leave unselected choices open with double-space separation and add a blank card on an odd final page.
- [x] Five focused tests plus eight related grooming print/numbering tests passed; preview build OK. Full three-dog sample visually checked at two landscape A4 pages with a blank fourth card; real Chromium download produced a valid PDF with no console errors.
- [ ] Signed-in Daily Lists button walkthrough: external unmanaged Supabase cannot provide a staff session; the actual generator/download path was exercised independently.

## New Booking hotel quote additions (10 Dec 2026)
- [x] Show configured collection/drop-off prices in the stay preview.
- [x] Add catalog shop items with quantities to new-booking quotes.
- [x] Edit shop items on unaccepted hotel quotes from booking review.
- [x] Seven pricing tests and rollback-only saving/access/protection checks passed; build OK.
- [ ] Signed-in staff screen walkthrough: unavailable for this external sign-in setup.

# Roadmap — Charlotte's grooming snags (25 Oct 2026)

## Customer picker search — 10 Dec 2026
- [x] Add partial-match indexes across all six existing customer search fields, preserving access rules.
- [x] Replace booking picker directory reads with a cached, cancellable lightweight read; no pet counts or exact totals, no closed-picker requests.
- [x] Four focused tests passed; live plan uses the new index (101 shared buffers versus 359 before); repeat query 0.612 ms, initial post-index query 35 ms versus 27.589 ms baseline. No end-user latency claim; preview build OK.
- [ ] Staff booking search walkthrough: external Supabase cannot provide a staff session; Amplify deployment required for the updated picker.

## Forward invoice and comms catch-up — 9 Dec 2026
- [x] Correct forward mobile invoice deadlines, issue Zane's draft and queue nine unsent invoice emails.
- [x] Queue eight unsent hotel invoices and four pre-arrival balance requests; 5 payment-rule tests passed.
- [x] Restore the daily reminder job; issued invoices are included and blocked sends are no longer counted as delivered.
- [ ] Delivery confirmation: queued emails wait for quiet hours to end at 07:00 SAST.
- [ ] Missing emails: Jade Rudd, Mushroom Productions, Travis Hooker and Zane Pelzer; Karishma Ramsoomar Jogi's reminders are paused.

## Team updates — 9 Dec 2026 (sequential slices)
- [x] 1. Hotel online acceptance auto-invoices with deposit and emails; balance email before stay
- [x] 2. Xero payment mapping lists BANK accounts (by AccountID when no code)
- [x] 3. Shop/stock items on hotel quotes
- [x] 4. Mobile grooming invoice issued immediately, due day before; full prepayment wording
- [x] 5. Quotes list search
- [x] 6. Pickup/drop-off on hotel quotes (fix QU-4964)
- [ ] QU-4964 itself is expired (stay 11 Dec); its separate R0 trip invoices INV-70518/70519 left as-is
- [ ] Existing scheduled mobile drafts (e.g. BK00475) still release on the day; not re-issued
- [ ] Re-select Xero payment accounts from the new bank-only list

## Xero auto-push repair (9 Dec 2026)
- [x] Correct draft/accepted quote transitions; seven edge tests passed and xero-sync deployed.
- [x] QU-4889/QU-4950 match accepted Xero quotes; repaired scheduled worker completed both retries with fresh success logs.
- [x] Investigated INV-70226: app total R1,541.25 with 25% discount; Xero total R2,055 with R1,541.25 already paid/R513.75 owing. Current export includes the discount, but historical logs cannot establish when/who changed it. Invoice and failed retry retained, not misclassified as redundant.
- [ ] INV-70226 reconciliation awaits agreement on the accounting correction; no invoice, credit or payment changed.

## Manual invoice line controls (9 Dec 2026)
- [x] Full-width readable fields, working increment/decrement controls, and Enter submission through the existing save.
- [x] Seven invoice interaction tests passed; real editor browser checks passed for plus/minus, ArrowUp, decimal typing and Enter submission at desktop/phone sizes; preview build OK.
- [ ] Signed-in invoice persistence check: external Supabase cannot mint a staff session; no real invoice was changed.

## Daily grooming families (9 Dec 2026)
- [x] Share family-first ordering and consecutive dog numbers across the diary, coloured intake list and master daily sheet/PDF; group by customer ID, retain each scheduled time/station and show family indicators.
- [x] Four focused grouping/numbering tests passed; preview build OK and diff checks clean. Appointment times and stations are unchanged.
- [ ] Signed-in daily-sheet/PDF walkthrough: external user-managed Supabase cannot mint a staff session.

## Ready-to-invoice cleanup (5 Dec 2026)
- [x] Cancelled Bernice Liguori's BK00005 with no fee, credit note or customer email; Xero INV-62930 remains voided and unchanged.
- [x] Linked Jan Beukes's BK00081 to paid Xero INV-68298 with its four original lines and R2,635 historical receipt; original Xero IDs retained and no payment/invoice queued back.
- [x] Readback confirms R2,635 paid/R0 balance and both stays excluded from ready-to-invoice; Bernice's cancellation event is explicitly skipped.

## Accepted hotel quotes — invoice handoff (4 Dec 2026)
- [x] Shared accepted-without-issued-invoice alert on pipeline and occupancy; invoice badges and ready-to-invoice filter.
- [x] Configurable staff acceptance email through existing Comms, without customer copies or duplicate acceptance alerts.
- [x] Seven handoff tests passed; staff emails go to Keri. [ ] Signed-in walkthrough unavailable on external Supabase; Amplify must deploy screens.

## Monthly daycare free grooms during hotel stays (3 Dec 2026)
- [x] Recognise the existing per-pet monthly plan allowance in hotel groom requests; reserve once across standalone and hotel grooms, and release cancelled requests.
- [x] Staff can use or save the allowance and select its groom date/month; package only is complimentary, extras remain chargeable, issued invoices unchanged. Existing Daycare Plans settings retain the configurable monthly entitlement.
- [x] Rollback-only database regression passed for R0 packages, paid extras, shared allowance, second claim prevention, separate months, cancellation, scheduling and combined invoicing/issued protection; four existing frontend tests and preview build passed. No test records retained; no new security warnings (195 pre-existing advisories remain).
- [ ] Signed-in staff save/readback unavailable: external Supabase cannot mint a staff session; browser reaches login without runtime errors. Amplify must deploy the updated screens.

## Duplicate hotel quotes on acceptance (2 Dec 2026)
- [x] Reproduced duplicate creation during staff confirmation, not acceptance; shared review now reuses its current quote for prepare/approve/confirm and retains it through review-note saves.
- [x] Hotel/public acceptance, dog/cat standalone/linked identity and combined-groom rollback regressions passed; 15 frontend tests passed and preview build OK. Staff/portal lists show one matching confirmed quote per historical pair; all records/direct links, invoices and payments preserved.
- [ ] Signed-in staff/portal walkthrough unavailable: external Supabase cannot mint a session. Amplify deployment required for list presentation changes; database fix is live.

## Local payment status and Xero (2 Dec 2026)
- [x] Stop already-synced invoice status-only changes from requeueing; preserve first exports and total changes, payment-sync disabled and independent bank reconciliation.
- [x] Retire only linked invoice retries with the observed Xero payment-allocation error; retain original errors and skipped history.
- [x] Live rollback regressions passed for five linked status changes and unsynced exports; three payment-policy tests passed. INV-70221 retains R5,290 paid/R0 balance, 13 retries retired with errors preserved; payment sync remains off. Staff UI walkthrough unavailable on external Supabase.

## Multiple hotel grooms + diary colour coding (2 Dec 2026)
- [x] A dog can have several grooms per hotel stay ("Add groom" again); each has its own Schedule; form resyncs never cancel staff-added extras. Stay discount applies to every groom (James confirmed).
- [x] Grooming diary: hotel (turquoise) and daycare (green) cards tinted in lanes and unassigned strip, with a key; hotel/daycare dogs lead the unassigned strip.
- [ ] Signed-in staff walkthrough: unavailable on the user-managed Supabase.

## One customer-facing grooming visit (1 Dec 2026)
- [x] Show one arrival/drop-off and estimated finish per grouped visit in confirmations, portal and invoice/PDF summaries; retain per-dog details and per-visit invoices. Repeat dates, vans, addresses and unrelated owners stay separate.
- [x] Preserve parallel-first parlour allocation and sequential mobile allocation; show the actual visit window in staff preview.
- [x] All 19 visit/scheduling/duration regressions passed; four email/PDF functions deployed. Real INV-70141 public page and downloaded PDF show arrival 10:00, estimated finish about 11:50 and three pets; desktop/phone display has no overflow or runtime errors. No customer test messages or financial writes.
- [ ] Staff booking save/reopen and signed-in portal walkthrough: unavailable because the external user-managed Supabase cannot supply a staff/customer session. Email rendering changes deployed but no real message sent solely for testing.

## Hotel grooms throughout the stay (1 Dec 2026)
- [x] New staff hotel groom requests span arrival to departure; scheduling uses the parent stay dates (server and dialog), with the configured stay grooming discount on any day of the stay.
- [x] 4 date tests, rollback-only BK00463 scheduling on 2 Jan (linked to stay, no separate invoice) and build passed.
- [x] BK00463: Dolce's groom request remains cancelled, as James instructed.

## Repeat booking invoicing (30 Nov 2026)
- [x] One invoice per visit; first visit invoiced as normal, later visits held as internal drafts (never auto-released or emailed). Rollback-only database check confirmed issued/held.
- [x] "Upcoming repeat invoicing" reminder on Invoices page with Review & issue links, plus sidebar count.
- [x] Reminder lead time setting (default 3 days) in Settings → Invoicing; 2 reminder-window tests pass.
- [ ] Signed-in staff walkthrough: unavailable on the user-managed Supabase.

## Daycare printed breeds (30 Nov 2026)
- [x] Show saved breeds under dog names on daily and weekly daycare sheets; weekly PDF now includes breeds using the existing tenant-scoped pet read, including Stay & Play and trial dogs. Daily PDF already includes breeds; both downloads wait for breed loading and block on breed-read errors.
- [x] All three weekly register regressions passed; preview build OK and diff checks clean. No scheduling or billing changes.
- [ ] Signed-in staff sheet/PDF walkthrough: unavailable because this user-managed Supabase cannot supply a staff session; live PDF layout remains unverified.

## Ritasha Kalidas hotel quote repair (30 Nov 2026)
- [x] Staff hotel saves now derive a missing stay-level accommodation from the first pet's valid selection; eight helper regressions and preview build passed.
- [x] The permission-checked hotel quote operation now applies the same fallback to existing enquiries, while still rejecting missing or species-incompatible accommodation.
- [x] BK00414 now has Hotel accommodation and draft QU-4906 at R4,055.00: Bella R1,680, Benji extra-pet R1,380, Stay & Play R500 and 50%-discounted grooms R222.50/R272.50. No invoice or customer message was created.
- [x] James explicitly approved the Day of Goodwill closure override; BK00414 is now Requested with closure_override true, while QU-4906 remains an unsent R4,055.00 draft with no invoice.
- [ ] Signed-in staff retry/readback: unavailable on the external user-managed Supabase. The temporary repair endpoint was deleted; no credentials were requested.

## Grooming diary hotel guests and unassigned visibility (30 Nov 2026)
- [x] Show linked hotel guests in diary, board and owner list; Ready hotel grooms return to hotel rather than owner collection/daycare. Existing billing and booking statuses unchanged.
- [x] Move the diary unassigned drop zone above the station lanes, retaining drag assignment and unassignment and adding owner/status details.
- [x] All 14 handoff, numbering, grouping and payment-state tests passed; preview build OK. Browser at 929×674 reached sign-in with no runtime errors.
- [ ] Live staff diary/board/list and drag walkthrough: blocked by unavailable staff session on user-managed Supabase; signed-in visual results are not claimed.

## Per-dog grooming duration and surcharge (28 Nov 2026)
- [x] Add per-dog duration and editable automatic matted surcharge using the existing workflow rate, including repeated and mobile appointments.
- [x] Use the same overridden duration for slot availability, review and persistence; preserve saved duration and charge when editing.
- [x] All 13 pricing/scheduling and per-dog control tests passed; rollback-only invoice checks passed for independent charges, custom amounts, R0 and issued-invoice protection; preview build OK.
- [x] Draft invoice surcharge synchronization added without changing package prices or existing issued/paid invoices; database test changes rolled back.
- [ ] Staff save/reopen and invoice readback: blocked by unavailable staff session on external user-managed Supabase.

## Credit-note loading repair (28 Nov 2026)
- [x] Disambiguate the original invoice relationship in staff list/detail and customer portal credit queries; failed loads no longer appear as an empty staff list.
- [x] Two query regressions and three existing VAT-credit tests passed; preview build OK. Database readback confirms CN-00052–CN-00055 and their original invoices.
- [ ] Live staff list/detail and customer credits walkthrough: external user-managed Supabase cannot provide a signed-in session; anonymous API probe returned 401, so live row visibility remains unverified.

## Standalone grooming treatments (26 Nov 2026)
- [x] Preserve directly selected individual treatments when no package is chosen; retain instruction-driven add-ons for package bookings.
- [x] Add active standalone De-shed only at R150 in the existing editable grooming add-on catalogue (20-minute starting duration).
- [x] All 15 selection/pricing regressions passed; catalogue readback confirms R130 nails, R185 anal glands and R150 De-shed only; preview build OK.
- [ ] Live staff booking selection/save/reopen: blocked by unavailable staff session on external user-managed Supabase.

## Hotel groom scheduled before confirmation (26 Nov 2026)
- [x] Prevent separate grooming invoices at quote stage; link scheduled grooms to the hotel invoice on confirmation. Staff queue and alternate checkout creation both preserve parent and package links.
- [x] QU-4889 verified at R10,457.50, including R222.50 discounted groom; BK00299 linked to hotel BK00281. INV-70058 retained as cancelled unsent draft history. Other separate invoices unchanged.
- [x] Rollback regressions passed for scheduling before confirmation, quote totals, single invoice linkage, repeat confirmation/saves, unchanged settings, and alternate checkout creation. No fixtures remain. Public QU-4889 visually verified with no runtime errors; price helper test passed and build OK.
- [x] Read-path sweep: staff add/schedule/decline and intake use request quote sync; public quote/PDF and Xero quote export read saved combined lines. Package auto-invoicing routes through the guarded invoice builder; add-on sync skips missing/locked invoices. Scheduled release only releases existing due drafts, so cannot create a separate bill. Existing issued/paid hotel invoices remain untouched.
- [ ] Staff scheduling/confirmation UI walkthrough: unavailable external Supabase staff session. Xero quote refresh queued, provider readback not yet verified.
- [ ] Existing unrelated database security advisories: 195 pre-existing findings, outside this billing correction.

## Cancellation VAT correction (24 Nov 2026)
- [x] Related-flow sweep: manual full credits, daycare endings, linked transport/source removals, draft retained fees, payment refresh and new Xero credit exports now include VAT once; settled records unchanged.
- [x] Sweep checks: 20 frontend tests, five cancellation and seven related rollback-only database scenarios passed.
- [x] Hotel pet-removal credits: James confirmed nightly prices include VAT, so listed-price credits are correct; no change required.
- [x] Corrected cancellation quotes, issued credits and remaining draft totals to include VAT without changing cancellation policies.
- [x] Five rollback-only scenarios passed for full/partial credits, retained fees, retries and shared draft invoices; 11 related display/state tests passed and preview build OK.
- [x] Reconciled unsynced CN-00052 to R545 with its original R473.91 application retained and a R71.09 correction application; invoice unchanged, cash paid R0, balance R0, audit entry recorded and document locks restored.
- [x] Opened the real public INV-70007 page: R545 total and R0 balance read back without runtime errors. No regression fixtures retained.
- [ ] Xero contact validation error: the existing customer ContactID is rejected by Xero; this separate contact reconciliation issue remains outside the VAT correction.

## Master daycare register import (23 Nov 2026)
- [x] Revalidated all 150 source rows: Zoey appears twice, yielding 149 dogs across 109 accounts; source breeds resolve Kelly/Mila duplicate profiles without merging them.
- [x] Added two customers and nine pets; imported 149 active enrolments and 240 expected visits for 23–27 November (47/45/55/41/52). Private batch evidence retains source rows and mappings.
- [x] Transaction assertions confirmed unchanged invoices, quotes, payments, messages, Xero queues/settings; normal pro-rata billing restored and payment sync remains off.
- [x] All 17 saved-data regressions passed; service-only evidence access verified and preview build OK.
- [ ] Signed-in daycare screen/printed worksheet walkthrough: external unmanaged authentication has no staff session; browser reached login without runtime errors.
- [ ] Capacity review: Wednesday 55 and Friday 52 exceed the configured 50; owner/staff must decide capacity, which was not changed by the import.
- [ ] Ocean/Knox weekdays and Tugg breed: staff/customer confirmation required; provisional schedule and existing breed retained with explicit notes.
- [ ] Three transport and two repeat grooming requests: captured as approved notes, awaiting staff route/time and appointment confirmation; no extra bookings or charges invented.

## Imported hotel transport (22 Nov 2026)
- [x] Added ten legs across six stays with twenty pet-trip links and Terence's vehicle; nine future trips remain requested for staff route/time review, and Nicolette's past pickup is completed.
- [x] Applied James's address answers: Adrian has no address yet (retained pending); Blu uses the saved home address for both trips.
- [x] Live SQL regressions passed for dates, vehicle/pet/address links, pickup-only stays, grooming-before-return, before-13:00 return and rollback-only hotel resaves; invoices/lines/payments/quotes/messages/Xero queues unchanged and payment sync remains off.
- [ ] Adrian's pickup address: customer/staff must supply it before dispatch; no address was invented.
- [ ] Signed-in transport board walkthrough: external unmanaged authentication has no available staff session.

## Imported hotel grooming and Stay & Play (22 Nov 2026)
- [x] Added eight dog-only Stay & Play sessions across the five missing late-collection stays, with no added fees.
- [x] Added 80 provisional station appointments from 79 requests across imported stays; retained Tia's 5 Dec/5 Jan repeats and all notes, avoided Sundays/closures/overlaps.
- [x] Transaction assertions verified unchanged invoices, invoice lines, quotes, payments, notifications and Xero queue; restored normal grooming billing and retained payment sync off.
- [x] Live saved-data regressions passed, including quoted-groom invoice guard calls without new invoices; preview build OK.
- [ ] Chance: requested groom was 21 Nov and the stay ends 22 Nov; retained pending for staff to confirm whether it already happened rather than inventing a past appointment.
- [ ] Signed-in board/daycare walkthrough: external unmanaged sign-in has no available staff session; saved-data checks are available, live staff-screen checks are not.

## Hotel desk usability (22 Nov 2026)
- [x] Added overlapping-stay periods, movement/species/grooming/balance filters and chronological/client/pet sorting; retained isolated prep writes and filtered printing.
- [x] Brought today's overview above occupancy and placed arrivals/departures alongside the grid at desk widths, independent of the grid's selected dates.
- [x] All 32 register/date/filter/payment regressions passed; preview build OK. No booking or billing records changed.
- [ ] Signed-in desktop/mobile visual and filtered-print walkthrough: external unmanaged sign-in has no available staff browser session; browser checks reached the sign-in gate without runtime errors.

## Hotel spreadsheet go-live import (22 Nov 2026)
- [x] Archived 184 original spreadsheet rows and full original records privately across 123 stays; cleaned 117 quotes and 67 invoices, retained care/review notes. Eight live data/access checks and four import tests passed; dates, billing, payments and queues unchanged. Staff-screen checks remain unavailable under external unmanaged sign-in.
- [x] Added Kitler's stay to separate company SK05083, matching Xero's existing number with five-digit padding; shared email retained as a company contact, not a second portal login.
- [x] Added Rebecca's Charlie stay to SK00495; James confirmed Rebecca Jordan and Rebecca Jordaan are the same customer.
- [x] James confirmed keeping Caryn Bell (5–6 Dec), Wilma Bodemer, Jamie Bishop (26–30 Nov) and Jan Beutes (23–28 Dec); Xero settled these invoices using earlier overpayments, not cancellation credits.
- [x] Matched the 125 current/future spreadsheet stays; imported 123 with 181 pet links, 67 existing Xero invoices and 117 original quotes. Historical stays excluded; two accounting exceptions held.
- [x] Preserved R511,024.22 invoice value, R445,228.47 settled and R65,795.75 outstanding; no new Xero invoices/payments or customer messages. Retained 70001 as the next invoice, payment sync off and restored automatic billing/push settings.
- [x] Read back every imported identity, date, pet and financial link; 15 frontend tests, three payment-policy tests and rollback-only quote/duplicate-groom billing checks passed. Temporary import endpoint and service-only RPC removed; build OK.
- [ ] Emile Govender/Loki, QU-4808 / INV-68436: R660 of CN-67162 is allocated to this stay, from a R3,300 historical credit note. Held pending a verified credit-note carry-over approach that preserves the remaining allocation history rather than recording a credit as cash.
- [ ] Sandra Naidoo/Scottie, QU-4870 / INV-68464: Xero invoice is still R0 against a R645 spreadsheet quote. Held pending bookkeeper confirmation of the intended bill; no duplicate invoice issued.
- [ ] Company primary-email/portal access: James confirmed the shared Landy email; it is stored in customer_contacts, while the company primary email remains unset because existing account email uniqueness must not be bypassed. Shared-login access needs a separately agreed approach.
- [ ] Signed-in hotel list, quote confirmation and collection walkthrough: external unmanaged Supabase has no available staff browser session; saved-data and rollback checks were verified, not a live staff-screen flow.

## Xero customer SK reconciliation (22 Nov 2026)
- [x] Phase 1: read 79 creation histories and 4,686 numbered Xero contacts against 4,376 app customers; exclude 41 supplier/expense contacts, three older contacts, and hold numbered duplicates and two uncertain name matches.
- [x] Phase 2: created and verified 66 unmatched customers, SK05084–SK05149, using the tenant allocator lock and retaining Xero IDs, source names and original creation dates; existing accounts untouched.
- [x] Phase 3: updated 66 existing Xero contacts in controlled batches and verified all SK05084–SK05149 numbers by fresh API readback; recorded successes and review/exclusion notes in Xero sync history. Four numbering/date/phone tests passed; preview build OK.
- [x] Laura/Louwra confirmed same customer: verified SK00958 already belongs to her account in both systems; no second account or number allocated.
- [ ] Resolve ten duplicate/conflicting Xero contacts: Chanelle, Susan, Clint, Nick, Andrew, Steven Kernick/Leanne, Laura, Tarryn, Mavis and Vanishkah. Blocked on identity/account ownership review and Xero duplicate merge decisions; existing numbers and links left untouched. Mavis is SK04576 in app versus SK04977 in Xero.
- [x] Trisha Govender confirmed different from Nerisha: created SK05149 and verified Xero readback; Nerisha SK01334 unchanged, initial review note retained and marked resolved.

## Xero open-invoice reconciliation (18 Nov 2026)
- [x] Add permission-gated payment-sync setting, off by default, without changing invoice/customer/item sync or app balances.
- [x] Block automatic and manual payment pushes; retire ten failed payment queue entries with original errors and skipped logs preserved; two already-synced payments untouched.
- [x] Verify persisted setting/queue state, six payment-policy tests, deploy worker and check preview build OK.
- [ ] Live staff settings save/reopen and Xero reconciliation readback: external unmanaged sign-in unavailable; no live Xero payment or invoice was created for testing.

## Faster front-desk collections and payments (18 Nov 2026)
- [x] Plan all three improvements together, including shared invoice resolution, payment states, permissions and cross-screen refresh.
- [x] Slice 1 implementation: shared direct/item invoice resolution, booking summary and prefilled payment above the panel; partial-payment, permissions, shared/draft/no-invoice tests passed.
- [x] Slice 2 implementation: customer/pet-name visit search, booking side-panel search links, customer outstanding total/credit and preselected payment shortcut.
- [x] Slice 3 implementation: Ready cards show paid/outstanding/shared-invoice states, with daycare return kept separate; batched shared reads and payment refresh reused.
- [x] Focused automated verification: 27 tests passed; preview build OK; signed-out browser reached login with no runtime errors.
- [ ] Real staff payment/readback and desktop/mobile collection walkthrough for all three slices: blocked by external unmanaged authentication; no signed-in session is available. No live payment or authenticated visual result is claimed. Automatic Yoco charging remains separate.


## Yoco payments — staged integration (18 Nov 2026)
- [x] Investigate existing invoice/POS/settings flows and current official Yoco Web POS documentation; prepare the staged plan.
- [ ] Slice 1: payment-method buttons across invoices and POS; preserve manual methods and distinguish manual Yoco from connected Yoco.
- [ ] Slice 2: permission-gated Yoco test setup, safe credential handling, connection checks and counter registration; Web POS requires OAuth access, not Checkout keys alone.
- [ ] Slice 3: durable payment attempts, server-verified results, atomic allocations and duplicate-safe recovery; isolate test payments from live balances, stock, receipts and Xero.
- [ ] Slice 4: invoice/front-desk Yoco payment flow with progress, partial payments and recovery.
- [ ] Slice 5: POS Yoco flow, including split payments and existing invoice plus retail; recover confirmed card payments without duplicate sales or stock movements.
- [ ] Slice 6: sandbox checks, real compatible-terminal check, receipts/Xero mapping and explicit live activation. Credentials, OAuth approval, exact Khumo variant and physical testing remain external dependencies.

## AWS Amplify preparation (13 Nov)
- [x] Bundle the four existing public/login images so Amplify does not need Lovable's asset proxy; original CDN objects retained for older deployments.
- [x] Add lockfile-matched Amplify build settings and a domain cutover checklist, including APP_BASE_URL and SPA rewrite configuration.
- [x] Verify local image rendering with Lovable proxy blocked on login/signup/public hotel pages; 130 tests passed and preview build OK. Hosting preparation committed.
- [ ] Live Amplify deployment and domain cutover: awaiting James's AWS/DNS configuration; existing Supabase remains in place.

## Hotel quote-first enquiry flow (11 Nov)
- [x] Generate a quote after a quick enquiry saves; expose email, public WhatsApp link and phone acceptance before intake, with a post-save Send quote shortcut.
- [x] Keep intake and confirmation after acceptance; retain accepted quote and needs_info when notes save, no invoice until staff confirmation. Public acceptance button environment access corrected after browser reproduction.
- [x] Focused frontend regressions and rollback hotel lifecycle checks passed; public acceptance screen exercised with test responses on desktop/mobile without login or runtime errors.
- [ ] Live staff save/send and real email/WhatsApp acceptance: external unmanaged authentication has no available staff session; public browser check used test responses, not a real customer's quote.

## POS full bill and Yoco preparation (11 Nov)
- [x] Full itemised bill before payment and after sale, including existing invoice lines, VAT, discounts and prior payments.
- [x] Automatic paid PDF receipt through existing notifications; existing dispatcher deployed, email preferences respected, repeat sends prevented, settings toggle permission-checked.
- [x] Yoco setup preparation with counter/model/device fields and existing Yoco accounting mapping labelled correctly; no assumed API-key authentication or terminal compatibility.
- [x] Four frontend tests and rollback receipt tests passed (partial/full payment, opt-out, duplicate protection, disabled setting); no fixtures retained, preview build OK.
- [ ] Live signed-in checkout, email delivery and printing: external unmanaged sign-in unavailable; browser redirects to login without runtime errors.
- [ ] Yoco terminal activation: awaiting Charlotte’s model, Yoco Web POS authorisation/credentials and terminal test; ordinary online secret key is not confirmed sufficient.

- [x] Slice 1a: Date edit sticks — picking a new day in the grooming slot picker now moves the booking, keeping the chosen time
- [x] Slice 1b: Repeat invoices dated per service date (advance bookings issue/due on service date; same-day keeps payment terms); grooming invoice lines show the service date
- [x] Slice 1c: Booking form flow reordered — package/extras → day & time → grooming sheets → repeats → vaccination/health checks at the bottom
- [x] Slice 1d: Printed parlour sheets now include each dog's detailed grooming brief (per-group choices + notes)
- [x] Slice 1e: Portal new-booking errors now say which fields failed validation instead of a generic message
- [x] Slice 2a: Calendar day/week/resource views render simultaneous bookings side-by-side instead of stacked
- [x] Slice 2b: Operations volume report at /admin/reports/operations — per day or month: daycare, in-house grooming, mobile grooming (with per-van breakdown), hotel check-ins/outs, transport; CSV export

## Deferred / not reproduced
- Portal new-booking failure: endpoint reachable, signed-in reproduction unavailable (external Supabase). Need Charlotte's exact error/service/account to go further.
- Printer failure: not reproduced — need browser/printer details.
- Adding items to an existing invoice: already possible (Invoice detail → add line; POS → attach to open invoice). Walk Charlotte through it.

## Next logical slices (proposed)
- [~] Slice 3: Walk Charlotte's portal booking path end-to-end — SKIPPED for now, waiting on her exact error details
- [x] Slice 4: Dashboard "today" tiles — hotel tile now shows dogs in house + check-ins/outs today; mobile tile shows vans out (verified: typecheck + 71 tests + build OK)
- [x] Slice 5: Per-service payment terms — new "Payment terms per service" section in Invoicing Settings; same-day/walk-in invoices use the service's own terms (verified against live DB: grooming 0d → due today, transport 30d → due +30; test data removed)

## Next logical slices (proposed, 26 Oct)
- [x] Slice 6: Staff pet-change prompt offers rescaled extras or keeps totals; walks use dog count (11 → 22 for a second dog, unchanged for a cat). Apply/keep decisions verified by component tests.
- [x] Slice 7: Mixed dog+cat booking/quote accommodation choices use species-compatible rates; public/portal extras use dog-only walks and Stay & Play. Live public price check: two dogs + cat, 11 nights, 22 walks. Rollback database regression verified separate stay rates, quote acceptance without invoice, and one invoice after confirmation. Full suite: 83 tests passed.
- [ ] Slices 6/7 authenticated smoke check: staff save/reopen and customer portal submission remain unverified because the connected external Supabase has no available managed test session.
- [ ] Slice 8: Printer failure + portal booking reproduction — both need Charlotte's exact error/browser details before they can be fixed

## Hotel follow-ups (26 Oct, afternoon)
- [x] Slice 9: Removing a pet from an already-invoiced hotel stay drafts a credit note for that pet's nights (rate, peak and discount aware); invoice untouched. Rollback DB test: 2 dogs + cat, remove cat → draft credit = 11 cat nights.
- [x] Slice 10: "Separate rooms" option on staff bookings and quotes — each pet charged the full nightly rate instead of the extra-pet rate; accepted quotes carry it into the booking. Rollback DB test verified shared vs separate totals.
- [x] Slice 11: Transport cards flag cats needing a secure carrier, and a lane banner warns when cats and dogs travel together. Checkout grooming was already per pet (each pet ticked on its own). 86 tests pass.
- [ ] Signed-in check of slices 9–11 (staff save, quote acceptance) — not available on this external database.

## Hotel extras access repair (30 Oct)
- [x] Repair staff surcharge permissions and add customer own-booking read access. Registered legacy edit permissions for the four staff roles; rollback DB test verified front-desk insert/update/delete, customer own-only reads, blocked customer mutations/anonymous reads, no premature invoice and no retained fixtures. 20 hotel extras tests passed; preview build OK.
- [x] Restore BK00326 Stay & Play from its saved checkout window: one dog, R250; booking remains draft with no invoice.
- [ ] BK00326 Walks: no intended quantity retained in saved booking/intake; Charlotte must confirm whether walks were selected and how many.
- [ ] Signed-in staff/portal screen save and reopen remains unverified: external unmanaged authentication has no available test session.

## Front desk walkthrough (1 Nov) — see mem://features/front-desk-phases
- [x] Phase 1: customer/pet booking shortcuts + pet upcoming visits; boards open booking side panel; quick "Add extra" on grooming panel
- [x] Phase 2: reschedule slot finder, shift notes on diary cards, quick grooming walk-in (1 Nov)
- [x] Phase 3: daily front-desk handover at /admin/handover (arrivals, hotel departures, unpaid invoices, notes, pending requests)

## Charlotte's November updates (4 Nov) — execute sequentially
- [x] Slice 1: document deletion, per-visit travel pricing, hotel grooming quote pricing/package handoff, pet/stop counts. 13 focused tests and rollback travel check passed; confirmation reprices accommodation only. Signed-in checks unavailable on external Supabase.
- [x] Slice 2: mobile address save/select repair; Mon–Sat register including enrolments/swaps, Stay & Play, trials and unscheduled attendance; clearer walk-in label. Three weekly rule tests passed; signed-in print/save checks unavailable.
- [x] Slice 3: stocktake print and previewed new-product CSV import with opening receive movements. Five validation tests and authenticated-role rollback DB checks passed (audit, duplicate rejection, atomic rollback, signed-out block); no fixtures retained.
- [ ] Final signed-in walkthrough and physical printer check for all three slices: unavailable on external unmanaged Supabase; Charlotte's printer/browser details still required.

## Next front-office workflow improvements — options A and B (planning, 4 Nov)
- [ ] Slice 1 — release settings and scheduled drafts implemented; date tests and rollback lifecycle checks passed. Final payment-deadline regression, delivery check and signed-in save/reopen still pending; external unmanaged authentication blocks the signed-in check.
- [ ] Slice 2 — inline address and existing-pet corrections without losing the booking; reuse existing add controls.
- [ ] Slice 3 — optional named groomer preference alongside anonymous stations and verified PIN attribution.
- [ ] Slice 4 — faster unscheduled daycare check-in using the existing walk-in flow, preserving health/capacity/billing safeguards.
- Delivery gate: approve the plan, then complete and verify each slice before starting the next; name any unavailable live checks explicitly.

## Guided hotel intake (10 Nov)
- [x] Actionable outstanding items open the relevant pet/requirement; contrasting single-pet tabs and collapsed optional photos preserve shared controls.
- [x] Visible save state, serialized intake auto-save with failed-save retry, and a persistent staff confirmation action retain existing gates and waiver permissions.
- [x] Focused intake/vaccination/readiness regressions: 15 passed; preview build OK and signed-out browser had no runtime errors.
- [ ] Live authenticated save/upload/confirmation and desktop/mobile workspace visual checks: blocked by external unmanaged authentication; preview redirects to login.

## Hotel list view (10 Nov)
- [x] Grid/List toggle on Dog & Cat Hotel; monthly arrivals register with ribbon/card/gift/notes prep
- [ ] Signed-in visual check (external sign-in unavailable)

## Hotel Today register (11 Nov)
- [x] Today/Month switch, combined arrivals/departures, movement filters and isolated A4 landscape day sheet; grid-only date controls hidden in List.
- [x] Seven tests passed, including Johannesburg day boundaries, earlier-month departures, same-day movements and Today filter interaction; preview build OK.
- [ ] Live signed-in list/printing and desktop/mobile visual checks: external unmanaged Supabase redirects to login; no available authenticated session.

- [x] Stale PDF/chunk error after new deploy: auto-reload once (24 Nov)
- [x] Xero stock baseline (24 Nov): 58 added, 134 counts aligned, 4 prices; push-back to Xero not built yet

## Hotel stay discount amounts (2 Dec)
- [x] Add Rand/percentage switch with equivalent-value preservation and saved mode.
- [x] Keep exact discounts consistent across preview, quotes and editable drafts; preserve issued invoices. Rollback acceptance/confirmation passed with R1846.16 credit and R3753.84 invoice; draft repricing passed at R4100.
- [x] 26 focused frontend tests plus database save/readback, acceptance, confirmation and invoice-protection regressions; no temporary records retained. Preview build OK.
- [ ] Signed-in booking form walkthrough: unavailable on external unmanaged Supabase; no session can be minted.

## Compact hotel invoice handoff (5 Dec)
- [x] Replace expanded handoff lists with a counted hotel header shortcut; put Ready to invoice first and preserve stage selection in the URL.
- [x] Nine focused invoice-handoff/filter tests passed; preview build OK.
- [ ] Signed-in hotel/ pipeline walkthrough unavailable: external managed Supabase cannot supply a staff session.

## Fixed grooming waiting-area numbers (9 Dec)
- [x] Persist one number per family per local day, shared across diary, intake and printed sheets; append new families without reusing old numbers.
- [x] Eight focused tests and database rollback checks passed for shared family numbers, moves, new families, cancellation, separate dates and unauthenticated access; no test records retained.
- [ ] Signed-in diary/list/PDF walkthrough unavailable: external unmanaged Supabase cannot supply a staff session; Amplify deployment still needed for updated screens.

## Grooming completion-time removal (11 Dec)
- [x] Remove completion estimates from shared visit summaries (invoice emails/PDFs/public invoices and booking lists/reviews), customer detail/move/running-order screens and legacy message-template fields; preserve appointment times and internal scheduling.
- [x] 25 focused regressions passed; five affected email/PDF functions deployed; real INV-70592 public page and PDF verified with 14:00 appointment and no 14:50 finish, zero runtime errors. Active saved templates contain no finish wording; reminder queue and portal reschedule preserve internal timing. No sent emails or financial records changed.
- [ ] Signed-in portal detail/move/running-order walkthrough: blocked because external Supabase cannot provide a staff/customer session; code reviewed. Frontend changes await the team's Amplify deployment.

## Comms email viewer (10 Dec)
- [x] Save actual HTML/sender/attachment metadata for new notification and invoice emails; retain historical text fallback.
- [x] Add sandboxed email preview and linked invoice/booking/current-PDF shortcuts, including Email log.
- [x] Target immediate resends with server-side permission checks, atomic claims and accurate delivery feedback; retain quiet hours and opt-outs.
- [x] Fix invoice template aliases; eight focused tests passed, preview build OK, functions deployed; unauthenticated resend rejected live with 401. No customer emails resent during checks.
- [ ] Signed-in Comms preview/download/resend walkthrough: external unmanaged Supabase cannot provide a staff session; older email HTML and attachment bytes were never stored and cannot be recovered.

## Bank statement reconciliation (11 Dec 2026)
## Existing invoiced hotel confirmation (11 Dec 2026)
- [x] Audit all invoiced hotel stays and repair the missing confirmation on BK00081; retain paid invoice INV-68298 and its payments, with no historical email resend.
- [x] Reuse existing issued invoices during hotel confirmation, including imported and item-linked invoices, retaining permission checks and holding ambiguous links.
- [x] Rollback database regression and post-repair audit passed: BK00081 confirmed with paid INV-68298; zero invoiced hotel stays remain unconfirmed; no pending repair emails.
- [ ] Signed-in booking review walkthrough depends on an available staff session.

## Bank statement reconciliation (11 Dec 2026)
- [x] Add Clear session and isolate fresh uploads/re-checks from earlier statements without deleting history or payments. Nineteen focused tests passed; actual screen exercised with sample October → clear → November uploads in Chromium, including scoped recording actions. Build OK; signed-in live checks remain unavailable below.
- [x] Bank recon tab: upload FNB PDFs, rule-based matching, manual queue, record matched payments
- [x] Fix PDF worker loading for SPA hosting: bundle the installed worker in a JavaScript blob; real October/November production-bundle uploads and repeat upload passed, with no worker/CDN requests or PDF runtime errors. Thirteen focused tests passed. No payments recorded during checks.
- [ ] Signed-in Bank recon upload walkthrough: external unmanaged authentication cannot supply a session; production reader tested separately. Updated frontend awaits the team's Amplify deployment.
- [ ] Owner to upload October and November statements and review the manual queue

## FNB Transaction History PDF support (14 Dec 2026)
- [x] Add full-year, five-column history parsing with wrapped references, credits only and stable per-format hashes; retain monthly parsing and exact matching rules.
- [x] All 24 reconciliation regressions passed; Chromium read the supplied PDF twice: 833 incoming credits spanning 9 October–14 December, wrapped references intact, identical repeat hashes and no page-text contamination. No records saved or payments recorded; preview build OK.
- [ ] Signed-in Bank recon import walkthrough requires an available staff session; actual PDF reader/parser verified separately.

## Bank Recon: already-settled portions in Split / Multi (14 Dec 2026)
- [x] Split dialog lists paid invoices and an "other settled" note/amount; only open-invoice parts become a payment; line reconciled with breakdown. Tests pass; signed-in staff walkthrough unchecked.

## Yoco Transactions CSV in Bank Recon (14 Dec 2026)
- [x] Add approved gross CSV parsing, SK typo normalisation and receipt-based deduplication; retain receipt/source/time alongside FNB statements.
- [x] Match same-day existing card payments first, then unique SK/exact outstanding invoices; retain drafts, tips and ambiguity for manual review.
- [x] Route batch and split recording through the atomic permission-checked payment operation with source-specific method/time and single-invoice Xero links.
- [x] All 47 reconciliation regressions passed; database rollback checks verified Yoco/FNB methods and times, balances, audit, retry safety and anonymous rejection. Chromium uploaded the real CSV twice with mocked records: 56 approved transactions, three skipped, R36,731.95 gross, identical receipt identities and no financial writes/page errors. Preview build OK.
- [ ] Signed-in live upload/recording walkthrough waits on a staff session; this external Supabase project cannot mint one for testing.

## Mobile van payment cards and family stops (14 Dec 2026)
- [x] Show paid/unpaid/overdue whole-card colours and explicit payment labels using existing invoice flags without changing payment rules.
- [x] Share family-stop numbering/counts between daily lists and PDF, retaining every dog's visit details; van tab and summary counts use family stops too.
- [x] 23 focused tests passed. Chromium exercised actual daily-list modules with 13 sample dogs across three vans, downloaded and visually inspected the three-page PDF: two family stops per van, blank continuation numbers, no download errors. Preview build OK.
- [ ] Signed-in live van-card and daily-list walkthrough waits on a staff session; this external Supabase project cannot mint one. Sample daily-list/PDF browser check and real payment-provider component tests completed.

## Customer credit: payments in advance and automatic use (17 Dec 2026)
- [x] Record payment in advance on the customer Credit tab (real payment + credit); Front Desk granted add/apply credit.
- [x] Credit used automatically when a draft invoice is issued, with a Settings → Invoicing switch; till sales and reserved re-bill credit excluded; overpaid invoices return automatic credit.
- [x] Fixed: balance recalculation dropped credit used on an invoice (re-billed invoices reopened); overpaying an invoice now keeps the extra as credit.
- [x] Rollback database test (supabase/tests/customer-credit-prepayment.sql) and 14 screen/rule tests passed.
- [x] INV-70309 marked settled from the R445 credit.
- [ ] INV-70091 and INV-70128 each had a second payment recorded on top of used credit (before the fix): owner to review.
- [ ] Invoices a booking creates already issued (mobile/same-day grooming, hotel) do not use credit automatically; staff use Apply credit.
- [x] Credit now reaches Xero through 9001/000 Debtor's in credit (payments in advance, credit kept from a re-bill, credit used on or returned from an invoice); 11 rule tests and the queue database test passed.
- [ ] First live credit entry in Xero not yet observed; check Settings → Xero sync log after the next re-bill or payment in advance.
- [ ] Credit entries from before 17 Dec 2026 (incl. the two payments in advance of R3,340 and R2,100, and INV-70309) are not sent to Xero: owner to decide.
- [ ] Signed-in staff walkthrough waits on a staff session.

## January 2027 daycare: move billing from Xero to the app (21 Dec 2026)
- [x] Monthly billing skips families whose month was already invoiced in Xero; their hotel-stay credits wait for the next run.
- [x] 9 approved Xero invoices (20 Dec, R26,170) brought in as January invoices; totals match Xero; Roland Topper's R3,340 advance applied.
- [x] 10% off each additional dog (James, 21 Dec) as a Daycare workflow setting, shared by preview, list and run.
- [x] Fixed before first run: monthly invoice totals dropped VAT; daycare lines went to general sales in Xero.
- [x] Rollback run (supabase/tests/daycare-monthly-billing.sql) passed: 100 families, 136 dogs, R212,657.98 after R8,377.02 hotel-stay credits.
- [x] Comparison file saved to Files (daycare-january-xero-vs-app.csv).
- [x] Enrolments by household is the default Daycare → Enrolments view (By dog still available); special monthly price per dog, charged exactly with no additional-dog discount.
- [x] 22 families aligned with Xero's repeating invoices (days per week, special prices, Claire McDermot's Max and Lorraine Thornton's Zenz enrolled). Trial run rolled back: 100 families, 138 lines, R216,428.00 before R8,377.02 hotel-stay credits = R208,050.98; 85 of 85 templated families match Xero except Kaylee Oberholster.
- [x] Final check file saved to Files (daycare-january-final-check.csv).
- [ ] Owner: delete the 79 Xero drafts, stop the 96 repeating templates (before 23 Dec), then run January billing with Charlotte.
- [ ] Charlotte to confirm: 14 families with no Xero repeating invoice (13 with no monthly daycare invoice since Oct; Karabo Motsepe was billed per day); Kaylee Oberholster (two Xero templates, 1 day vs 2 days); Steffanie Schuster's four days; Ulrike Coetzee's three dogs (before February); Zenz's dog record.
- [ ] Owner to decide: Mike Rees (R1,846.16), Roland Topper (R507.70) and two other hotel-stay credits were not deducted by Xero; held for February.
- [ ] Owner to decide: extras on 13 Xero templates (transport, grooming) are not billed by the monthly daycare run.
- [ ] ensure_daycare_prorata_invoice totals invoices the same VAT-dropping way; not changed, check before the next mid-month enrolment.
- [ ] Signed-in walkthrough of Monthly billing and the new setting waits on a staff session.

## Customer statement fix (22 Dec 2026)
- [x] Statement lists every charged invoice (issued ones were missing), defaults to the whole current month, shows older unpaid invoices and the same outstanding total as the customer profile; This month / Last month / Last 90 days / All time and custom dates.
- [x] 5 rule tests and a sample-data screen check (Kerry Lamb's figures) passed.
- [ ] Signed-in staff check of a real statement waits on a staff session.
