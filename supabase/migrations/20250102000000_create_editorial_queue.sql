CREATE TABLE editorial_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  before_content text,
  after_content text,
  score int,
  reasons text[],
  safety_ok boolean,
  created_at timestamptz DEFAULT now()
);
