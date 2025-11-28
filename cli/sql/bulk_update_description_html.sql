-- Bulk update description_html function
-- Run this once in your Supabase SQL Editor to create the function

create or replace function bulk_update_description_html(
  ids uuid[],
  htmls text[]
) returns void as $$
begin
  update jobs j
  set description_html = htmls[array_position(ids, j.id)]
  where j.id = any(ids);
end;
$$ language plpgsql;
