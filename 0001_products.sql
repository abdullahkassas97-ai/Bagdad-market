CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name_ar TEXT NOT NULL, name_fr TEXT NOT NULL,
 description_ar TEXT DEFAULT '', description_fr TEXT DEFAULT '',
 category_ar TEXT DEFAULT '', category_fr TEXT DEFAULT '',
 price TEXT DEFAULT '', old_price TEXT DEFAULT '',
 image TEXT DEFAULT '', featured INTEGER DEFAULT 0,
 active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
