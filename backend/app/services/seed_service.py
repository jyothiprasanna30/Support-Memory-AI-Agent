"""Idempotent seed service for synthetic categories, demo agent, and Rahul Sharma judge demo story."""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.config import get_settings
from app.hindsight.service import hindsight_service
from app.models.entities import (
    Customer,
    CustomerProfile,
    IssueCategory,
    SupportInteraction,
    SupportRecommendation,
    Ticket,
    TicketMessage,
    TroubleshootingAttempt,
    User,
)
from app.security.core import hash_password


DEFAULT_CATEGORIES = [
    ("login_auth", "Login and authentication", "SSO, passwords, MFA, session timeouts, and sign-in errors."),
    ("billing_payments", "Billing and payments", "Invoices, failed payments, refunds, plan changes, and disputes."),
    ("technical_errors", "Technical errors", "Crashes, HTTP 5xx errors, bugs, and unexpected exceptions."),
    ("app_performance", "Application performance", "Latency, memory spikes, slow pages, and timeouts."),
    ("file_uploads", "File uploads", "PDF, image, CSV, and attachment upload failures or size limits."),
    ("account_management", "Account management", "Team roles, workspace settings, profile updates, and migrations."),
    ("general_inquiries", "General inquiries", "Feature questions, onboarding help, and product guidance."),
]


def seed_database(db: Session, *, sync_hindsight: bool = False) -> dict:
    """Seed synthetic demo data idempotently into PostgreSQL (and optionally retain into Hindsight)."""
    settings = get_settings()
    summary = {
        "categories_created": 0,
        "users_created": 0,
        "customers_created": 0,
        "tickets_created": 0,
        "hindsight_synced": 0,
        "hindsight_errors": 0,
    }

    # 1. Issue categories
    for slug, name, desc in DEFAULT_CATEGORIES:
        if not db.query(IssueCategory).filter(IssueCategory.slug == slug).first():
            db.add(IssueCategory(slug=slug, name=name, description=desc))
            summary["categories_created"] += 1
    db.flush()

    # 2. Demo support agent user
    admin_email = settings.demo_admin_email.lower().strip()
    if not db.query(User).filter(User.email == admin_email).first():
        db.add(
            User(
                email=admin_email,
                full_name="Priya Nair (Support Lead)",
                hashed_password=hash_password(settings.demo_admin_password),
                role="admin",
                is_active=True,
            )
        )
        summary["users_created"] += 1
    db.flush()

    now = datetime.now(timezone.utc)

    # 3. Synthetic Customer 1 — Rahul Sharma (PRIMARY JUDGE DEMONSTRATION STORY)
    rahul = db.query(Customer).filter(Customer.email == "rahul.sharma@synth-acme.demo").first()
    if not rahul:
        rahul = Customer(
            id="cust-rahul-sharma",
            customer_code="CUST-1001",
            name="Rahul Sharma",
            email="rahul.sharma@synth-acme.demo",
            company="Acme Freight Systems (Synthetic)",
            account_type="Pro SaaS",
            product_environment="Web App v4.8.2 • Windows 11 • Chrome 131",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-rahul-sharma"),
            is_synthetic=True,
            created_at=now - timedelta(days=28),
        )
        db.add(rahul)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=rahul.id,
                preferred_channel="email",
                app_version="v4.8.2",
                os_platform="Windows 11",
                browser_info="Chrome 131",
                timezone_name="Asia/Kolkata",
                preferences_notes="Prefers concise email follow-ups with exact troubleshooting steps rather than repeating basics.",
                known_unresolved_summary="Recurring PDF upload crash on larger files; reinstall already failed.",
            )
        )
        summary["customers_created"] += 1

        # Ticket 1 — Interaction 1: PDF crash, smaller PDF worked
        t1 = Ticket(
            id="tkt-rahul-001",
            ticket_code="TKT-2001",
            customer_id=rahul.id,
            category_slug="file_uploads",
            title="Application crashes when uploading invoice PDF",
            description="Customer reports the web app crashes immediately when uploading a PDF document.",
            priority="high",
            status="resolved",
            created_at=now - timedelta(days=14),
            resolved_at=now - timedelta(days=13, hours=18),
        )
        db.add(t1)
        db.flush()
        db.add_all(
            [
                TicketMessage(
                    ticket_id=t1.id,
                    customer_id=rahul.id,
                    sender_role="customer",
                    sender_name="Rahul Sharma",
                    content="My application crashes whenever I upload a PDF.",
                    created_at=now - timedelta(days=14),
                ),
                TicketMessage(
                    ticket_id=t1.id,
                    customer_id=rahul.id,
                    sender_role="ai_agent",
                    sender_name="SupportMemory AI",
                    content="Let's check the file size and format. Please try uploading a smaller PDF (under 2 MB) to help isolate whether this is a size/memory limit issue.",
                    created_at=now - timedelta(days=14) + timedelta(minutes=2),
                ),
                TicketMessage(
                    ticket_id=t1.id,
                    customer_id=rahul.id,
                    sender_role="customer",
                    sender_name="Rahul Sharma",
                    content="The smaller PDF works. Only the larger 14 MB shipping manifest PDF crashes the app.",
                    created_at=now - timedelta(days=13, hours=20),
                ),
            ]
        )
        db.add(
            TroubleshootingAttempt(
                ticket_id=t1.id,
                customer_id=rahul.id,
                step_description="Uploaded a smaller PDF (< 2 MB) to isolate file size vs format issue.",
                outcome="worked",
                evidence_type="confirmed_fact",
                notes="Customer confirmed smaller PDF uploaded successfully; larger 14 MB PDF crashed.",
                created_at=now - timedelta(days=13, hours=20),
            )
        )
        db.add(
            SupportInteraction(
                customer_id=rahul.id,
                ticket_id=t1.id,
                interaction_type="seeded_history",
                summary="Interaction 1: Smaller PDF (<2 MB) uploaded successfully; large PDF caused crash.",
                source="synthetic_seed",
                hindsight_status="pending_sync",
                recalled_count="0",
                created_at=now - timedelta(days=13, hours=20),
            )
        )

        # Ticket 2 — Interactions 2 & 3: Issue recurred & reinstall FAILED
        t2 = Ticket(
            id="tkt-rahul-002",
            ticket_code="TKT-2002",
            customer_id=rahul.id,
            category_slug="file_uploads",
            title="PDF upload crash returned after reinstall attempt",
            description="Recurring PDF upload crash. Customer already tried reinstalling the application and it did not help.",
            priority="high",
            status="in_progress",
            created_at=now - timedelta(days=3),
        )
        db.add(t2)
        db.flush()
        db.add_all(
            [
                TicketMessage(
                    ticket_id=t2.id,
                    customer_id=rahul.id,
                    sender_role="customer",
                    sender_name="Rahul Sharma",
                    content="I'm facing the same PDF upload crash problem again.",
                    created_at=now - timedelta(days=3),
                ),
                TicketMessage(
                    ticket_id=t2.id,
                    customer_id=rahul.id,
                    sender_role="customer",
                    sender_name="Rahul Sharma",
                    content="I already tried reinstalling the application on Windows 11, and it didn't help at all.",
                    created_at=now - timedelta(days=2, hours=22),
                ),
            ]
        )
        db.add(
            TroubleshootingAttempt(
                ticket_id=t2.id,
                customer_id=rahul.id,
                step_description="Reinstalled the application on Windows 11 (Web App v4.8.2).",
                outcome="failed",
                evidence_type="customer_reported",
                notes="Customer explicitly reported reinstalling did not resolve the PDF upload crash.",
                created_at=now - timedelta(days=2, hours=22),
            )
        )
        db.add(
            SupportRecommendation(
                ticket_id=t2.id,
                customer_id=rahul.id,
                previous_context="Smaller PDFs (<2 MB) work while larger PDFs crash on v4.8.2 / Chrome 131 / Windows 11.",
                attempted_steps="Smaller PDF upload test; full application reinstall.",
                what_worked="Uploading a smaller PDF (<2 MB) succeeded.",
                what_failed="Reinstalling the application did not resolve the crash.",
                recommended_next_action="Inspect browser console/network logs for 413/timeout/chunked-upload failure on large PDFs and test incognito mode or PDF compression.",
                rationale="Since reinstall failed and small PDFs work, root cause is likely file-size handling, chunked upload timeout, or client memory ceiling rather than a corrupt install.",
                confidence_note="memory_grounded",
            )
        )
        db.add(
            SupportInteraction(
                customer_id=rahul.id,
                ticket_id=t2.id,
                interaction_type="seeded_history",
                summary="Interaction 3: Reinstalling the application FAILED to fix PDF upload crash.",
                source="synthetic_seed",
                hindsight_status="pending_sync",
                recalled_count="1",
                created_at=now - timedelta(days=2, hours=22),
            )
        )
        summary["tickets_created"] += 2

    # 4. Synthetic Customer 2 — Ananya Verma (FOR ISOLATION & BILLING ESCALATION DEMO)
    ananya = db.query(Customer).filter(Customer.email == "ananya.verma@synth-nova.demo").first()
    if not ananya:
        ananya = Customer(
            id="cust-ananya-verma",
            customer_code="CUST-1002",
            name="Ananya Verma",
            email="ananya.verma@synth-nova.demo",
            company="Nova Retail Labs (Synthetic)",
            account_type="Enterprise",
            product_environment="Web App v4.9.0 • macOS 15 • Safari 18",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-ananya-verma"),
            is_synthetic=True,
            created_at=now - timedelta(days=40),
        )
        db.add(ananya)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=ananya.id,
                preferred_channel="slack",
                app_version="v4.9.0",
                os_platform="macOS 15",
                browser_info="Safari 18",
                timezone_name="Asia/Kolkata",
                preferences_notes="Prefers Slack updates and executive summaries for billing questions.",
                known_unresolved_summary="Open invoice double-charge dispute escalated to Finance.",
            )
        )
        summary["customers_created"] += 1

        ta = Ticket(
            id="tkt-ananya-001",
            ticket_code="TKT-2003",
            customer_id=ananya.id,
            category_slug="billing_payments",
            title="Duplicate charge on October Enterprise invoice",
            description="Customer reports being billed twice for invoice INV-8841 and requested a refund review.",
            priority="critical",
            status="waiting_for_customer",
            requires_human_handoff=True,
            handoff_reason="Billing dispute or payment discrepancy requires human verification.",
            created_at=now - timedelta(days=6),
        )
        db.add(ta)
        db.flush()
        db.add(
            TicketMessage(
                ticket_id=ta.id,
                customer_id=ananya.id,
                sender_role="customer",
                sender_name="Ananya Verma",
                content="Our corporate card was double-charged for invoice INV-8841. Please issue a refund and escalate to billing.",
                created_at=now - timedelta(days=6),
            )
        )
        db.add(
            SupportInteraction(
                customer_id=ananya.id,
                ticket_id=ta.id,
                interaction_type="seeded_history",
                summary="Billing dispute flagged for human handoff (double-charge on INV-8841).",
                source="synthetic_seed",
                hindsight_status="pending_sync",
                escalated=True,
                created_at=now - timedelta(days=6),
            )
        )
        summary["tickets_created"] += 1

    # 5. Synthetic Customer 3 — Vikram Rao (NEW CUSTOMER, NO PRIOR HISTORY)
    vikram = db.query(Customer).filter(Customer.email == "vikram.rao@synth-pulse.demo").first()
    if not vikram:
        vikram = Customer(
            id="cust-vikram-rao",
            customer_code="CUST-1003",
            name="Vikram Rao",
            email="vikram.rao@synth-pulse.demo",
            company="Pulse Logistics (Synthetic)",
            account_type="Starter",
            product_environment="Web App v4.9.0 • Ubuntu 24.04 • Firefox 132",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-vikram-rao"),
            is_synthetic=True,
            created_at=now - timedelta(days=1),
        )
        db.add(vikram)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=vikram.id,
                preferred_channel="email",
                app_version="v4.9.0",
                os_platform="Ubuntu 24.04",
                browser_info="Firefox 132",
                timezone_name="Asia/Kolkata",
                preferences_notes="New customer — no prior support history.",
                known_unresolved_summary="",
            )
        )
        summary["customers_created"] += 1

        tv = Ticket(
            id="tkt-vikram-001",
            ticket_code="TKT-2004",
            customer_id=vikram.id,
            category_slug="login_auth",
            title="SSO login redirects back to sign-in screen",
            description="First-time user unable to complete Google SSO login on Firefox 132.",
            priority="medium",
            status="open",
            created_at=now - timedelta(hours=8),
        )
        db.add(tv)
        db.flush()
        db.add(
            TicketMessage(
                ticket_id=tv.id,
                customer_id=vikram.id,
                sender_role="customer",
                sender_name="Vikram Rao",
                content="Hi, I just signed up and Google SSO keeps sending me back to the login page.",
                created_at=now - timedelta(hours=8),
            )
        )
        summary["tickets_created"] += 1

    db.commit()

    # 6. Synthetic Customer 4 — Karan Malhotra (API Webhook 502 / DevOps Enterprise)
    karan = db.query(Customer).filter(Customer.email == "karan.malhotra@synth-finedge.demo").first()
    if not karan:
        karan = Customer(
            id="cust-karan-malhotra",
            customer_code="CUST-1004",
            name="Karan Malhotra",
            email="karan.malhotra@synth-finedge.demo",
            company="FinEdge Analytics (Synthetic)",
            account_type="Enterprise",
            product_environment="REST API v2.4 • Linux Ubuntu • Node 22 SDK",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-karan-malhotra"),
            is_synthetic=True,
            created_at=now - timedelta(days=52),
        )
        db.add(karan)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=karan.id,
                preferred_channel="email",
                app_version="API v2.4.1",
                os_platform="Ubuntu 22.04 LTS",
                browser_info="Node.js SDK v3.2",
                timezone_name="Asia/Kolkata",
                preferences_notes="Senior platform engineer. Prefers root-cause logs, HTTP status codes, and curl examples over high-level guides.",
                known_unresolved_summary="Intermittent webhook 502 errors during burst ingestion (>400 req/min).",
            )
        )
        summary["customers_created"] += 1

        tk1 = Ticket(
            id="tkt-karan-001",
            ticket_code="TKT-2005",
            customer_id=karan.id,
            category_slug="technical_errors",
            title="Webhook deliveries failing with 502 after TLS rotation",
            description="Outbound billing webhooks started returning HTTP 502 after rotating edge certificates.",
            priority="critical",
            status="resolved",
            created_at=now - timedelta(days=19),
            resolved_at=now - timedelta(days=18, hours=14),
        )
        db.add(tk1)
        db.flush()
        db.add_all([
            TicketMessage(ticket_id=tk1.id, customer_id=karan.id, sender_role="customer", sender_name="Karan Malhotra", content="All outbound webhooks fail with 502 right after we rotated our TLS cert.", created_at=now - timedelta(days=19)),
            TicketMessage(ticket_id=tk1.id, customer_id=karan.id, sender_role="ai_agent", sender_name="SupportMemory AI", content="Confirmed the timeout bump from 5s to 30s did not help. Please verify the intermediate CA chain and enforce TLS 1.3 negotiation.", created_at=now - timedelta(days=18, hours=20)),
            TicketMessage(ticket_id=tk1.id, customer_id=karan.id, sender_role="customer", sender_name="Karan Malhotra", content="Installing the full intermediate CA chain and enforcing TLS 1.3 fixed the 502s immediately.", created_at=now - timedelta(days=18, hours=14)),
        ])
        db.add_all([
            TroubleshootingAttempt(ticket_id=tk1.id, customer_id=karan.id, step_description="Increased webhook receiver timeout from 5s to 30s.", outcome="failed", evidence_type="customer_reported", notes="Still failed immediately during TLS handshake.", created_at=now - timedelta(days=18, hours=22)),
            TroubleshootingAttempt(ticket_id=tk1.id, customer_id=karan.id, step_description="Installed full intermediate CA chain and enforced TLS 1.3.", outcome="worked", evidence_type="confirmed_fact", notes="Webhook 200 OK rate returned to normal.", created_at=now - timedelta(days=18, hours=14)),
        ])

        tk2 = Ticket(
            id="tkt-karan-002",
            ticket_code="TKT-2006",
            customer_id=karan.id,
            category_slug="technical_errors",
            title="Intermittent 502 spikes during nightly batch webhook burst",
            description="Webhook receiver sees brief 502 errors during 02:00 IST batch sync (~450 events/min).",
            priority="high",
            status="in_progress",
            created_at=now - timedelta(days=2),
        )
        db.add(tk2)
        db.flush()
        db.add(TicketMessage(ticket_id=tk2.id, customer_id=karan.id, sender_role="customer", sender_name="Karan Malhotra", content="Seeing 502s again only during our 02:00 IST batch burst. TLS chain is unchanged and valid.", created_at=now - timedelta(days=2)))
        summary["tickets_created"] += 2

    # 7. Synthetic Customer 5 — Sneha Kulkarni (Repeat Performance/Export Issues)
    sneha = db.query(Customer).filter(Customer.email == "sneha.kulkarni@synth-medbridge.demo").first()
    if not sneha:
        sneha = Customer(
            id="cust-sneha-kulkarni",
            customer_code="CUST-1005",
            name="Sneha Kulkarni",
            email="sneha.kulkarni@synth-medbridge.demo",
            company="MedBridge Clinics (Synthetic)",
            account_type="Pro SaaS",
            product_environment="Web App v4.8.9 • macOS 14 • Safari 17",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-sneha-kulkarni"),
            is_synthetic=True,
            created_at=now - timedelta(days=34),
        )
        db.add(sneha)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=sneha.id,
                preferred_channel="email",
                app_version="v4.8.9",
                os_platform="macOS 14",
                browser_info="Safari 17",
                timezone_name="Asia/Kolkata",
                preferences_notes="Non-technical clinic ops manager. Appreciates clear numbered steps and screenshots.",
                known_unresolved_summary="Large CSV exports stall on Safari 17; works reliably in Chrome.",
            )
        )
        summary["customers_created"] += 1

        ts1 = Ticket(
            id="tkt-sneha-001",
            ticket_code="TKT-2007",
            customer_id=sneha.id,
            category_slug="app_performance",
            title="Monthly CSV report export hangs in Safari 17",
            description="Exporting >10,000 rows stalls indefinitely in Safari.",
            priority="medium",
            status="resolved",
            created_at=now - timedelta(days=11),
            resolved_at=now - timedelta(days=10, hours=12),
        )
        db.add(ts1)
        db.flush()
        db.add(TicketMessage(ticket_id=ts1.id, customer_id=sneha.id, sender_role="customer", sender_name="Sneha Kulkarni", content="Switching to Chrome finished the CSV export in seconds.", created_at=now - timedelta(days=10, hours=12)))
        db.add(TroubleshootingAttempt(ticket_id=ts1.id, customer_id=sneha.id, step_description="Ran CSV export in Chrome instead of Safari 17.", outcome="worked", evidence_type="confirmed_fact", notes="Bypassed Safari blob download limit.", created_at=now - timedelta(days=10, hours=12)))

        ts2 = Ticket(
            id="tkt-sneha-002",
            ticket_code="TKT-2008",
            customer_id=sneha.id,
            category_slug="app_performance",
            title="Date columns shift timezone in exported CSV",
            description="Appointment timestamps in exported CSV appear in UTC instead of IST.",
            priority="medium",
            status="open",
            created_at=now - timedelta(hours=18),
        )
        db.add(ts2)
        db.flush()
        db.add(TicketMessage(ticket_id=ts2.id, customer_id=sneha.id, sender_role="customer", sender_name="Sneha Kulkarni", content="The export works now in Chrome, thank you! However all dates show UTC instead of Asia/Kolkata.", created_at=now - timedelta(hours=18)))
        summary["tickets_created"] += 2

    # 8. Synthetic Customer 6 — Rohan Deshmukh (Account Verification / MFA Escalation)
    rohan = db.query(Customer).filter(Customer.email == "rohan.deshmukh@synth-cloudscale.demo").first()
    if not rohan:
        rohan = Customer(
            id="cust-rohan-deshmukh",
            customer_code="CUST-1006",
            name="Rohan Deshmukh",
            email="rohan.deshmukh@synth-cloudscale.demo",
            company="CloudScale DevTools (Synthetic)",
            account_type="Business",
            product_environment="Web App v4.9.0 • iOS 18 • Chrome Mobile",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-rohan-deshmukh"),
            is_synthetic=True,
            created_at=now - timedelta(days=21),
        )
        db.add(rohan)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=rohan.id,
                preferred_channel="email",
                app_version="v4.9.0",
                os_platform="iOS 18",
                browser_info="Chrome Mobile",
                timezone_name="Asia/Kolkata",
                preferences_notes="Prefers fast security-verified callbacks for account access issues.",
                known_unresolved_summary="Needs identity verification for 2FA reset after phone replacement.",
            )
        )
        summary["customers_created"] += 1

        tr1 = Ticket(
            id="tkt-rohan-001",
            ticket_code="TKT-2009",
            customer_id=rohan.id,
            category_slug="login_auth",
            title="Locked out after replacing phone (2FA reset needed)",
            description="Lost authenticator app during device upgrade and cannot locate recovery codes.",
            priority="high",
            status="waiting_for_customer",
            requires_human_handoff=True,
            handoff_reason="Account access/verification request requires human support.",
            created_at=now - timedelta(days=1, hours=6),
        )
        db.add(tr1)
        db.flush()
        db.add(TicketMessage(ticket_id=tr1.id, customer_id=rohan.id, sender_role="customer", sender_name="Rohan Deshmukh", content="I replaced my phone and lost my MFA codes. Can you reset 2FA on my account?", created_at=now - timedelta(days=1, hours=6)))

        tr2 = Ticket(
            id="tkt-rohan-002",
            ticket_code="TKT-2010",
            customer_id=rohan.id,
            category_slug="account_management",
            title="Add 5 new engineering seats to workspace",
            description="Workspace admin requested seat expansion on Business plan.",
            priority="low",
            status="closed",
            created_at=now - timedelta(days=16),
            resolved_at=now - timedelta(days=15, hours=21),
        )
        db.add(tr2)
        db.flush()
        db.add(TicketMessage(ticket_id=tr2.id, customer_id=rohan.id, sender_role="customer", sender_name="Rohan Deshmukh", content="Seats are showing up now — all set, thanks!", created_at=now - timedelta(days=15, hours=21)))
        summary["tickets_created"] += 2

    # 9. Synthetic Customer 7 — Divya Menon (Analytics / Latency Spike)
    divya = db.query(Customer).filter(Customer.email == "divya.menon@synth-urbancart.demo").first()
    if not divya:
        divya = Customer(
            id="cust-divya-menon",
            customer_code="CUST-1007",
            name="Divya Menon",
            email="divya.menon@synth-urbancart.demo",
            company="UrbanCart Commerce (Synthetic)",
            account_type="Enterprise",
            product_environment="Web App v4.9.1 • Windows 11 • Edge 131",
            hindsight_bank_id=hindsight_service.bank_id_for_customer("cust-divya-menon"),
            is_synthetic=True,
            created_at=now - timedelta(days=44),
        )
        db.add(divya)
        db.flush()
        db.add(
            CustomerProfile(
                customer_id=divya.id,
                preferred_channel="slack",
                app_version="v4.9.1",
                os_platform="Windows 11",
                browser_info="Edge 131",
                timezone_name="Asia/Kolkata",
                preferences_notes="Head of Operations. Wants executive ETA updates in bullet points.",
                known_unresolved_summary="Dashboard latency spikes between 18:00-20:00 IST during peak orders.",
            )
        )
        summary["customers_created"] += 1

        td1 = Ticket(
            id="tkt-divya-001",
            ticket_code="TKT-2011",
            customer_id=divya.id,
            category_slug="app_performance",
            title="Live order dashboard lags during evening flash sales",
            description="Dashboard load time increases significantly between 18:00 and 20:00 IST.",
            priority="high",
            status="in_progress",
            created_at=now - timedelta(days=4),
        )
        db.add(td1)
        db.flush()
        db.add(TicketMessage(ticket_id=td1.id, customer_id=divya.id, sender_role="customer", sender_name="Divya Menon", content="Turning off 15-second auto-refresh helped slightly, but filters still freeze during peak orders.", created_at=now - timedelta(days=3, hours=16)))
        db.add(TroubleshootingAttempt(ticket_id=td1.id, customer_id=divya.id, step_description="Disabled 15-second dashboard auto-refresh polling.", outcome="partial", evidence_type="customer_reported", notes="Reduced idle CPU load; peak filter queries remain slow.", created_at=now - timedelta(days=3, hours=16)))
        summary["tickets_created"] += 1

    db.commit()

    # Optional: Push curated synthetic memories into Hindsight when requested
    if sync_hindsight:
        curated_memories = [
            {
                "customer_id": "cust-rahul-sharma",
                "ticket_id": "TKT-2001",
                "category": "file_uploads",
                "outcome": "worked",
                "document_id": "seed-rahul-small-pdf-worked",
                "content": (
                    "Rahul Sharma (Acme Freight Systems, Web App v4.8.2, Windows 11, Chrome 131) "
                    "reported the application crashes when uploading PDFs. "
                    "Troubleshooting confirmed a smaller PDF (< 2 MB) uploaded successfully, "
                    "whereas the 14 MB shipping manifest PDF caused the crash."
                ),
            },
            {
                "customer_id": "cust-rahul-sharma",
                "ticket_id": "TKT-2002",
                "category": "file_uploads",
                "outcome": "failed",
                "document_id": "seed-rahul-reinstall-failed",
                "content": (
                    "Rahul Sharma reported the PDF upload crash recurred and stated he already "
                    "tried reinstalling the application on Windows 11, which did NOT help. "
                    "Do NOT suggest reinstalling again."
                ),
            },
            {
                "customer_id": "cust-rahul-sharma",
                "ticket_id": "N/A",
                "category": "preferences",
                "outcome": "confirmed_fact",
                "document_id": "seed-rahul-preferences",
                "content": (
                    "Rahul Sharma prefers concise email communication with concrete next diagnostic "
                    "steps instead of repeating previously completed troubleshooting. "
                    "Environment: Web App v4.8.2, Windows 11, Chrome 131."
                ),
            },
            {
                "customer_id": "cust-ananya-verma",
                "ticket_id": "TKT-2003",
                "category": "billing_payments",
                "outcome": "escalated",
                "document_id": "seed-ananya-billing-dispute",
                "content": (
                    "Ananya Verma (Nova Retail Labs, Enterprise, macOS 15, Safari 18) has an "
                    "UNRESOLVED critical billing dispute: duplicate charge on invoice INV-8841. "
                    "Escalated to human Finance specialist. Prefers Slack updates."
                ),
            },
            {
                "customer_id": "cust-karan-malhotra",
                "ticket_id": "TKT-2005",
                "category": "technical_errors",
                "outcome": "worked",
                "document_id": "seed-karan-tls-fix",
                "content": (
                    "Karan Malhotra (FinEdge Analytics, Enterprise, API v2.4.1, Node.js SDK v3.2) "
                    "hit webhook HTTP 502 errors after TLS rotation. Increasing timeout from 5s to 30s FAILED. "
                    "Installing the full intermediate CA chain and enforcing TLS 1.3 WORKED immediately."
                ),
            },
            {
                "customer_id": "cust-karan-malhotra",
                "ticket_id": "TKT-2006",
                "category": "technical_errors",
                "outcome": "observed",
                "document_id": "seed-karan-burst-502",
                "content": (
                    "Karan Malhotra is now reporting intermittent 502 spikes strictly during the 02:00 IST "
                    "batch burst (~450 events/min). TLS chain is already confirmed valid — investigate rate limiting or upstream concurrency."
                ),
            },
            {
                "customer_id": "cust-sneha-kulkarni",
                "ticket_id": "TKT-2007",
                "category": "app_performance",
                "outcome": "worked",
                "document_id": "seed-sneha-safari-chrome",
                "content": (
                    "Sneha Kulkarni (MedBridge Clinics, Pro SaaS, v4.8.9) hit hanging CSV exports on Safari 17. "
                    "Switching to Chrome resolved the export hang. Prefers clear numbered steps."
                ),
            },
            {
                "customer_id": "cust-rohan-deshmukh",
                "ticket_id": "TKT-2009",
                "category": "login_auth",
                "outcome": "escalated",
                "document_id": "seed-rohan-mfa-reset",
                "content": (
                    "Rohan Deshmukh (CloudScale DevTools, Business, iOS 18) is locked out after replacing his phone "
                    "and needs identity-verified 2FA reset via human support."
                ),
            },
            {
                "customer_id": "cust-divya-menon",
                "ticket_id": "TKT-2011",
                "category": "app_performance",
                "outcome": "partial",
                "document_id": "seed-divya-dashboard-refresh",
                "content": (
                    "Divya Menon (UrbanCart Commerce, Enterprise, v4.9.1, Edge 131) sees dashboard lag from 18:00-20:00 IST. "
                    "Disabling 15-second auto-refresh gave partial relief, but peak filter queries still freeze. Prefers Slack bullet updates."
                ),
            },
        ]
        for mem in curated_memories:
            res = hindsight_service.retain(
                customer_id=mem["customer_id"],
                ticket_id=mem["ticket_id"] if mem["ticket_id"] != "N/A" else None,
                category=mem["category"],
                content=mem["content"],
                outcome=mem["outcome"],
                source="synthetic_seed",
                document_id=mem["document_id"],
            )
            if res.get("retained"):
                summary["hindsight_synced"] += 1
            else:
                summary["hindsight_errors"] += 1

    return summary
