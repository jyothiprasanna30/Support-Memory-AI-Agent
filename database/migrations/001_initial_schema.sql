-- SupportMemory AI — Initial Relational Schema for Neon PostgreSQL
-- Source of truth for structured application records.
-- Long-term contextual memory lives in Hindsight (NOT duplicated here).

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'agent' CHECK (role IN ('admin', 'agent', 'viewer')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_users_email ON users(email);

CREATE TABLE IF NOT EXISTS issue_categories (
    id VARCHAR(36) PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(36) PRIMARY KEY,
    customer_code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(140) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    company VARCHAR(140) NOT NULL DEFAULT '',
    account_type VARCHAR(64) NOT NULL DEFAULT 'Standard',
    product_environment VARCHAR(255) NOT NULL DEFAULT '',
    hindsight_bank_id VARCHAR(120) NOT NULL UNIQUE,
    is_synthetic BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS ix_customers_bank ON customers(hindsight_bank_id);

CREATE TABLE IF NOT EXISTS customer_profiles (
    id VARCHAR(36) PRIMARY KEY,
    customer_id VARCHAR(36) NOT NULL UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
    preferred_channel VARCHAR(64) NOT NULL DEFAULT 'email',
    app_version VARCHAR(64) NOT NULL DEFAULT '',
    os_platform VARCHAR(100) NOT NULL DEFAULT '',
    browser_info VARCHAR(100) NOT NULL DEFAULT '',
    timezone_name VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    preferences_notes TEXT NOT NULL DEFAULT '',
    known_unresolved_summary TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tickets (
    id VARCHAR(36) PRIMARY KEY,
    ticket_code VARCHAR(32) NOT NULL UNIQUE,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    category_slug VARCHAR(64) NOT NULL REFERENCES issue_categories(slug),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    status VARCHAR(32) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_for_customer', 'resolved', 'closed')),
    requires_human_handoff BOOLEAN NOT NULL DEFAULT FALSE,
    handoff_reason TEXT NOT NULL DEFAULT '',
    assigned_agent_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_tickets_customer_status ON tickets(customer_id, status);
CREATE INDEX IF NOT EXISTS ix_tickets_priority ON tickets(priority);

CREATE TABLE IF NOT EXISTS ticket_messages (
    id VARCHAR(36) PRIMARY KEY,
    ticket_id VARCHAR(36) NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    sender_role VARCHAR(24) NOT NULL CHECK (sender_role IN ('customer', 'ai_agent', 'human_agent', 'system')),
    sender_name VARCHAR(120) NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    used_memory BOOLEAN NOT NULL DEFAULT FALSE,
    hindsight_retained BOOLEAN NOT NULL DEFAULT FALSE,
    hindsight_document_id VARCHAR(160),
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_messages_ticket_created ON ticket_messages(ticket_id, created_at);

CREATE TABLE IF NOT EXISTS support_interactions (
    id VARCHAR(36) PRIMARY KEY,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    ticket_id VARCHAR(36) REFERENCES tickets(id) ON DELETE SET NULL,
    interaction_type VARCHAR(48) NOT NULL,
    summary TEXT NOT NULL,
    source VARCHAR(64) NOT NULL DEFAULT 'ai_agent',
    hindsight_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    recalled_count VARCHAR(16) NOT NULL DEFAULT '0',
    escalated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS troubleshooting_attempts (
    id VARCHAR(36) PRIMARY KEY,
    ticket_id VARCHAR(36) NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    step_description TEXT NOT NULL,
    outcome VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (outcome IN ('worked', 'failed', 'partial', 'pending')),
    evidence_type VARCHAR(32) NOT NULL DEFAULT 'customer_reported' CHECK (evidence_type IN ('confirmed_fact', 'customer_reported', 'historical_observation', 'hypothesis')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_recommendations (
    id VARCHAR(36) PRIMARY KEY,
    ticket_id VARCHAR(36) NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    previous_context TEXT NOT NULL DEFAULT '',
    attempted_steps TEXT NOT NULL DEFAULT '',
    what_worked TEXT NOT NULL DEFAULT '',
    what_failed TEXT NOT NULL DEFAULT '',
    recommended_next_action TEXT NOT NULL,
    rationale TEXT NOT NULL DEFAULT '',
    confidence_note VARCHAR(64) NOT NULL DEFAULT 'grounded',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    actor_email VARCHAR(255) NOT NULL DEFAULT 'system',
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(64) NOT NULL DEFAULT '',
    customer_id VARCHAR(36),
    details_json TEXT NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_audit_logs_action ON audit_logs(action);
