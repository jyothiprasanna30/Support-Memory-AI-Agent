# Known Limitations & Disclosures

1. **Band AI Desktop Requirement:** The official problem statement PDF mandates downloading and using Band AI desktop (`https://www.band.ai`). This has **not** been completed locally yet and is flagged clearly in the UI (`Settings`, `Dashboard`) and compliance docs.
2. **Synthetic Data Only:** All seeded customers (`Rahul Sharma`, `Ananya Verma`, `Vikram Rao`), tickets, and analytics metrics are synthetic demonstration data. No real business savings or SLA numbers are claimed.
3. **In-Memory Rate Limiter:** The FastAPI sliding-window rate limiter stores hits in process memory. For multi-replica production deployments, move rate limiting to Redis or an API gateway.
4. **Bank Deletion SDK Support:** Depending on the installed `hindsight-client` version, bank deletion may need to be executed directly inside the Hindsight Cloud UI. The API reports this honestly if unavailable in the SDK.
5. **Submission Placeholders:** `[YOUR_NAME]`, `[GITHUB_REPO_URL]`, solo/team details, and final event deadlines are pending user confirmation.
