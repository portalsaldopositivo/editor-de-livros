CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('children','finance')),
  topic TEXT NOT NULL DEFAULT '',
  age TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  cover TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL CHECK (platform IN ('Gumroad','Hotmart','Amazon Kindle','Other')),
  url TEXT NOT NULL,
  price TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0,1)),
  published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_books_public ON books(published, featured, created_at);
INSERT OR IGNORE INTO books
(id,title,author,category,topic,description,platform,url,featured,published)
VALUES
('planner-poupanca-inteligente','Planner de Poupança Inteligente','Saldo Positivo','finance','Saving',
'A practical planner to organise savings goals, track progress and build more intentional money habits. A digital resource for personal saving plans.',
'Gumroad','https://mariavalente.gumroad.com/l/planner-poupanca-inteligente?layout=profile',1,1);
