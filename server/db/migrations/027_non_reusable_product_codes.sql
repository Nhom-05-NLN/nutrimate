BEGIN;
SELECT pg_advisory_xact_lock(hashtext('nutrimate.product-sku-allocation'));
SELECT pg_advisory_xact_lock(hashtext('nutrimate.category.codes'));

CREATE SEQUENCE IF NOT EXISTS product_sku_sequence AS INTEGER MINVALUE 1 MAXVALUE 10000 NO CYCLE;
ALTER SEQUENCE product_sku_sequence MAXVALUE 10000 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS category_code_sequence AS INTEGER MINVALUE 1 MAXVALUE 1000 NO CYCLE;
ALTER SEQUENCE category_code_sequence MAXVALUE 1000 NO CYCLE;

DO $$
DECLARE
  product_high_water INTEGER;
  product_last_value BIGINT;
  product_is_called BOOLEAN;
  category_high_water INTEGER;
  category_last_value BIGINT;
  category_is_called BOOLEAN;
BEGIN
  SELECT COALESCE(MAX(SUBSTRING(code FROM 8)::INTEGER), 0)
    INTO product_high_water FROM products WHERE code ~ '^NM-PRD-[0-9]{4}$';
  SELECT last_value, is_called INTO product_last_value, product_is_called FROM product_sku_sequence;
  product_high_water := GREATEST(product_high_water, CASE WHEN product_is_called THEN product_last_value ELSE 0 END);
  IF product_high_water = 0 THEN
    PERFORM setval('product_sku_sequence', 1, FALSE);
  ELSE
    PERFORM setval('product_sku_sequence', product_high_water, TRUE);
  END IF;

  SELECT COALESCE(MAX(SUBSTRING(code FROM 5)::INTEGER), 0)
    INTO category_high_water FROM categories WHERE code ~ '^CAT-[0-9]{3}$';
  SELECT last_value, is_called INTO category_last_value, category_is_called FROM category_code_sequence;
  category_high_water := GREATEST(category_high_water, CASE WHEN category_is_called THEN category_last_value ELSE 0 END);
  IF category_high_water = 0 THEN
    PERFORM setval('category_code_sequence', 1, FALSE);
  ELSE
    PERFORM setval('category_code_sequence', category_high_water, TRUE);
  END IF;
END $$;

COMMIT;
