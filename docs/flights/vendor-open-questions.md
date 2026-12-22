# Vendor open questions

Ask AeronFly for written answers before M3 talks to a live host. Do not invent credentials or a production URL.

1. What is the production base URL for flight, and is UAT the only host until go-live?
2. How are `client-Id` and `client-secret` issued for UAT and for production?
3. Is there a production IP allowlist? If yes, which server IPs must be registered?
4. Does ticket debit an agency balance on AeronFly, a Latrix wallet, or both?
5. Is there a webhook for ticket issued, ticket failed, cancel, and refund? If yes, what is the payload and signature?
6. Are book and ticket idempotent on `client_referenceId`? What happens if the same reference is sent twice?
7. What is the timeout after which a book or ticket call must be treated as unknown rather than failed?
8. How long after cancel does the refund amount become final, and which status means the refund is settled?
9. Are LCC and GDS both enabled on the UAT account?
10. Which passenger fields are mandatory for domestic versus international, including passport?
11. What are the rate limits for search, fare quote, book, and ticket?
12. How should failed searches and fare changes be retried without creating a second booking?

Until these are answered, the app may boot and show the shell. It must not call a guessed production host.
