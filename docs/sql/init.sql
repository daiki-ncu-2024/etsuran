-- テーブル初期化（再実行可能）
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS accounts;

-- ① アカウントマスタ
CREATE TABLE accounts (
  user_id  TEXT PRIMARY KEY NOT NULL, -- 最大50文字（AP層で検証）
  password TEXT NOT NULL,             -- SHA-256 64桁16進数（小文字）
  role     TEXT NOT NULL              -- 'admin' / 'staff' / 'none'
);

-- ② 顧客マスタ
CREATE TABLE customers (
  customer_id   TEXT PRIMARY KEY NOT NULL, -- ゼロ埋め固定桁数（例: c001）
  name          TEXT NOT NULL,             -- 最大100文字
  address       TEXT,                      -- NULL可（staff時は非表示、NULL/空文字は'-'）
  favorite_food TEXT                       -- NULL可（NULL/空文字は'-'）
);

-- アカウント初期データ（3パターン）
-- u001 (admin): admin123
-- u002 (staff): staff123
-- u003 (none):  none123
INSERT INTO accounts (user_id, password, role) VALUES
  ('u001', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin'),
  ('u002', '10176e7b7b24d317acfcf8d2064cfd2f24e154f7b5a96603077d5ef813d6a6b6', 'staff'),
  ('u003', 'ff5032a3b44b9322c92e6d80a0d7d9472af033a37ca4d7d114fd1d54d4ce7c69', 'none');

-- 顧客初期データ（25件：ページネーション・NULL/空文字表示確認用）
INSERT INTO customers (customer_id, name, address, favorite_food) VALUES
  ('c001', '山田太郎', '東京都', 'りんご'),
  ('c002', '山田二郎', '大阪府', 'バナナ'),
  ('c003', '山口太郎', '山口県', 'ぶどう'),
  ('c004', '佐藤花子', NULL, 'カレー'),          -- 住所 NULL 確認用
  ('c005', '鈴木一郎', '北海道', NULL),          -- 好きな食べ物 NULL 確認用
  ('c006', '高橋美咲', '', ''),                  -- 空文字 確認用
  ('c007', '田中健太', '愛知県', 'ラーメン'),
  ('c008', '伊藤さくら', '福岡県', '寿司'),
  ('c009', '渡辺大輔', '神奈川県', '焼肉'),
  ('c010', '山本愛', '埼玉県', 'パスタ'),
  ('c011', '中村拓也', '千葉県', 'ハンバーグ'),
  ('c012', '小林結衣', '兵庫県', 'うどん'),
  ('c013', '加藤翔太', '京都府', 'そば'),
  ('c014', '吉田彩花', '宮城県', '牛タン'),
  ('c015', '山田三郎', '広島県', 'お好み焼き'),
  ('c016', '佐々木悠斗', '静岡県', 'うなぎ'),
  ('c017', '山口花', '長野県', 'りんご'),
  ('c018', '松本陸', '新潟県', '米'),
  ('c019', '井上凛', '沖縄県', 'ソーキそば'),
  ('c020', '木村陽向', '岡山県', '桃'),
  ('c021', '林蒼空', '熊本県', '馬刺し'),
  ('c022', '清水芽依', '石川県', '海鮮丼'),
  ('c023', '山崎蓮', '香川県', '讃岐うどん'),
  ('c024', '森陽菜', '愛媛県', 'みかん'),
  ('c025', '池田湊', '高知県', 'かつおのたたき');
