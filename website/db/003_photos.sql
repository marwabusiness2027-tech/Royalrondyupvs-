-- Photos can carry wording in one language; that language's pages show them first.
alter table product_images add column lang text check (lang in ('ar','en'));
