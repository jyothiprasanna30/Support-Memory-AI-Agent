"""Support analytics computed strictly from database records (never fabricated)."""

from collections import Counter
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.entities import Customer, IssueCategory, SupportInteraction, Ticket


def compute_analytics(db: Session) -> dict:
    customers = db.query(Customer).all()
    tickets = db.query(Ticket).all()
    categories = {c.slug: c.name for c in db.query(IssueCategory).all()}
    interactions_count = db.query(SupportInteraction).count()

    status_counts = Counter(t.status for t in tickets)
    priority_counts = Counter(t.priority for t in tickets)
    category_counts = Counter(t.category_slug for t in tickets)

    # Calculate average resolution hours only when resolved tickets exist
    res_hours: list[float] = []
    for t in tickets:
        if t.resolved_at and t.created_at:
            created = t.created_at if t.created_at.tzinfo else t.created_at.replace(tzinfo=timezone.utc)
            resolved = t.resolved_at if t.resolved_at.tzinfo else t.resolved_at.replace(tzinfo=timezone.utc)
            diff_hrs = (resolved - created).total_seconds() / 3600.0
            if diff_hrs >= 0:
                res_hours.append(diff_hrs)
    avg_res = round(sum(res_hours) / len(res_hours), 2) if res_hours else None

    # Identify repeat customer issues (customers with 2+ tickets in same category or overall)
    cust_map = {c.id: c for c in customers}
    pair_counts = Counter((t.customer_id, t.category_slug) for t in tickets)
    repeat_list = []
    for (cid, cat_slug), cnt in pair_counts.most_common():
        if cnt >= 2 and cid in cust_map:
            repeat_list.append(
                {
                    "customer_id": cid,
                    "customer_name": cust_map[cid].name,
                    "category_slug": cat_slug,
                    "category_name": categories.get(cat_slug, cat_slug),
                    "ticket_count": cnt,
                }
            )

    all_synthetic = all(c.is_synthetic for c in customers) if customers else True

    return {
        "is_synthetic_demo_data": all_synthetic,
        "total_customers": len(customers),
        "total_tickets": len(tickets),
        "open_tickets": status_counts.get("open", 0),
        "in_progress_tickets": status_counts.get("in_progress", 0),
        "resolved_tickets": status_counts.get("resolved", 0),
        "closed_tickets": status_counts.get("closed", 0),
        "high_priority_tickets": priority_counts.get("high", 0),
        "critical_priority_tickets": priority_counts.get("critical", 0),
        "escalated_tickets": sum(1 for t in tickets if t.requires_human_handoff),
        "average_resolution_hours": avg_res,
        "category_breakdown": [
            {"slug": slug, "name": categories.get(slug, slug), "count": count}
            for slug, count in category_counts.most_common()
        ],
        "priority_breakdown": [
            {"priority": p, "count": priority_counts.get(p, 0)}
            for p in ("critical", "high", "medium", "low")
        ],
        "status_breakdown": [
            {"status": s, "count": status_counts.get(s, 0)}
            for s in ("open", "in_progress", "waiting_for_customer", "resolved", "closed")
        ],
        "repeat_issue_customers": repeat_list,
        "recent_interactions_count": interactions_count,
    }
