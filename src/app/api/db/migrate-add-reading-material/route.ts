-- 添加阅读材料相关字段
ALTER TABLE questions ADD COLUMN IF NOT EXISTS reading_material TEXT;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS passage_id VARCHAR(100);

-- 添加注释
COMMENT ON COLUMN questions.reading_material IS '阅读材料/文章内容（用于阅读理解、完形填空等题型）';
COMMENT ON COLUMN questions.passage_id IS '阅读理解文章ID（同一篇文章的多个题目共享同一个passage_id）';
