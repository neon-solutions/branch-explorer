BEGIN;

CREATE TABLE IF NOT EXISTS widgets (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  color text NOT NULL,
  qty integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notes (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO widgets (name, color, qty)
SELECT * FROM (VALUES ('Sprocket', 'green', 12), ('Bolt', 'blue', 8), ('Valve', 'red', 3)) AS seed
WHERE NOT EXISTS (SELECT FROM widgets);

INSERT INTO notes (body)
SELECT 'Fork this branch, add a widget and a file, then compare both branches.'
WHERE NOT EXISTS (SELECT FROM notes);

COMMIT;
