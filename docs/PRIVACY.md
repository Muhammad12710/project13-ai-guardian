# Privacy, safety and reporting

[Project overview](../README.md) · [How checks work](METHODS.md)

## Monitoring is separate from manual checks

The monitor server reads fixed public feeds and keeps a shared digest of public headline metadata, feed health and masked domain matches. Local installations store this digest in `.monitor/monitor-v2.json`. Manual scans do not enter this file. Review choices are stored in the browser under `p13:review`. Clear site storage to remove them. Downloaded review lists contain the filtered reports and review marks.

## Before you check an offer

Copy only the text relevant to the offer. Remove names, addresses, contact details, order numbers, ticket barcodes and payment information. Avoid sharing private invitation links, sign-in URLs or password reset links. A stranger who sees those links may be able to use them.

For media checks, use material you have permission to process. If someone is being targeted with abusive imagery, report the original post on its platform. Do not download or redistribute the imagery to test this app.

## Data flow

| Data | Where it goes | What remains |
| --- | --- | --- |
| Links and offer text | Parsed by JavaScript on the page. The scanner never follows the submitted URL. | The app does not write the original text or URL to persistent storage. |
| Images, speech and video | Browser decoders prepare samples for a Web Worker on the device. | The worker terminates when the scan finishes or is cancelled. The app has no file upload endpoint. |
| Scan stats | The current browser's local storage under `p13:counts:v1` | Two counters per mode, completed checks and warnings. There is no central database. |
| Text report | A file downloaded only when you select **Save result** | The report may include the date, a hostname, media timestamps, scores, warnings and recommendations. |
| Site and model downloads | The site host receives requests for ordinary application assets. | Hosting infrastructure may log IP addresses, times and requested asset paths. Model paths can indicate the type of check. |

Test examples, failed checks and diagnostics do not increment counters. Inconclusive media results count as completed checks without warnings. Browser storage policies may prevent counts from persisting. **Scan stats → Reset stats → Confirm reset** clears the counters for this browser.

Choose **New scan** to clear the result and form, including the selected file. Closing the tab also ends the page session. Neither action erases exported files or guarantees secure deletion from device memory. The app does not control extensions, operating system backups, clipboard history or the host's access logs.

## If something looks wrong

1. Stop the transaction. Verify the event or announcement by opening the organizer's own website or app independently.
2. Keep a private record of receipts, the original post URL and the seller's handle. Redact personal details before sharing evidence.
3. Use the platform's own reporting menu. The **Report a scam** panel provides guidance and external resources. It does not automatically file a complaint.
4. If money has changed hands, contact your payment provider through its own app or a trusted number. If you shared account credentials, change them through the real service and review active sessions.

Third-party reporting services have their own privacy policies. Project 13 does not send them your result. Never use a score alone to accuse a person or publicly identify a seller.

## Reporting a bug in this project

Use a fictional example with a reserved domain such as `example.com`. Include the browser, operating system, mode, steps to reproduce, expected result and actual result. For media issues, include the file format, approximate duration and whether the built-in self-test passed. Do not attach private messages, account credentials, tickets or personal recordings.
