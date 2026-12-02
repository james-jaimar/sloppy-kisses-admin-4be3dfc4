# Duplicate hotel quote verification

## Rule
One hotel's quote continues through acceptance and staff confirmation: confirmation links the existing quote to one invoice, without creating another quote. A genuinely changed stay may still require a replacement quote.

## Cause and reproduction
- QU-4923/4924 and QU-4925/4926 share their respective booking, customer, dates, pet and R445 total. The second quote's creation and acceptance timestamps match staff confirmation, not initial acceptance.
- The live `hotel_private.hotel_review_action` recursively calls `approve` on confirmation; that branch previously always inserted an estimate, except legacy spreadsheet imports.
- A rollback-only authorized fixture reproduced the second quote before the fix. No test rows, payments or notifications were retained.

## Read-path and write-path review
| Place | Code read | Rule assessment |
|---|---|---|
| Staff hotel/cattery confirmation, approval, notes and repeated preparation | HotelReviewPanel, reviewQueries, private hotel_review_action | Fixed centrally: preserve review pointer and reuse current draft/sent/accepted quote. Existing invoice and closed-stay guards retained. |
| Staff mark accepted / standalone Quotes acceptance | HotelQuoteActions, quotes/queries, accept_estimate | Locks quote and reuses existing booking; does not insert another quote. Repaired retired booking notes column discovered by standalone rollback test. Shared confirmation fix covers both. |
| Public email-link acceptance | public-quote-accept, accept_public_quote, accept_estimate | Calls same acceptance function; does not create a second quote. |
| Customer portal acceptance and saved quote creation | portal-quote-action, portal-create-quote, portal-create-booking | Accept calls shared RPC; quote creation makes one estimate linked to its new unpaid stay. Confirmation uses shared fix. |
| New staff and recurring hotel bookings | BookingFormModal | Prepares once after pet/accommodation/extras save; repeated preparation now reuses current estimate. |
| Groom extras and scheduling | hotel_quote_sync_grooms, hotel_groom_requests_quote_sync | Mutate line items of the current estimate; do not create estimates. Existing source links/combined invoice behavior retained. |
| Stay pricing/date changes | hotel_invalidate_approval | Existing explicit quote invalidation/replacement behavior retained, not confused with notes or acceptance. |
| Daycare acceptance | accept_daycare_estimate | Updates existing estimate and creates enrolments, not another estimate. No changes. |
| Xero background/manual quote mirroring | xero-sync pushQuote and xero_queue_estimate/item | Mirrors existing local estimate and records QuoteID; does not insert local quotes. Retained. No Xero writes performed for testing. |
| Staff/customer quote lists | quotes/queries and customerPortal/quotes/queries | Share conservative presentation filter for matching historical confirmation duplicates. Records and direct quote links retained; no financial/history mutations. |
| Hotel calendar quote overlay and pipeline | hotelCattery/queries, HotelPipelinePage | Only open draft/sent quotes, or current booking review; accepted duplicates do not create additional stays/occupancy. No changes. |

## Verification limitations
Hotel approval regression passed for repeated preparation, draft/sent notes, public acceptance and confirmation. Dog/cat identity regression passed for linked and standalone staff quote acceptance and repeat confirmation, with original number/token/acceptance/total preserved. Combined hotel-groom regression passed. All 15 focused frontend tests passed; preview build OK. Namicka's two matching historical pairs meet the conservative list filter; no historical records were altered.

Signed-in staff and portal walkthroughs are unavailable because the external user-managed Supabase cannot mint a Lovable test session. Database rollback tests exercise authorized production functions; list identity tests exercise the shared filter. Existing unrelated security advisories are unchanged.