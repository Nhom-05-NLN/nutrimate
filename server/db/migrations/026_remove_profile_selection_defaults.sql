ALTER TABLE users
  ALTER COLUMN activity_level DROP DEFAULT,
  ALTER COLUMN nutrition_goal DROP DEFAULT;

ALTER TABLE health_profiles
  ALTER COLUMN activity_level DROP DEFAULT,
  ALTER COLUMN nutrition_goal DROP DEFAULT;
