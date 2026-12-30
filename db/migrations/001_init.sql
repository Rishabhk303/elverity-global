-- Elverity Global: initial schema.

CREATE TABLE admin_users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  name          text NOT NULL,
  role          text NOT NULL CHECK (role IN ('admin', 'reviewer')),
  password_hash text NOT NULL,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Only a hash of the session token is stored.
CREATE TABLE admin_sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sample_requests (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_key   uuid NOT NULL UNIQUE,          -- makes double submits harmless
  reference        text NOT NULL UNIQUE,
  status           text NOT NULL DEFAULT 'pending_verification' CHECK (status IN
    ('pending_verification','under_review','approved','rejected','preparing','dispatched','delivered')),
  company_name     text NOT NULL,
  company_key      text NOT NULL,                 -- normalised name, for duplicate checks
  email            text NOT NULL CHECK (email = lower(email)),
  email_domain     text NOT NULL,
  website          text NOT NULL,
  website_domain   text NOT NULL,
  country          text NOT NULL,
  business_type    text NOT NULL,
  contact_name     text NOT NULL,
  designation      text NOT NULL,
  address          text NOT NULL,
  city             text NOT NULL,
  region           text NOT NULL,
  postal_code      text NOT NULL,
  delivery_country text NOT NULL,
  phone            text NOT NULL,
  purposes         text[] NOT NULL CHECK (cardinality(purposes) > 0),
  requirements     text NOT NULL DEFAULT '',
  total_quantity   integer NOT NULL CHECK (total_quantity BETWEEN 1 AND 50),
  flags            text[] NOT NULL DEFAULT '{}',  -- automatic review hints, never decisions
  checks           text[] NOT NULL DEFAULT '{}',  -- manual checks ticked by the team
  courier          text NOT NULL DEFAULT '',
  tracking_number  text NOT NULL DEFAULT '',
  tracking_url     text NOT NULL DEFAULT '',
  shipping_notes   text NOT NULL DEFAULT '',
  is_demo          boolean NOT NULL DEFAULT false,
  consented_at     timestamptz NOT NULL DEFAULT now(),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT approval_needs_checks CHECK (
    status NOT IN ('approved','preparing','dispatched','delivered')
    OR checks @> ARRAY['company','website','address']),
  CONSTRAINT dispatch_needs_tracking CHECK (
    status NOT IN ('dispatched','delivered') OR (courier <> '' AND tracking_number <> ''))
);
CREATE INDEX ON sample_requests (created_at DESC);
CREATE INDEX ON sample_requests (status);
CREATE INDEX ON sample_requests (email);
CREATE INDEX ON sample_requests (website_domain);
CREATE INDEX ON sample_requests (company_key);

-- position 1..3 with a unique key means a request can never hold more than three products.
CREATE TABLE sample_request_items (
  request_id   uuid NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE,
  position     smallint NOT NULL CHECK (position BETWEEN 1 AND 3),
  product_slug text NOT NULL,
  product_name text NOT NULL,
  category     text NOT NULL,
  quantity     integer NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  PRIMARY KEY (request_id, position),
  UNIQUE (request_id, product_slug)
);

-- One complimentary box per business. Keys (domain, email, company+country) are
-- claimed when a request is approved; the primary key refuses a second claim.
CREATE TABLE approved_business_keys (
  key        text PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE
);
CREATE INDEX ON approved_business_keys (request_id);

CREATE TABLE request_events (
  id         bigserial PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE,
  actor_id   uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  type       text NOT NULL CHECK (type IN ('submitted','status','note','checks','shipping','email')),
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON request_events (request_id, created_at DESC);

CREATE TABLE enquiries (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_key uuid NOT NULL UNIQUE,
  name           text NOT NULL,
  company        text NOT NULL,
  email          text NOT NULL,
  country        text NOT NULL,
  subject        text NOT NULL,
  message        text NOT NULL,
  product_slug   text NOT NULL DEFAULT '',
  handled        boolean NOT NULL DEFAULT false,
  is_demo        boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON enquiries (created_at DESC);

CREATE TABLE email_log (
  id         bigserial PRIMARY KEY,
  request_id uuid REFERENCES sample_requests(id) ON DELETE CASCADE,
  kind       text NOT NULL,
  recipient  text NOT NULL,
  subject    text NOT NULL,
  body       text NOT NULL,
  status     text NOT NULL CHECK (status IN ('recorded','sent','failed')),
  error      text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON email_log (request_id);

CREATE TABLE rate_limits (
  key          text PRIMARY KEY,
  count        integer NOT NULL,
  window_start timestamptz NOT NULL
);
